import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import {
  AppPreferences,
  DEFAULT_PREFERENCES,
  PreferenceKey,
} from '@features/settings/domain/entities/AppPreferences';
import { PreferencesRepository } from '@features/settings/domain/repository/PreferencesRepository';

/** Storage keys. The first two are also read by App.tsx at launch. */
export const PREFERENCE_STORAGE_KEYS: Record<PreferenceKey, string> = {
  appLockEnabled: '@notfap/pin_enabled',
  biometricEnabled: '@notfap/biometric_enabled',
  hideInAppSwitcher: '@notfap/hide_app_switcher',
  hapticsEnabled: '@notfap/haptics_enabled',
  soundEnabled: '@notfap/sound_enabled',
};

const KEYS = Object.keys(PREFERENCE_STORAGE_KEYS) as PreferenceKey[];

export class AsyncStoragePreferencesRepository
  implements PreferencesRepository
{
  async getPreferences(): Promise<Result<AppPreferences>> {
    try {
      const values = await Promise.all(
        KEYS.map(key => AsyncStorage.getItem(PREFERENCE_STORAGE_KEYS[key])),
      );
      const prefs = { ...DEFAULT_PREFERENCES };
      KEYS.forEach((key, index) => {
        const raw = values[index];
        if (raw === 'true' || raw === 'false') {
          prefs[key] = raw === 'true';
        }
      });
      return ok(prefs);
    } catch (e) {
      return err(
        new AppError('UNKNOWN_ERROR', 'Could not read preferences', e),
      );
    }
  }

  async savePreferences(
    prefs: AppPreferences,
  ): Promise<Result<AppPreferences>> {
    try {
      await Promise.all(
        KEYS.map(key =>
          AsyncStorage.setItem(
            PREFERENCE_STORAGE_KEYS[key],
            String(prefs[key]),
          ),
        ),
      );
      return ok(prefs);
    } catch (e) {
      return err(
        new AppError('UNKNOWN_ERROR', 'Could not save preferences', e),
      );
    }
  }
}
