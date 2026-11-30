import Foundation
import React
import UserNotifications

/// Device-local reminders through UNUserNotificationCenter. Nothing is sent
/// to a server; notifications are queued on the phone with a calendar trigger.
@objc(LocalNotificationsModule)
final class LocalNotificationsModule: NSObject {
  private let center = UNUserNotificationCenter.current()

  @objc
  static func requiresMainQueueSetup() -> Bool {
    return false
  }

  @objc(getPermissionStatus:rejecter:)
  func getPermissionStatus(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    center.getNotificationSettings { settings in
      switch settings.authorizationStatus {
      case .authorized, .provisional, .ephemeral:
        resolve("granted")
      case .denied:
        resolve("denied")
      default:
        resolve("undetermined")
      }
    }
  }

  @objc(requestPermission:rejecter:)
  func requestPermission(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, error in
      if let error = error {
        reject("E_NOTIFICATION_PERMISSION", error.localizedDescription, error)
        return
      }
      resolve(granted)
    }
  }

  @objc(replaceAll:channels:items:resolver:rejecter:)
  func replaceAll(
    _ group: String,
    channels: [String: Any],
    items: [[String: Any]],
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    let prefix = group
    center.getPendingNotificationRequests { [center] pending in
      let pendingIds = pending.map(\.identifier).filter { $0.hasPrefix(prefix) }
      center.removePendingNotificationRequests(withIdentifiers: pendingIds)

      center.getDeliveredNotifications { delivered in
        // Clear a reminder still sitting in Notification Center once it no longer applies.
        let deliveredIds = delivered.map(\.request.identifier).filter { $0.hasPrefix(prefix) }
        center.removeDeliveredNotifications(withIdentifiers: deliveredIds)

        let dispatchGroup = DispatchGroup()
        let errorLock = NSLock()
        var firstError: Error?

        for item in items {
          guard
            let id = item["id"] as? String,
            let fireAt = item["fireAt"] as? Double,
            let title = item["title"] as? String,
            let body = item["body"] as? String
          else { continue }

          let date = Date(timeIntervalSince1970: fireAt / 1000)
          let components = Calendar.current.dateComponents(
            [.year, .month, .day, .hour, .minute], from: date)
          let content = Self.content(
            title: title, body: body, sound: item["sound"] as? Bool ?? true, group: group)

          let request = UNNotificationRequest(
            identifier: id,
            content: content,
            trigger: UNCalendarNotificationTrigger(dateMatching: components, repeats: false))

          dispatchGroup.enter()
          center.add(request) { error in
            if let error = error {
              errorLock.lock()
              if firstError == nil { firstError = error }
              errorLock.unlock()
            }
            dispatchGroup.leave()
          }
        }

        dispatchGroup.notify(queue: .global()) {
          if let error = firstError {
            reject("E_SCHEDULE", error.localizedDescription, error)
          } else {
            resolve(nil)
          }
        }
      }
    }
  }

  /// One sample reminder a few seconds from now. Uses its own group, so the daily queue is untouched.
  @objc(showTest:channels:item:resolver:rejecter:)
  func showTest(
    _ group: String,
    channels: [String: Any],
    item: [String: Any],
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard
      let id = item["id"] as? String,
      let fireAt = item["fireAt"] as? Double,
      let title = item["title"] as? String,
      let body = item["body"] as? String
    else {
      reject("E_SCHEDULE", "Invalid test notification", nil)
      return
    }
    let sound = item["sound"] as? Bool ?? true
    center.getNotificationSettings { [center] settings in
      let soundDisabled = sound &&
        (settings.authorizationStatus == .provisional || settings.soundSetting != .enabled)
      let delay = max(1, fireAt / 1000 - Date().timeIntervalSince1970)
      let request = UNNotificationRequest(
        identifier: id,
        content: Self.content(title: title, body: body, sound: sound, group: group),
        trigger: UNTimeIntervalNotificationTrigger(timeInterval: delay, repeats: false))
      center.add(request) { error in
        if let error = error {
          reject("E_SCHEDULE", error.localizedDescription, error)
        } else {
          resolve(soundDisabled ? "soundDisabled" : "sent")
        }
      }
    }
  }

  private static func content(
    title: String, body: String, sound: Bool, group: String
  ) -> UNMutableNotificationContent {
    let content = UNMutableNotificationContent()
    content.title = title
    content.body = body
    if sound {
      content.sound = Bundle.main.url(forResource: "reminder", withExtension: "wav") == nil
        ? .default
        : UNNotificationSound(named: UNNotificationSoundName("reminder.wav"))
    }
    content.threadIdentifier = group
    return content
  }
}
