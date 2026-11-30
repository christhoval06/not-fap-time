import { NativeModules } from 'react-native';

export interface NativeReminderItem {
  id: string;
  /** Epoch milliseconds. */
  fireAt: number;
  title: string;
  body: string;
  /** Play the bundled reminder chime; false delivers silently. */
  sound: boolean;
}

/** Android notification channel names (shown in system settings). iOS ignores them. */
export interface NativeChannelNames {
  sound: string;
  silent: string;
}

/** Native bridge (Swift: UNUserNotificationCenter, Kotlin: AlarmManager + NotificationManager). */
export interface LocalNotificationsNativeModule {
  /** iOS: 'granted' | 'denied' | 'undetermined'. Android: 'granted' | 'denied'. */
  getPermissionStatus(): Promise<string>;
  /** iOS only. Android asks through PermissionsAndroid. */
  requestPermission(): Promise<boolean>;
  /** Cancels all pending + delivered notifications in `group`, then schedules `items`. */
  replaceAll(
    group: string,
    channels: NativeChannelNames,
    items: NativeReminderItem[],
  ): Promise<void>;
  /** Shows one notification at `item.fireAt` (seconds away) without touching other queued ones. */
  showTest(
    group: string,
    channels: NativeChannelNames,
    item: NativeReminderItem,
  ): Promise<'sent' | 'soundDisabled' | null>;
}

/** Android-only extras for exact alarm timing (Android 12+). */
export interface ExactAlarmNativeModule {
  canScheduleExactAlarms(): Promise<boolean>;
  openExactAlarmSettings(): Promise<void>;
}

export const localNotificationsModule = NativeModules.LocalNotificationsModule as
  | (LocalNotificationsNativeModule & Partial<ExactAlarmNativeModule>)
  | undefined;
