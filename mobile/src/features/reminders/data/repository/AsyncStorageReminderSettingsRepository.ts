import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { ReminderSettings } from '@features/reminders/domain/entities/ReminderSettings';
import { ReminderSettingsRepository } from '@features/reminders/domain/repository/ReminderSettingsRepository';
import {
  reminderSettingsFromJson,
  reminderSettingsToModel,
} from '../models/ReminderSettingsModel';

const REMINDER_SETTINGS_KEY = '@notfap/checkin_reminder';

export class AsyncStorageReminderSettingsRepository
  implements ReminderSettingsRepository
{
  async getSettings(): Promise<Result<ReminderSettings>> {
    try {
      return ok(
        reminderSettingsFromJson(
          await AsyncStorage.getItem(REMINDER_SETTINGS_KEY),
        ),
      );
    } catch (e) {
      return err(
        new AppError('UNKNOWN_ERROR', 'Could not read reminder settings', e),
      );
    }
  }

  async saveSettings(
    settings: ReminderSettings,
  ): Promise<Result<ReminderSettings>> {
    try {
      await AsyncStorage.setItem(
        REMINDER_SETTINGS_KEY,
        JSON.stringify(reminderSettingsToModel(settings)),
      );
      return ok(settings);
    } catch (e) {
      return err(
        new AppError('UNKNOWN_ERROR', 'Could not save reminder settings', e),
      );
    }
  }
}
