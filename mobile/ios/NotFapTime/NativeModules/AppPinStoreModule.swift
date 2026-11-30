import Foundation
import React
import Security

@objc(AppPinStore)
final class AppPinStoreModule: NSObject {
  private let query: [String: Any] = [
    kSecClass as String: kSecClassGenericPassword,
    kSecAttrService as String: "dev.christhoval.apps.notfap.applock",
    kSecAttrAccount as String: "app_pin_v1",
  ]

  @objc
  static func requiresMainQueueSetup() -> Bool {
    return false
  }

  @objc(getPin:rejecter:)
  func getPin(
    _ resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    var readQuery = query
    readQuery[kSecReturnData as String] = true
    readQuery[kSecMatchLimit as String] = kSecMatchLimitOne

    var item: CFTypeRef?
    let status = SecItemCopyMatching(readQuery as CFDictionary, &item)
    if status == errSecItemNotFound {
      resolve(NSNull())
      return
    }
    guard status == errSecSuccess,
          let data = item as? Data,
          let pin = String(data: data, encoding: .utf8) else {
      reject("PIN_STORE_ERROR", "Could not read the app PIN", nil)
      return
    }
    resolve(pin)
  }

  @objc(setPin:resolver:rejecter:)
  func setPin(
    _ value: Any?,
    resolver resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    guard let pin = value as? String,
          pin.utf8.count == 4,
          pin.utf8.allSatisfy({ (48...57).contains($0) }) else {
      reject("PIN_INVALID", "The app PIN must be four ASCII digits", nil)
      return
    }

    let attributes: [String: Any] = [
      kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
      kSecValueData as String: Data(pin.utf8),
    ]
    var status = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
    if status == errSecItemNotFound {
      let item = query.merging(attributes) { _, new in new }
      status = SecItemAdd(item as CFDictionary, nil)
      if status == errSecDuplicateItem {
        status = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
      }
    }
    guard status == errSecSuccess else {
      reject("PIN_STORE_ERROR", "Could not save the app PIN", nil)
      return
    }
    resolve(NSNull())
  }
}
