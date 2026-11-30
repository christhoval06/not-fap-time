import { ok, Result } from '@core/errors/AppError';
import {
  LanguagePreference,
  SYSTEM_LANGUAGE,
} from '../entities/LanguagePreference';
import { LanguagePreferenceRepository } from '../repository/LanguagePreferenceRepository';

export class GetLanguagePreferenceUseCase<LanguageCode extends string> {
  constructor(
    private readonly repository: LanguagePreferenceRepository<LanguageCode>,
  ) {}

  async execute(): Promise<Result<LanguagePreference<LanguageCode>>> {
    const result = await this.repository.get();
    return result.ok ? ok(result.data ?? SYSTEM_LANGUAGE) : result;
  }
}
