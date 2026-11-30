import { AppError, err, ok, Result } from '@core/errors/AppError';
import {
  isValidReminderTime,
  ReminderSettings,
} from '../entities/ReminderSettings';
import { ReminderSettingsRepository } from '../repository/ReminderSettingsRepository';
import {
  ReminderSyncStatus,
  SyncCheckInRemindersUseCase,
} from './SyncCheckInRemindersUseCase';

export interface ReminderSettingsUpdate {
  settings: ReminderSettings;
  /** Null when the settings saved but the device queue could not be updated. */
  status: ReminderSyncStatus | null;
}

/** Saves the reminder settings and re-queues reminders to match them. */
export class UpdateReminderSettingsUseCase {
  constructor(
    private readonly repository: ReminderSettingsRepository,
    private readonly syncReminders: SyncCheckInRemindersUseCase,
  ) {}

  async execute(
    next: ReminderSettings,
  ): Promise<Result<ReminderSettingsUpdate>> {
    if (!isValidReminderTime(next.hour, next.minute)) {
      return err(
        new AppError('VALIDATION_ERROR', 'Reminder time is out of range'),
      );
    }
    const saved = await this.repository.saveSettings(next);
    if (!saved.ok) {
      return saved;
    }
    // Turning reminders on (or picking a time) is the moment to ask for permission.
    const synced = await this.syncReminders.execute({
      promptForPermission: next.enabled,
    });
    return ok({
      settings: saved.data,
      status: synced.ok ? synced.data : null,
    });
  }
}
