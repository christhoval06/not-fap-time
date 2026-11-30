import { Result } from '@core/errors/AppError';
import {
  AppPreferences,
  applyPreferenceChange,
  PreferenceKey,
} from '../entities/AppPreferences';
import { PreferencesRepository } from '../repository/PreferencesRepository';

export class UpdatePreferenceUseCase {
  constructor(private readonly repository: PreferencesRepository) {}

  execute(
    current: AppPreferences,
    key: PreferenceKey,
    value: boolean,
  ): Promise<Result<AppPreferences>> {
    return this.repository.savePreferences(
      applyPreferenceChange(current, key, value),
    );
  }
}
