import { NativeModules, Platform, Vibration } from 'react-native';

/**
 * Semantic haptic feedback. Callers say *what happened*, not how to buzz,
 * so each platform can pick the right native pattern.
 */
export interface HapticsService {
  /** Picking a value: toggles, keypad digits, tabs, page swipes. */
  selection(): void;
  /** A light, everyday button press. */
  tap(): void;
  /** Committing a meaningful action (check-in, send, confirm). */
  impact(): void;
  success(): void;
  warning(): void;
  error(): void;
  /** Mirrors the user's "Haptic feedback" setting; when off every call is a no-op. */
  setEnabled(enabled: boolean): void;
}

type ImpactStyle = 'light' | 'medium' | 'heavy' | 'soft' | 'rigid';
type NotificationType = 'success' | 'warning' | 'error';

interface NativeHapticsModule {
  impact(style: ImpactStyle): void;
  notification(type: NotificationType): void;
  selection(): void;
}

const nativeHaptics = NativeModules.HapticsModule as
  | NativeHapticsModule
  | undefined;

/**
 * Plain-vibration fallback for Android builds without the native module.
 * iOS gets none: its Vibration API only plays a long buzz, which is worse
 * than silence for subtle feedback.
 */
const vibrate = (pattern: number | number[]) => {
  if (Platform.OS === 'android') {
    Vibration.vibrate(pattern);
  }
};

let enabled = true;

const safely = (action: () => void) => {
  if (!enabled) {
    return;
  }
  try {
    action();
  } catch {
    // Haptics are a nicety; never let them break a user action.
  }
};

export const hapticsService: HapticsService = {
  selection: () =>
    safely(() =>
      nativeHaptics ? nativeHaptics.selection() : vibrate(8),
    ),
  tap: () =>
    safely(() =>
      nativeHaptics ? nativeHaptics.impact('light') : vibrate(10),
    ),
  impact: () =>
    safely(() =>
      nativeHaptics ? nativeHaptics.impact('medium') : vibrate(20),
    ),
  success: () =>
    safely(() =>
      nativeHaptics
        ? nativeHaptics.notification('success')
        : vibrate([0, 15, 70, 25]),
    ),
  warning: () =>
    safely(() =>
      nativeHaptics
        ? nativeHaptics.notification('warning')
        : vibrate([0, 30, 80, 30]),
    ),
  error: () =>
    safely(() =>
      nativeHaptics
        ? nativeHaptics.notification('error')
        : vibrate([0, 40, 60, 40, 60, 40]),
    ),
  setEnabled: (value) => {
    enabled = value;
  },
};
