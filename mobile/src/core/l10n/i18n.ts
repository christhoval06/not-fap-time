import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'react-native-localize';
import { SYSTEM_LANGUAGE } from '@features/settings/domain/entities/LanguagePreference';
import {
  AppLanguagePreference,
  FALLBACK_LANGUAGE,
  resolveLanguage,
  resources,
  SupportedLanguage,
  supportedLanguages,
} from './languageResources';

export { resources } from './languageResources';

export function getSystemLanguage(): SupportedLanguage {
  return resolveLanguage(SYSTEM_LANGUAGE, getLocales());
}

const initialization = i18n.use(initReactI18next).init({
  resources,
  supportedLngs: supportedLanguages,
  lng: getSystemLanguage(),
  fallbackLng: FALLBACK_LANGUAGE,
  interpolation: {
    escapeValue: false,
  },
});

export async function applyLanguagePreference(
  preference: AppLanguagePreference,
): Promise<SupportedLanguage> {
  await initialization;
  const language =
    preference === SYSTEM_LANGUAGE ? getSystemLanguage() : preference;
  if (i18n.language !== language) {
    await i18n.changeLanguage(language);
  }
  return language;
}

export default i18n;
