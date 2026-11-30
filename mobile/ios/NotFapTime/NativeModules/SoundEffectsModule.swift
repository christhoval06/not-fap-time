import AudioToolbox
import Foundation
import React

/// Short UI sounds through System Sound Services: they follow the ring/silent
/// switch automatically and never interrupt music or podcasts.
@objc(SoundEffectsModule)
final class SoundEffectsModule: NSObject {
  private static let names = ["check_in", "slip", "reminder"]
  private var ids: [String: SystemSoundID] = [:]
  private let queue = DispatchQueue(label: "com.notfaptime.soundeffects")

  @objc
  static func requiresMainQueueSetup() -> Bool {
    return false
  }

  override init() {
    super.init()
    queue.async { [weak self] in self?.preload() }
  }

  deinit {
    ids.values.forEach { AudioServicesDisposeSystemSoundID($0) }
  }

  @objc(play:)
  func play(_ name: String) {
    queue.async { [weak self] in
      guard let self = self else { return }
      if self.ids[name] == nil { self.load(name) }
      if let id = self.ids[name] {
        AudioServicesPlaySystemSound(id)
      }
    }
  }

  private func preload() {
    Self.names.forEach(load)
  }

  private func load(_ name: String) {
    guard ids[name] == nil,
      let url = Bundle.main.url(forResource: name, withExtension: "wav")
    else { return }
    var id: SystemSoundID = 0
    if AudioServicesCreateSystemSoundID(url as CFURL, &id) == kAudioServicesNoError {
      ids[name] = id
    }
  }
}
