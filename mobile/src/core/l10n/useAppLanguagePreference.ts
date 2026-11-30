import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { SYSTEM_LANGUAGE } from '@features/settings/domain/entities/LanguagePreference';
import { GetLanguagePreferenceUseCase } from '@features/settings/domain/usecases/GetLanguagePreferenceUseCase';
import { SetLanguagePreferenceUseCase } from '@features/settings/domain/usecases/SetLanguagePreferenceUseCase';
import { applyLanguagePreference, getSystemLanguage } from './i18n';
import {
  AppLanguagePreference,
  FALLBACK_LANGUAGE,
  SupportedLanguage,
} from './languageResources';

export interface LanguagePreferenceUseCases {
  getLanguagePreference: GetLanguagePreferenceUseCase<SupportedLanguage>;
  setLanguagePreference: SetLanguagePreferenceUseCase<SupportedLanguage>;
}

export function useAppLanguagePreference({
  getLanguagePreference,
  setLanguagePreference,
}: LanguagePreferenceUseCases) {
  const [preference, setPreference] = useState<AppLanguagePreference | null>(
    null,
  );
  const [systemLanguage, setSystemLanguage] =
    useState<SupportedLanguage>(FALLBACK_LANGUAGE);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const currentPreference = useRef<AppLanguagePreference | null>(null);
  const writeInProgress = useRef(false);

  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      const saved = await getLanguagePreference.execute();
      if (mounted) {
        const initial = saved.ok ? saved.data : SYSTEM_LANGUAGE;
        const deviceLanguage = getSystemLanguage();
        await applyLanguagePreference(
          initial === SYSTEM_LANGUAGE ? deviceLanguage : initial,
        );
        if (mounted) {
          currentPreference.current = initial;
          setSystemLanguage(deviceLanguage);
          setPreference(initial);
        }
      }
    };

    void hydrate();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        const deviceLanguage = getSystemLanguage();
        setSystemLanguage(deviceLanguage);
        if (currentPreference.current === SYSTEM_LANGUAGE) {
          void applyLanguagePreference(deviceLanguage);
        }
      }
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [getLanguagePreference]);

  const selectLanguage = useCallback(
    async (next: AppLanguagePreference) => {
      if (writeInProgress.current || next === currentPreference.current) {
        return;
      }

      writeInProgress.current = true;
      setSaving(true);
      setSaveFailed(false);

      try {
        const result = await setLanguagePreference.execute(next);
        if (result.ok) {
          currentPreference.current = next;
          const language = await applyLanguagePreference(next);
          if (next === SYSTEM_LANGUAGE) {
            setSystemLanguage(language);
          }
          setPreference(next);
        } else {
          setSaveFailed(true);
        }
      } finally {
        writeInProgress.current = false;
        setSaving(false);
      }
    },
    [setLanguagePreference],
  );

  return preference === null
    ? null
    : { preference, systemLanguage, saving, saveFailed, selectLanguage };
}
