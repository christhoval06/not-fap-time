import { Result } from '@core/errors/AppError';
import { LanguagePreference } from '../entities/LanguagePreference';
import { LanguagePreferenceRepository } from '../repository/LanguagePreferenceRepository';

export class SetLanguagePreferenceUseCase<LanguageCode extends string> {
  constructor(
    private readonly repository: LanguagePreferenceRepository<LanguageCode>,
  ) {}

  execute(preference: LanguagePreference<LanguageCode>): Promise<Result<void>> {
    return this.repository.save(preference);
  }
}
