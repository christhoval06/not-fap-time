import { NativeModules } from 'react-native';

/** Semantic UI sounds: callers say what happened, the native side picks the file. */
export type SoundEffect = 'checkIn' | 'slip';

export interface SoundService {
  play(effect: SoundEffect): void;
  /** Mirrors the user's "Sound effects" setting; when off every call is a no-op. */
  setEnabled(enabled: boolean): void;
}

interface NativeSoundEffectsModule {
  play(name: string): void;
}

const nativeSounds = NativeModules.SoundEffectsModule as
  | NativeSoundEffectsModule
  | undefined;

/** Bundled file names (res/raw on Android, app bundle on iOS). */
const FILES: Record<SoundEffect, string> = {
  checkIn: 'check_in',
  slip: 'slip',
};

let enabled = true;

export const soundService: SoundService = {
  play: effect => {
    if (!enabled || !nativeSounds) {
      return;
    }
    try {
      nativeSounds.play(FILES[effect]);
    } catch {
      // Sounds are a nicety; never let them break a user action.
    }
  },
  setEnabled: value => {
    enabled = value;
  },
};
