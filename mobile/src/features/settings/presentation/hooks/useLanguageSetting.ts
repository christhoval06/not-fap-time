import { useTranslation } from 'react-i18next';
import { useLanguagePreference } from '@core/l10n/LanguagePreferenceProvider';
import {
  AppLanguagePreference,
  supportedLanguages,
} from '@core/l10n/languageResources';
import { SYSTEM_LANGUAGE } from '../../domain/entities/LanguagePreference';

export function useLanguageSetting() {
  const { t, i18n } = useTranslation();
  const { preference, systemLanguage, saving, saveFailed, selectLanguage } =
    useLanguagePreference();
  const languageName = (code: string) =>
    i18n.getFixedT(code)('settings.language.nativeName');

  const options: {
    id: AppLanguagePreference;
    title: string;
    subtitle?: string;
  }[] = [
    {
      id: SYSTEM_LANGUAGE,
      title: t('settings.language.systemDefault'),
      subtitle: languageName(systemLanguage),
    },
    ...supportedLanguages.map(id => ({
      id,
      title: languageName(id),
    })),
  ];

  return {
    title: t('settings.language.title'),
    error: saveFailed ? t('settings.language.saveError') : undefined,
    options,
    preference,
    saving,
    selectLanguage,
  };
}
