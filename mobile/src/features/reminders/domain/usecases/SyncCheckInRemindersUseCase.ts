import { ok, Result } from '@core/errors/AppError';
import { computeReminderDates } from '../entities/ReminderSettings';
import { CheckInStatusProvider } from '../repository/CheckInStatusProvider';
import { ReminderScheduler } from '../repository/ReminderScheduler';
import { ReminderSettingsRepository } from '../repository/ReminderSettingsRepository';

export type ReminderSyncStatus = 'scheduled' | 'disabled' | 'permissionDenied';

export interface SyncRemindersOptions {
  /** Show the system notification prompt if permission is missing. */
  promptForPermission?: boolean;
  now?: Date;
  /** The date returned by a check-in or reset. Null means there is no check-in. */
  lastCheckInDate?: string | null;
}

/**
 * Brings the device's queued reminders in line with the settings and today's
 * check-in. Safe to call often: it always replaces the whole queue.
 */
export class SyncCheckInRemindersUseCase {
  constructor(
    private readonly settingsRepository: ReminderSettingsRepository,
    private readonly checkInStatus: CheckInStatusProvider,
    private readonly scheduler: ReminderScheduler,
  ) {}

  async execute(
    options: SyncRemindersOptions = {},
  ): Promise<Result<ReminderSyncStatus>> {
    const settingsResult = await this.settingsRepository.getSettings();
    if (!settingsResult.ok) {
      return settingsResult;
    }
    const settings = settingsResult.data;
    const delivery = { sound: settings.soundEnabled };

    if (!settings.enabled) {
      const cleared = await this.scheduler.replaceReminders([], delivery);
      return cleared.ok ? ok('disabled') : cleared;
    }

    let permission = await this.scheduler.getPermission();
    if (permission !== 'granted' && options.promptForPermission) {
      permission = await this.scheduler.requestPermission();
    }
    if (permission !== 'granted') {
      const cleared = await this.scheduler.replaceReminders([], delivery);
      return cleared.ok ? ok('permissionDenied') : cleared;
    }

    // If the streak can't be read (offline, signed out), still remind: a
    // reminder on a day already logged is better than a missed one.
    const lastCheckIn =
      options.lastCheckInDate === undefined
        ? await this.checkInStatus.getLastCheckInDate()
        : ok(options.lastCheckInDate);
    const dates = computeReminderDates(
      settings,
      lastCheckIn.ok ? lastCheckIn.data : null,
      options.now ?? new Date(),
    );

    const scheduled = await this.scheduler.replaceReminders(dates, delivery);
    return scheduled.ok ? ok('scheduled') : scheduled;
  }
}
