import {
  LanguagePreference,
  SYSTEM_LANGUAGE,
} from '@features/settings/domain/entities/LanguagePreference';
import en from './locales/en.json';
import es from './locales/es.json';

export const resources = {
  en: { translation: en },
  es: { translation: es },
} as const;

export type SupportedLanguage = keyof typeof resources;
export type AppLanguagePreference = LanguagePreference<SupportedLanguage>;

export const supportedLanguages = Object.keys(resources) as SupportedLanguage[];
export const FALLBACK_LANGUAGE: SupportedLanguage = 'en';

export function isSupportedLanguage(code: string): code is SupportedLanguage {
  return Object.prototype.hasOwnProperty.call(resources, code);
}

export function resolveLanguage(
  preference: AppLanguagePreference,
  deviceLocales: readonly { languageCode: string }[],
): SupportedLanguage {
  if (preference !== SYSTEM_LANGUAGE) {
    return preference;
  }

  for (const { languageCode } of deviceLocales) {
    if (isSupportedLanguage(languageCode)) {
      return languageCode;
    }
  }
  return FALLBACK_LANGUAGE;
}
