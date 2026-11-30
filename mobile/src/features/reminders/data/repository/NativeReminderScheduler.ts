import { PermissionsAndroid, Platform } from 'react-native';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { toLocalDateKey } from '@features/reminders/domain/entities/ReminderSettings';
import {
  NotificationPermission,
  ReminderDelivery,
  ReminderScheduler,
  TestReminderDelivery,
} from '@features/reminders/domain/repository/ReminderScheduler';
import {
  ExactAlarmNativeModule,
  LocalNotificationsNativeModule,
  localNotificationsModule,
} from '../datasources/LocalNotificationsModule';

/** Localized copy, resolved at schedule time so a language change applies on the next sync. */
export interface ReminderContent {
  title: string;
  body: string;
  testTitle: string;
  testBody: string;
  /** Android notification channel names shown in system settings. */
  channelName: string;
  silentChannelName: string;
}

const REMINDER_GROUP = 'checkin-reminder';
/** Separate group so replacing the daily queue never cancels a pending test. */
const TEST_GROUP = 'checkin-test';

const channels = (content: ReminderContent) => ({
  sound: content.channelName,
  silent: content.silentChannelName,
});

const toPermission = (raw: string): NotificationPermission =>
  raw === 'granted' || raw === 'denied' ? raw : 'undetermined';

export class NativeReminderScheduler implements ReminderScheduler {
  constructor(
    private readonly content: () => ReminderContent,
    private readonly native:
      | (LocalNotificationsNativeModule & Partial<ExactAlarmNativeModule>)
      | undefined = localNotificationsModule,
  ) {}

  async getPermission(): Promise<NotificationPermission> {
    if (!this.native) {
      return 'denied';
    }
    try {
      return toPermission(await this.native.getPermissionStatus());
    } catch {
      return 'denied';
    }
  }

  async requestPermission(): Promise<NotificationPermission> {
    if (!this.native) {
      return 'denied';
    }
    try {
      if (Platform.OS === 'android') {
        // Android 12 and lower grant notifications at install; only 13+ (API 33) asks.
        if (Number(Platform.Version) >= 33) {
          await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          );
        }
        return this.getPermission();
      }
      return (await this.native.requestPermission()) ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }

  async replaceReminders(
    fireDates: Date[],
    delivery: ReminderDelivery,
  ): Promise<Result<void>> {
    if (!this.native) {
      return ok(undefined);
    }
    try {
      const content = this.content();
      await this.native.replaceAll(
        REMINDER_GROUP,
        channels(content),
        fireDates.map(date => ({
          id: `${REMINDER_GROUP}-${toLocalDateKey(date)}`,
          fireAt: date.getTime(),
          title: content.title,
          body: content.body,
          sound: delivery.sound,
        })),
      );
      return ok(undefined);
    } catch (e) {
      return err(
        new AppError('UNKNOWN_ERROR', 'Could not schedule reminders', e),
      );
    }
  }

  async sendTest(
    fireAt: Date,
    delivery: ReminderDelivery,
  ): Promise<Result<TestReminderDelivery>> {
    if (!this.native) {
      return err(
        new AppError('UNKNOWN_ERROR', 'Notifications are not available'),
      );
    }
    try {
      const content = this.content();
      const status = await this.native.showTest(TEST_GROUP, channels(content), {
        id: `${TEST_GROUP}-${fireAt.getTime()}`,
        fireAt: fireAt.getTime(),
        title: content.testTitle,
        body: content.testBody,
        sound: delivery.sound,
      });
      return ok(status ?? 'sent');
    } catch (e) {
      return err(
        new AppError('UNKNOWN_ERROR', 'Could not send test notification', e),
      );
    }
  }

  async canFireOnTime(): Promise<boolean> {
    // iOS calendar triggers are always on time; only Android 12+ gates exact alarms.
    if (Platform.OS !== 'android' || !this.native?.canScheduleExactAlarms) {
      return true;
    }
    try {
      return await this.native.canScheduleExactAlarms();
    } catch {
      return true;
    }
  }

  async openOnTimeSettings(): Promise<void> {
    try {
      await this.native?.openExactAlarmSettings?.();
    } catch {
      // Nothing more to do if the settings page can't open.
    }
  }
}
