import Foundation
import UIKit

/// Thin wrapper over UIKit feedback generators. iOS already honours the
/// user's "System Haptics" switch, so no extra checks are needed here.
@objc(HapticsModule)
final class HapticsModule: NSObject {
  @objc
  static func requiresMainQueueSetup() -> Bool {
    return false
  }

  @objc(impact:)
  func impact(_ style: String) {
    DispatchQueue.main.async {
      let generator = UIImpactFeedbackGenerator(style: Self.impactStyle(style))
      generator.prepare()
      generator.impactOccurred()
    }
  }

  @objc(notification:)
  func notification(_ type: String) {
    DispatchQueue.main.async {
      let generator = UINotificationFeedbackGenerator()
      generator.prepare()
      generator.notificationOccurred(Self.notificationType(type))
    }
  }

  @objc
  func selection() {
    DispatchQueue.main.async {
      let generator = UISelectionFeedbackGenerator()
      generator.prepare()
      generator.selectionChanged()
    }
  }

  private static func impactStyle(_ value: String) -> UIImpactFeedbackGenerator.FeedbackStyle {
    switch value {
    case "medium": return .medium
    case "heavy": return .heavy
    case "soft": return .soft
    case "rigid": return .rigid
    default: return .light
    }
  }

  private static func notificationType(_ value: String) -> UINotificationFeedbackGenerator.FeedbackType {
    switch value {
    case "warning": return .warning
    case "error": return .error
    default: return .success
    }
  }
}
