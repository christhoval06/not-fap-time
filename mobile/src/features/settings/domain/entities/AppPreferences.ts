export interface AppPreferences {
  /** PIN lock on launch and when returning from background. */
  appLockEnabled: boolean;
  /** Face ID / fingerprint unlock. Only meaningful while the app lock is on. */
  biometricEnabled: boolean;
  /** Cover the screen with a neutral shield in the app switcher. */
  hideInAppSwitcher: boolean;
  /** Vibration / haptic feedback on key actions. Off is useful in quiet or public places. */
  hapticsEnabled: boolean;
  /** Short sounds on check-in and slip. They follow the phone's silent mode. */
  soundEnabled: boolean;
}

export type PreferenceKey = keyof AppPreferences;

export const DEFAULT_PREFERENCES: AppPreferences = {
  appLockEnabled: true,
  biometricEnabled: true,
  hideInAppSwitcher: true,
  hapticsEnabled: true,
  soundEnabled: true,
};

/** Returns preferences with one change applied, keeping dependent settings consistent. */
export function applyPreferenceChange(
  current: AppPreferences,
  key: PreferenceKey,
  value: boolean,
): AppPreferences {
  const next: AppPreferences = { ...current, [key]: value };
  // Biometric unlock is a shortcut for the app lock; it cannot stay on without it.
  if (key === 'appLockEnabled' && !value) {
    next.biometricEnabled = false;
  }
  return next;
}
