import { Result } from '@core/errors/AppError';

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';
export type TestReminderDelivery = 'sent' | 'soundDisabled';

export interface ReminderDelivery {
  /** Play the reminder chime; false delivers silently. */
  sound: boolean;
}

/** Device-local notification scheduling. Nothing here touches the network. */
export interface ReminderScheduler {
  getPermission(): Promise<NotificationPermission>;
  /** May show the system prompt; resolves to the resulting permission. */
  requestPermission(): Promise<NotificationPermission>;
  /** Cancels every pending check-in reminder and queues one per date. An empty list just cancels. */
  replaceReminders(
    fireDates: Date[],
    delivery: ReminderDelivery,
  ): Promise<Result<void>>;
  /**
   * Whether queued reminders fire at the exact minute. False on Android 12+
   * without "Alarms & reminders" access: they still fire, possibly late.
   */
  canFireOnTime(): Promise<boolean>;
  /** Opens the system page where the user can grant on-time delivery. */
  openOnTimeSettings(): Promise<void>;
  /** Shows one sample reminder at `fireAt`, leaving the daily queue untouched. */
  sendTest(
    fireAt: Date,
    delivery: ReminderDelivery,
  ): Promise<Result<TestReminderDelivery>>;
}
