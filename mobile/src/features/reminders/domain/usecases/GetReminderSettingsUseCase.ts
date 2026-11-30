import { Result } from '@core/errors/AppError';
import { ReminderSettings } from '../entities/ReminderSettings';
import { ReminderSettingsRepository } from '../repository/ReminderSettingsRepository';

export class GetReminderSettingsUseCase {
  constructor(private readonly repository: ReminderSettingsRepository) {}

  execute(): Promise<Result<ReminderSettings>> {
    return this.repository.getSettings();
  }
}
