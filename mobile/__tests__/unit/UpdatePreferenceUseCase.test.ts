import { ok, Result } from '@core/errors/AppError';
import {
  AppPreferences,
  DEFAULT_PREFERENCES,
} from '@features/settings/domain/entities/AppPreferences';
import { PreferencesRepository } from '@features/settings/domain/repository/PreferencesRepository';
import { UpdatePreferenceUseCase } from '@features/settings/domain/usecases/UpdatePreferenceUseCase';

class InMemoryPreferencesRepository implements PreferencesRepository {
  public saved: AppPreferences = { ...DEFAULT_PREFERENCES };

  async getPreferences(): Promise<Result<AppPreferences>> {
    return ok(this.saved);
  }

  async savePreferences(
    prefs: AppPreferences,
  ): Promise<Result<AppPreferences>> {
    this.saved = prefs;
    return ok(prefs);
  }
}

describe('UpdatePreferenceUseCase', () => {
  it('saves a single preference', async () => {
    const repo = new InMemoryPreferencesRepository();
    const result = await new UpdatePreferenceUseCase(repo).execute(
      DEFAULT_PREFERENCES,
      'hideInAppSwitcher',
      false,
    );
    expect(result.ok).toBe(true);
    expect(repo.saved).toEqual({
      ...DEFAULT_PREFERENCES,
      hideInAppSwitcher: false,
    });
  });

  it('defaults haptic feedback to on and toggles it independently', async () => {
    expect(DEFAULT_PREFERENCES.hapticsEnabled).toBe(true);
    const repo = new InMemoryPreferencesRepository();
    await new UpdatePreferenceUseCase(repo).execute(
      DEFAULT_PREFERENCES,
      'hapticsEnabled',
      false,
    );
    expect(repo.saved).toEqual({ ...DEFAULT_PREFERENCES, hapticsEnabled: false });
  });

  it('defaults sound effects to on and toggles them independently', async () => {
    expect(DEFAULT_PREFERENCES.soundEnabled).toBe(true);
    const repo = new InMemoryPreferencesRepository();
    await new UpdatePreferenceUseCase(repo).execute(
      DEFAULT_PREFERENCES,
      'soundEnabled',
      false,
    );
    expect(repo.saved).toEqual({ ...DEFAULT_PREFERENCES, soundEnabled: false });
  });

  it('turns biometric unlock off when the app lock is disabled', async () => {
    const repo = new InMemoryPreferencesRepository();
    await new UpdatePreferenceUseCase(repo).execute(
      DEFAULT_PREFERENCES,
      'appLockEnabled',
      false,
    );
    expect(repo.saved.appLockEnabled).toBe(false);
    expect(repo.saved.biometricEnabled).toBe(false);
  });

  it('leaves biometric unlock alone when the app lock is enabled', async () => {
    const repo = new InMemoryPreferencesRepository();
    const start = {
      ...DEFAULT_PREFERENCES,
      appLockEnabled: false,
      biometricEnabled: false,
    };
    await new UpdatePreferenceUseCase(repo).execute(
      start,
      'appLockEnabled',
      true,
    );
    expect(repo.saved).toEqual({ ...start, appLockEnabled: true });
  });
});
