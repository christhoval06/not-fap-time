import { Result } from '@core/errors/AppError';
import { LanguagePreference } from '../entities/LanguagePreference';

export interface LanguagePreferenceRepository<LanguageCode extends string> {
  get(): Promise<Result<LanguagePreference<LanguageCode> | null>>;
  save(preference: LanguagePreference<LanguageCode>): Promise<Result<void>>;
}
