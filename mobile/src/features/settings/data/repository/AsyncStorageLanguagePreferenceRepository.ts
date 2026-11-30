import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import {
  LanguagePreference,
  SYSTEM_LANGUAGE,
} from '../../domain/entities/LanguagePreference';
import { LanguagePreferenceRepository } from '../../domain/repository/LanguagePreferenceRepository';

const STORAGE_KEY = '@notfap/language_preference';

export class AsyncStorageLanguagePreferenceRepository<
  LanguageCode extends string,
> implements LanguagePreferenceRepository<LanguageCode>
{
  constructor(
    private readonly isSupportedLanguage: (
      code: string,
    ) => code is LanguageCode,
  ) {}

  async get(): Promise<Result<LanguagePreference<LanguageCode> | null>> {
    try {
      const value = await AsyncStorage.getItem(STORAGE_KEY);
      if (
        value === SYSTEM_LANGUAGE ||
        (value && this.isSupportedLanguage(value))
      ) {
        return ok(value);
      }
      return ok(null);
    } catch (cause) {
      return err(
        new AppError(
          'UNKNOWN_ERROR',
          'Could not read language preference',
          cause,
        ),
      );
    }
  }

  async save(
    preference: LanguagePreference<LanguageCode>,
  ): Promise<Result<void>> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, preference);
      return ok(undefined);
    } catch (cause) {
      return err(
        new AppError(
          'UNKNOWN_ERROR',
          'Could not save language preference',
          cause,
        ),
      );
    }
  }
}
