package com.notfaptime.nativemodules

import android.content.Context
import android.content.SharedPreferences
import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.nio.charset.StandardCharsets
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.MessageDigest
import java.security.PrivateKey
import java.security.PublicKey
import java.security.SecureRandom
import java.security.spec.ECGenParameterSpec
import java.security.spec.PKCS8EncodedKeySpec
import java.security.spec.X509EncodedKeySpec
import java.util.Arrays
import javax.crypto.Cipher
import javax.crypto.KeyAgreement
import javax.crypto.KeyGenerator
import javax.crypto.Mac
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * On-device E2E primitives. Must stay byte-compatible with the iOS module.
 *
 * - Device identity: P-256 key-agreement key in AndroidKeyStore (API 31+,
 *   PURPOSE_AGREE_KEY). On API < 31 a software key is generated and its PKCS#8
 *   bytes are sealed with a hardware-backed master AES key.
 * - Group keys: raw AES-256 bytes sealed with the master key in private
 *   SharedPreferences (they must be exportable so they can be wrapped for
 *   other devices). Raw group keys never cross the JS bridge.
 * - Wrap: ECDH(ephemeral, recipient) -> HKDF-SHA256(salt = ephemeral SPKI,
 *   info = "notfap/gk-wrap/v1|<groupId>|<keyVersion>|<recipientKeyId>")
 *   -> AES-256-GCM(aad = info) as nonce(12)||ct||tag(16).
 */
class SecureCryptoModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private class CryptoFailure(val code: String, message: String) : Exception(message)

  private val prefs: SharedPreferences by lazy {
    reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
  }
  private val random = SecureRandom()

  override fun getName(): String = "SecureCryptoModule"

  // region Bridge: identity

  @ReactMethod
  fun getIdentity(promise: Promise) = guarded(promise) {
    val identity = getOrCreateIdentity()
    val der = identity.publicKey.encoded
    val map = Arguments.createMap().apply {
      putString("keyId", keyId(der))
      putString("publicKey", b64(der))
      putBoolean("hardwareBacked", identity.hardwareBacked)
    }
    promise.resolve(map)
  }

  // endregion

  // region Bridge: group keys

  @ReactMethod
  fun hasGroupKey(groupId: String, keyVersion: Double, promise: Promise) = guarded(promise) {
    val raw = loadGroupKey(groupId, keyVersion.toInt())
    raw?.let { Arrays.fill(it, 0) }
    promise.resolve(raw != null || hasLegacyKey(groupId, keyVersion.toInt()))
  }

  @ReactMethod
  fun createGroupKey(groupId: String, keyVersion: Double, promise: Promise) = guarded(promise) {
    val version = keyVersion.toInt()
    if (version < 1) throw CryptoFailure("E2E_ERROR", "Invalid keyVersion")
    if (prefs.contains(groupKeyName(groupId, version))) {
      throw CryptoFailure("E2E_GROUP_KEY_EXISTS", "Group key already exists")
    }
    val raw = ByteArray(32).also { random.nextBytes(it) }
    try {
      storeGroupKey(groupId, version, raw)
    } finally {
      Arrays.fill(raw, 0)
    }
    promise.resolve(null)
  }

  @ReactMethod
  fun wrapGroupKey(
    groupId: String,
    keyVersion: Double,
    recipientKeyId: String,
    recipientPublicKey: String,
    promise: Promise,
  ) = guarded(promise) {
    val version = keyVersion.toInt()
    val groupKey = loadGroupKey(groupId, version)
      ?: throw CryptoFailure("E2E_NO_GROUP_KEY", "Group key not available on this device")
    try {
      val recipientDer = unb64(recipientPublicKey)
      if (keyId(recipientDer) != recipientKeyId) {
        throw CryptoFailure("E2E_KEY_ID_MISMATCH", "Recipient key id does not match public key")
      }
      val recipient = KeyFactory.getInstance("EC").generatePublic(X509EncodedKeySpec(recipientDer))

      val ephemeral = KeyPairGenerator.getInstance("EC").apply {
        initialize(ECGenParameterSpec("secp256r1"), random)
      }.generateKeyPair()
      val ephemeralDer = ephemeral.public.encoded
      val info = wrapInfo(groupId, version, recipientKeyId)

      val shared = ecdh(ephemeral.private, recipient, null)
      val kek = hkdfSha256(shared, ephemeralDer, info, 32)
      Arrays.fill(shared, 0)

      val wrapped = aesGcmSeal(SecretKeySpec(kek, "AES"), groupKey, info)
      Arrays.fill(kek, 0)

      promise.resolve(
        Arguments.createMap().apply {
          putString("ephemeralPublicKey", b64(ephemeralDer))
          putString("wrappedKey", b64(wrapped))
        },
      )
    } finally {
      Arrays.fill(groupKey, 0)
    }
  }

  @ReactMethod
  fun unwrapGroupKey(
    groupId: String,
    keyVersion: Double,
    ephemeralPublicKey: String,
    wrappedKey: String,
    promise: Promise,
  ) = guarded(promise) {
    val version = keyVersion.toInt()
    if (version < 1) throw CryptoFailure("E2E_ERROR", "Invalid keyVersion")

    val ephemeralDer = unb64(ephemeralPublicKey)
    val identity = getOrCreateIdentity()
    val myKeyId = keyId(identity.publicKey.encoded)
    val ephemeral = KeyFactory.getInstance("EC").generatePublic(X509EncodedKeySpec(ephemeralDer))
    val info = wrapInfo(groupId, version, myKeyId)

    val shared = ecdh(identity.privateKey, ephemeral, identity.provider)
    val kek = hkdfSha256(shared, ephemeralDer, info, 32)
    Arrays.fill(shared, 0)

    val raw = aesGcmOpen(SecretKeySpec(kek, "AES"), unb64(wrappedKey), info)
    Arrays.fill(kek, 0)
    try {
      if (raw.size != 32) throw CryptoFailure("E2E_ERROR", "Invalid group key length")
      storeGroupKey(groupId, version, raw)
    } finally {
      Arrays.fill(raw, 0)
    }
    promise.resolve(null)
  }

  // endregion

  // region Bridge: messages

  @ReactMethod
  fun encryptMessage(groupId: String, keyVersion: Double, plaintext: String, promise: Promise) =
    guarded(promise) {
      val key = messageKey(groupId, keyVersion.toInt())
      val sealed = aesGcmSeal(key, plaintext.toByteArray(StandardCharsets.UTF_8), null)
      promise.resolve(b64(sealed))
    }

  @ReactMethod
  fun decryptMessage(groupId: String, keyVersion: Double, payloadBase64: String, promise: Promise) =
    guarded(promise) {
      val key = messageKey(groupId, keyVersion.toInt())
      val plain = aesGcmOpen(key, unb64(payloadBase64), null)
      promise.resolve(String(plain, StandardCharsets.UTF_8))
    }

  // endregion

  // region Identity

  private class Identity(
    val privateKey: PrivateKey,
    val publicKey: PublicKey,
    val hardwareBacked: Boolean,
    /** Provider for KeyAgreement; null = platform default. */
    val provider: String?,
  )

  private fun getOrCreateIdentity(): Identity {
    val keyStore = androidKeyStore()
    if (keyStore.containsAlias(IDENTITY_ALIAS)) {
      val entry = keyStore.getEntry(IDENTITY_ALIAS, null) as KeyStore.PrivateKeyEntry
      return Identity(entry.privateKey, entry.certificate.publicKey, true, ANDROID_KEYSTORE)
    }

    prefs.getString(SW_IDENTITY_PREF, null)?.let { sealed ->
      val pkcs8 = aesGcmOpen(masterKey(), unb64(sealed), SW_IDENTITY_PREF.toByteArray())
      val factory = KeyFactory.getInstance("EC")
      val priv = factory.generatePrivate(PKCS8EncodedKeySpec(pkcs8))
      Arrays.fill(pkcs8, 0)
      val pub = factory.generatePublic(
        X509EncodedKeySpec(unb64(prefs.getString(SW_IDENTITY_PUB_PREF, null)!!)),
      )
      return Identity(priv, pub, false, null)
    }

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val kpg = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, ANDROID_KEYSTORE)
      kpg.initialize(
        KeyGenParameterSpec.Builder(IDENTITY_ALIAS, KeyProperties.PURPOSE_AGREE_KEY)
          .setAlgorithmParameterSpec(ECGenParameterSpec("secp256r1"))
          .build(),
      )
      val pair = kpg.generateKeyPair()
      return Identity(pair.private, pair.public, true, ANDROID_KEYSTORE)
    }

    // API < 31: AndroidKeyStore cannot do ECDH. Seal a software key with the master key.
    val pair = KeyPairGenerator.getInstance("EC").apply {
      initialize(ECGenParameterSpec("secp256r1"), random)
    }.generateKeyPair()
    val pkcs8 = pair.private.encoded
    val sealed = aesGcmSeal(masterKey(), pkcs8, SW_IDENTITY_PREF.toByteArray())
    Arrays.fill(pkcs8, 0)
    val saved = prefs.edit()
      .putString(SW_IDENTITY_PREF, b64(sealed))
      .putString(SW_IDENTITY_PUB_PREF, b64(pair.public.encoded))
      .commit()
    if (!saved) throw CryptoFailure("E2E_ERROR", "Could not persist identity")
    return Identity(pair.private, pair.public, false, null)
  }

  // endregion

  // region Group key storage

  private fun groupKeyName(groupId: String, version: Int) = "gk_${groupId}_v$version"

  private fun loadGroupKey(groupId: String, version: Int): ByteArray? {
    if (version < 1) return null
    val name = groupKeyName(groupId, version)
    val sealed = prefs.getString(name, null) ?: return null
    return aesGcmOpen(masterKey(), unb64(sealed), name.toByteArray())
  }

  private fun storeGroupKey(groupId: String, version: Int, raw: ByteArray) {
    val name = groupKeyName(groupId, version)
    val sealed = aesGcmSeal(masterKey(), raw, name.toByteArray())
    if (!prefs.edit().putString(name, b64(sealed)).commit()) {
      throw CryptoFailure("E2E_ERROR", "Could not persist group key")
    }
  }

  /** keyVersion 0 = legacy non-exportable keystore key from before key sharing. */
  private fun hasLegacyKey(groupId: String, version: Int): Boolean =
    version == 0 && androidKeyStore().containsAlias(LEGACY_GROUP_PREFIX + groupId)

  private fun messageKey(groupId: String, version: Int): SecretKey {
    if (version == 0) {
      val keyStore = androidKeyStore()
      val alias = LEGACY_GROUP_PREFIX + groupId
      if (!keyStore.containsAlias(alias)) {
        throw CryptoFailure("E2E_NO_GROUP_KEY", "Group key not available on this device")
      }
      return (keyStore.getEntry(alias, null) as KeyStore.SecretKeyEntry).secretKey
    }
    val raw = loadGroupKey(groupId, version)
      ?: throw CryptoFailure("E2E_NO_GROUP_KEY", "Group key not available on this device")
    return SecretKeySpec(raw, "AES").also { Arrays.fill(raw, 0) }
  }

  private fun masterKey(): SecretKey {
    val keyStore = androidKeyStore()
    if (keyStore.containsAlias(MASTER_ALIAS)) {
      return (keyStore.getEntry(MASTER_ALIAS, null) as KeyStore.SecretKeyEntry).secretKey
    }
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE)
    generator.init(
      KeyGenParameterSpec.Builder(
        MASTER_ALIAS,
        KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
      )
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setKeySize(256)
        .build(),
    )
    return generator.generateKey()
  }

  // endregion

  // region Primitives

  private fun androidKeyStore(): KeyStore =
    KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }

  private fun ecdh(priv: PrivateKey, peer: PublicKey, provider: String?): ByteArray {
    val agreement = if (provider != null) {
      KeyAgreement.getInstance("ECDH", provider)
    } else {
      KeyAgreement.getInstance("ECDH")
    }
    agreement.init(priv)
    agreement.doPhase(peer, true)
    return agreement.generateSecret()
  }

  /** RFC 5869 HKDF-SHA256 (matches CryptoKit hkdfDerivedSymmetricKey). */
  private fun hkdfSha256(ikm: ByteArray, salt: ByteArray, info: ByteArray, length: Int): ByteArray {
    val mac = Mac.getInstance("HmacSHA256")
    mac.init(SecretKeySpec(salt, "HmacSHA256"))
    val prk = mac.doFinal(ikm)

    mac.init(SecretKeySpec(prk, "HmacSHA256"))
    val out = ByteArray(length)
    var previous = ByteArray(0)
    var offset = 0
    var counter = 1
    while (offset < length) {
      mac.update(previous)
      mac.update(info)
      mac.update(counter.toByte())
      previous = mac.doFinal()
      val n = minOf(previous.size, length - offset)
      System.arraycopy(previous, 0, out, offset, n)
      offset += n
      counter++
    }
    Arrays.fill(prk, 0)
    return out
  }

  /** Returns nonce(12) || ciphertext || tag(16), matching CryptoKit's combined form. */
  private fun aesGcmSeal(key: SecretKey, plaintext: ByteArray, aad: ByteArray?): ByteArray {
    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
    if (key is SecretKeySpec) {
      cipher.init(Cipher.ENCRYPT_MODE, key, GCMParameterSpec(128, ByteArray(12).also { random.nextBytes(it) }))
    } else {
      cipher.init(Cipher.ENCRYPT_MODE, key) // AndroidKeyStore generates its own IV.
    }
    aad?.let { cipher.updateAAD(it) }
    val iv = cipher.iv
    val ct = cipher.doFinal(plaintext)
    return iv + ct
  }

  private fun aesGcmOpen(key: SecretKey, combined: ByteArray, aad: ByteArray?): ByteArray {
    if (combined.size < 12 + 16) throw CryptoFailure("E2E_ERROR", "Payload too short")
    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, combined, 0, 12))
    aad?.let { cipher.updateAAD(it) }
    return cipher.doFinal(combined, 12, combined.size - 12)
  }

  private fun keyId(publicKeyDer: ByteArray): String =
    MessageDigest.getInstance("SHA-256").digest(publicKeyDer)
      .copyOf(16)
      .joinToString("") { "%02x".format(it) }

  private fun wrapInfo(groupId: String, version: Int, recipientKeyId: String): ByteArray =
    "notfap/gk-wrap/v1|$groupId|$version|$recipientKeyId".toByteArray(StandardCharsets.UTF_8)

  private fun b64(bytes: ByteArray): String = Base64.encodeToString(bytes, Base64.NO_WRAP)

  private fun unb64(value: String): ByteArray =
    try {
      Base64.decode(value, Base64.NO_WRAP)
    } catch (e: IllegalArgumentException) {
      throw CryptoFailure("E2E_ERROR", "Invalid base64 input")
    }

  /** Never include key material or plaintext in rejection messages. */
  private inline fun guarded(promise: Promise, body: () -> Unit) {
    try {
      body()
    } catch (e: CryptoFailure) {
      promise.reject(e.code, e.message)
    } catch (e: Exception) {
      promise.reject("E2E_ERROR", "Cryptographic operation failed")
    }
  }

  // endregion

  companion object {
    private const val ANDROID_KEYSTORE = "AndroidKeyStore"
    private const val PREFS_NAME = "notfap_e2e_store"
    private const val IDENTITY_ALIAS = "notfap_identity_v1"
    private const val MASTER_ALIAS = "notfap_master_v1"
    private const val LEGACY_GROUP_PREFIX = "notfap_group_"
    private const val SW_IDENTITY_PREF = "identity_sw_v1"
    private const val SW_IDENTITY_PUB_PREF = "identity_sw_pub_v1"
  }
}
