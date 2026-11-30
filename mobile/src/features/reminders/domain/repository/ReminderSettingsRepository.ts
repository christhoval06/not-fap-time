import { Result } from '@core/errors/AppError';
import { ReminderSettings } from '../entities/ReminderSettings';

export interface ReminderSettingsRepository {
  getSettings(): Promise<Result<ReminderSettings>>;
  saveSettings(settings: ReminderSettings): Promise<Result<ReminderSettings>>;
}
