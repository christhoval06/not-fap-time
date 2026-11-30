import {
  isSupportedLanguage,
  resolveLanguage,
} from '@core/l10n/languageResources';

describe('resolveLanguage', () => {
  it('uses the first supported device language in device order', () => {
    expect(
      resolveLanguage('system', [
        { languageCode: 'fr' },
        { languageCode: 'es' },
        { languageCode: 'en' },
      ]),
    ).toBe('es');
  });

  it('falls back to English when no device language is supported', () => {
    expect(resolveLanguage('system', [{ languageCode: 'fr' }])).toBe('en');
    expect(resolveLanguage('system', [])).toBe('en');
  });

  it('honors an explicit override even when the device prefers another language', () => {
    expect(resolveLanguage('es', [{ languageCode: 'en' }])).toBe('es');
  });
});

describe('isSupportedLanguage', () => {
  it('recognizes only registered language codes', () => {
    expect(isSupportedLanguage('en')).toBe(true);
    expect(isSupportedLanguage('es')).toBe(true);
    expect(isSupportedLanguage('fr')).toBe(false);
    expect(isSupportedLanguage('constructor')).toBe(false);
  });
});
