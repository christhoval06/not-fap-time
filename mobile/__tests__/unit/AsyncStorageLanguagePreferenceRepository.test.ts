import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSupportedLanguage } from '@core/l10n/languageResources';
import { AsyncStorageLanguagePreferenceRepository } from '@features/settings/data/repository/AsyncStorageLanguagePreferenceRepository';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

const getItem = jest.mocked(AsyncStorage.getItem);
const setItem = jest.mocked(AsyncStorage.setItem);

describe('AsyncStorageLanguagePreferenceRepository', () => {
  const repo = new AsyncStorageLanguagePreferenceRepository(
    isSupportedLanguage,
  );

  it.each([null, 'fr', 'constructor'])(
    'treats empty or unsupported stored values (%s) as absent',
    async value => {
      getItem.mockResolvedValueOnce(value);
      await expect(repo.get()).resolves.toEqual({ ok: true, data: null });
    },
  );

  it.each(['system', 'es'])('reads the stored %s preference', async value => {
    getItem.mockResolvedValueOnce(value);
    await expect(repo.get()).resolves.toEqual({ ok: true, data: value });
  });

  it('stores the preference under a dedicated key', async () => {
    setItem.mockResolvedValueOnce(undefined);
    await expect(repo.save('es')).resolves.toEqual({
      ok: true,
      data: undefined,
    });
    expect(setItem).toHaveBeenLastCalledWith(
      '@notfap/language_preference',
      'es',
    );
  });

  it('maps a rejected write to an app error', async () => {
    const cause = new Error('Storage unavailable');
    setItem.mockRejectedValueOnce(cause);
    await expect(repo.save('es')).resolves.toMatchObject({
      ok: false,
      error: { code: 'UNKNOWN_ERROR', cause },
    });
  });
});
