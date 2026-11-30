import CryptoKit
import Foundation
import React
import Security

/// On-device E2E primitives.
///
/// - Device identity: P-256 key-agreement key (Secure Enclave when available,
///   Keychain-stored software key otherwise, e.g. Simulator).
/// - Group keys: AES-256 keys stored in the Keychain (this device only),
///   versioned per group. Raw group keys never cross the JS bridge.
/// - Key wrapping (must stay byte-compatible with Android):
///     shared = ECDH(ephemeralPriv, recipientPub)
///     kek    = HKDF-SHA256(ikm: shared, salt: ephemeralSPKI, info: INFO, 32)
///     out    = AES-256-GCM(kek, groupKey, aad: INFO) as nonce(12)||ct||tag(16)
///     INFO   = "notfap/gk-wrap/v1|<groupId>|<keyVersion>|<recipientKeyId>"
@objc(SecureCryptoModule)
final class SecureCryptoModule: NSObject {
  private let service = "dev.christhoval.apps.notfap.e2e"
  private let seIdentityAccount = "identity_se_v1"
  private let swIdentityAccount = "identity_sw_v1"

  private enum CryptoFailure: LocalizedError {
    case keychain(OSStatus)
    case missingGroupKey
    case groupKeyExists
    case invalidInput(String)
    case keyIdMismatch

    var errorDescription: String? {
      switch self {
      case .keychain(let status): return "Keychain error \(status)"
      case .missingGroupKey: return "Group key not available on this device"
      case .groupKeyExists: return "Group key already exists"
      case .invalidInput(let what): return "Invalid input: \(what)"
      case .keyIdMismatch: return "Recipient key id does not match public key"
      }
    }

    var code: String {
      switch self {
      case .missingGroupKey: return "E2E_NO_GROUP_KEY"
      case .groupKeyExists: return "E2E_GROUP_KEY_EXISTS"
      case .keyIdMismatch: return "E2E_KEY_ID_MISMATCH"
      default: return "E2E_ERROR"
      }
    }
  }

  /// Unifies Secure Enclave and software private keys behind one interface.
  private enum IdentityKey {
    case secureEnclave(SecureEnclave.P256.KeyAgreement.PrivateKey)
    case software(P256.KeyAgreement.PrivateKey)

    var publicKey: P256.KeyAgreement.PublicKey {
      switch self {
      case .secureEnclave(let key): return key.publicKey
      case .software(let key): return key.publicKey
      }
    }

    var hardwareBacked: Bool {
      if case .secureEnclave = self { return true }
      return false
    }

    func sharedSecret(with peer: P256.KeyAgreement.PublicKey) throws -> SharedSecret {
      switch self {
      case .secureEnclave(let key): return try key.sharedSecretFromKeyAgreement(with: peer)
      case .software(let key): return try key.sharedSecretFromKeyAgreement(with: peer)
      }
    }
  }

  @objc
  static func requiresMainQueueSetup() -> Bool {
    return false
  }

  // MARK: - Bridge: identity

  @objc(getIdentity:rejecter:)
  func getIdentity(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    run(reject) {
      let identity = try self.getOrCreateIdentity()
      let der = identity.publicKey.derRepresentation
      resolve([
        "keyId": Self.keyId(forPublicKeyDER: der),
        "publicKey": der.base64EncodedString(),
        "hardwareBacked": identity.hardwareBacked,
      ])
    }
  }

  // MARK: - Bridge: group keys

  @objc(hasGroupKey:keyVersion:resolver:rejecter:)
  func hasGroupKey(
    _ groupId: String,
    keyVersion: NSNumber,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    run(reject) {
      resolve(try self.loadGroupKey(groupId: groupId, keyVersion: keyVersion.intValue) != nil)
    }
  }

  @objc(createGroupKey:keyVersion:resolver:rejecter:)
  func createGroupKey(
    _ groupId: String,
    keyVersion: NSNumber,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    run(reject) {
      let version = keyVersion.intValue
      guard version >= 1 else { throw CryptoFailure.invalidInput("keyVersion") }
      if try self.loadGroupKey(groupId: groupId, keyVersion: version) != nil {
        throw CryptoFailure.groupKeyExists
      }
      try self.storeGroupKey(SymmetricKey(size: .bits256), groupId: groupId, keyVersion: version)
      resolve(nil)
    }
  }

  @objc(wrapGroupKey:keyVersion:recipientKeyId:recipientPublicKey:resolver:rejecter:)
  func wrapGroupKey(
    _ groupId: String,
    keyVersion: NSNumber,
    recipientKeyId: String,
    recipientPublicKey: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    run(reject) {
      let version = keyVersion.intValue
      guard let groupKey = try self.loadGroupKey(groupId: groupId, keyVersion: version) else {
        throw CryptoFailure.missingGroupKey
      }
      guard let recipientDER = Data(base64Encoded: recipientPublicKey) else {
        throw CryptoFailure.invalidInput("recipientPublicKey")
      }
      guard Self.keyId(forPublicKeyDER: recipientDER) == recipientKeyId else {
        throw CryptoFailure.keyIdMismatch
      }
      let recipient = try P256.KeyAgreement.PublicKey(derRepresentation: recipientDER)

      let ephemeral = P256.KeyAgreement.PrivateKey()
      let ephemeralDER = ephemeral.publicKey.derRepresentation
      let info = Self.wrapInfo(groupId: groupId, keyVersion: version, recipientKeyId: recipientKeyId)
      let kek = try ephemeral.sharedSecretFromKeyAgreement(with: recipient)
        .hkdfDerivedSymmetricKey(
          using: SHA256.self, salt: ephemeralDER, sharedInfo: info, outputByteCount: 32)

      let rawGroupKey = groupKey.withUnsafeBytes { Data($0) }
      let sealed = try AES.GCM.seal(rawGroupKey, using: kek, authenticating: info)
      guard let combined = sealed.combined else {
        throw CryptoFailure.invalidInput("seal")
      }
      resolve([
        "ephemeralPublicKey": ephemeralDER.base64EncodedString(),
        "wrappedKey": combined.base64EncodedString(),
      ])
    }
  }

  @objc(unwrapGroupKey:keyVersion:ephemeralPublicKey:wrappedKey:resolver:rejecter:)
  func unwrapGroupKey(
    _ groupId: String,
    keyVersion: NSNumber,
    ephemeralPublicKey: String,
    wrappedKey: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    run(reject) {
      let version = keyVersion.intValue
      guard version >= 1 else { throw CryptoFailure.invalidInput("keyVersion") }
      guard
        let ephemeralDER = Data(base64Encoded: ephemeralPublicKey),
        let combined = Data(base64Encoded: wrappedKey)
      else {
        throw CryptoFailure.invalidInput("base64")
      }

      let identity = try self.getOrCreateIdentity()
      let myKeyId = Self.keyId(forPublicKeyDER: identity.publicKey.derRepresentation)
      let ephemeral = try P256.KeyAgreement.PublicKey(derRepresentation: ephemeralDER)
      let info = Self.wrapInfo(groupId: groupId, keyVersion: version, recipientKeyId: myKeyId)
      let kek = try identity.sharedSecret(with: ephemeral)
        .hkdfDerivedSymmetricKey(
          using: SHA256.self, salt: ephemeralDER, sharedInfo: info, outputByteCount: 32)

      let raw = try AES.GCM.open(AES.GCM.SealedBox(combined: combined), using: kek, authenticating: info)
      guard raw.count == 32 else { throw CryptoFailure.invalidInput("group key length") }

      // Replace any stale copy (e.g. a previously failed import).
      self.deleteKeychainItem(account: Self.groupKeyAccount(groupId: groupId, keyVersion: version))
      try self.storeGroupKey(SymmetricKey(data: raw), groupId: groupId, keyVersion: version)
      resolve(nil)
    }
  }

  // MARK: - Bridge: messages

  @objc(encryptMessage:keyVersion:plaintext:resolver:rejecter:)
  func encryptMessage(
    _ groupId: String,
    keyVersion: NSNumber,
    plaintext: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    run(reject) {
      guard let key = try self.loadGroupKey(groupId: groupId, keyVersion: keyVersion.intValue) else {
        throw CryptoFailure.missingGroupKey
      }
      guard let data = plaintext.data(using: .utf8) else {
        throw CryptoFailure.invalidInput("utf8")
      }
      guard let combined = try AES.GCM.seal(data, using: key).combined else {
        throw CryptoFailure.invalidInput("seal")
      }
      resolve(combined.base64EncodedString())
    }
  }

  @objc(decryptMessage:keyVersion:payloadBase64:resolver:rejecter:)
  func decryptMessage(
    _ groupId: String,
    keyVersion: NSNumber,
    payloadBase64: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    run(reject) {
      guard let key = try self.loadGroupKey(groupId: groupId, keyVersion: keyVersion.intValue) else {
        throw CryptoFailure.missingGroupKey
      }
      guard let combined = Data(base64Encoded: payloadBase64) else {
        throw CryptoFailure.invalidInput("base64")
      }
      let decrypted = try AES.GCM.open(AES.GCM.SealedBox(combined: combined), using: key)
      guard let text = String(data: decrypted, encoding: .utf8) else {
        throw CryptoFailure.invalidInput("utf8")
      }
      resolve(text)
    }
  }

  // MARK: - Identity storage

  private func getOrCreateIdentity() throws -> IdentityKey {
    if let blob = try readKeychainItem(account: seIdentityAccount) {
      return .secureEnclave(try SecureEnclave.P256.KeyAgreement.PrivateKey(dataRepresentation: blob))
    }
    if let raw = try readKeychainItem(account: swIdentityAccount) {
      return .software(try P256.KeyAgreement.PrivateKey(rawRepresentation: raw))
    }

    if SecureEnclave.isAvailable {
      var acError: Unmanaged<CFError>?
      if let access = SecAccessControlCreateWithFlags(
        nil, kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly, .privateKeyUsage, &acError)
      {
        let key = try SecureEnclave.P256.KeyAgreement.PrivateKey(accessControl: access)
        // dataRepresentation is an opaque handle usable only by this device's Secure Enclave.
        try addKeychainItem(account: seIdentityAccount, data: key.dataRepresentation)
        return .secureEnclave(key)
      }
    }

    let key = P256.KeyAgreement.PrivateKey()
    try addKeychainItem(account: swIdentityAccount, data: key.rawRepresentation)
    return .software(key)
  }

  // MARK: - Group key storage

  private static func groupKeyAccount(groupId: String, keyVersion: Int) -> String {
    return "gk_\(groupId)_v\(keyVersion)"
  }

  /// keyVersion 0 = legacy device-local key from before key sharing (read-only).
  private func loadGroupKey(groupId: String, keyVersion: Int) throws -> SymmetricKey? {
    let account = keyVersion == 0
      ? "group_\(groupId)"
      : Self.groupKeyAccount(groupId: groupId, keyVersion: keyVersion)
    guard let data = try readKeychainItem(account: account) else { return nil }
    return SymmetricKey(data: data)
  }

  private func storeGroupKey(_ key: SymmetricKey, groupId: String, keyVersion: Int) throws {
    let data = key.withUnsafeBytes { Data($0) }
    try addKeychainItem(
      account: Self.groupKeyAccount(groupId: groupId, keyVersion: keyVersion), data: data)
  }

  // MARK: - Keychain helpers

  private func readKeychainItem(account: String) throws -> Data? {
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: account,
      kSecReturnData as String: true,
      kSecMatchLimit as String: kSecMatchLimitOne,
    ]
    var item: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &item)
    if status == errSecItemNotFound { return nil }
    guard status == errSecSuccess, let data = item as? Data else {
      throw CryptoFailure.keychain(status)
    }
    return data
  }

  private func addKeychainItem(account: String, data: Data) throws {
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: account,
      kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
      kSecValueData as String: data,
    ]
    let status = SecItemAdd(query as CFDictionary, nil)
    guard status == errSecSuccess else { throw CryptoFailure.keychain(status) }
  }

  private func deleteKeychainItem(account: String) {
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: account,
    ]
    SecItemDelete(query as CFDictionary)
  }

  // MARK: - Shared helpers

  /// First 16 bytes of SHA-256(SPKI DER), lowercase hex. Identical on Android.
  private static func keyId(forPublicKeyDER der: Data) -> String {
    return SHA256.hash(data: der).prefix(16).map { String(format: "%02x", $0) }.joined()
  }

  private static func wrapInfo(groupId: String, keyVersion: Int, recipientKeyId: String) -> Data {
    return Data("notfap/gk-wrap/v1|\(groupId)|\(keyVersion)|\(recipientKeyId)".utf8)
  }

  /// Never include key material or plaintext in rejection messages.
  private func run(_ reject: RCTPromiseRejectBlock, _ body: () throws -> Void) {
    do {
      try body()
    } catch let failure as CryptoFailure {
      reject(failure.code, failure.errorDescription, nil)
    } catch {
      reject("E2E_ERROR", "Cryptographic operation failed", nil)
    }
  }
}
