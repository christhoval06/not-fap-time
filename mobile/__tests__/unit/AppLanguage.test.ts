import i18n, { applyLanguagePreference } from '@core/l10n/i18n';
import { getLocales } from 'react-native-localize';

jest.mock('react-native-localize', () => ({
  getLocales: jest.fn(() => []),
}));

const mockGetLocales = jest.mocked(getLocales);

function setDeviceLanguage(languageCode: string) {
  mockGetLocales.mockReturnValue([
    {
      languageCode,
      languageTag: languageCode,
      countryCode: 'US',
      isRTL: false,
    },
  ]);
}

describe('app localization', () => {
  it('applies the override and re-reads the device locale in system mode', async () => {
    setDeviceLanguage('en');
    await applyLanguagePreference('es');
    expect(i18n.t('settings.language.title')).toBe('Idioma');

    await applyLanguagePreference('system');
    expect(i18n.t('settings.language.title')).toBe('Language');

    setDeviceLanguage('es');
    await applyLanguagePreference('system');
    expect(i18n.t('settings.language.title')).toBe('Idioma');
  });

  it('looks up native names in their own locale', async () => {
    await applyLanguagePreference('en');
    expect(i18n.getFixedT('es')('settings.language.nativeName')).toBe(
      'Español',
    );

    await applyLanguagePreference('es');
    expect(i18n.getFixedT('en')('settings.language.nativeName')).toBe(
      'English',
    );
  });
});
