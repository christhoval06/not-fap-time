import { Result } from '@core/errors/AppError';
import { AppPreferences } from '../entities/AppPreferences';
import { PreferencesRepository } from '../repository/PreferencesRepository';

export class GetPreferencesUseCase {
  constructor(private readonly repository: PreferencesRepository) {}

  execute(): Promise<Result<AppPreferences>> {
    return this.repository.getPreferences();
  }
}
