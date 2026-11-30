import { Result } from '@core/errors/AppError';
import { AppPreferences } from '../entities/AppPreferences';

export interface PreferencesRepository {
  getPreferences(): Promise<Result<AppPreferences>>;
  savePreferences(prefs: AppPreferences): Promise<Result<AppPreferences>>;
}
