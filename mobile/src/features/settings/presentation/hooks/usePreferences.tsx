import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { container } from '@core/di/container';
import { hapticsService } from '@core/haptics/HapticsService';
import { soundService } from '@core/sound/SoundService';
import {
  AppPreferences,
  applyPreferenceChange,
  DEFAULT_PREFERENCES,
  PreferenceKey,
} from '@features/settings/domain/entities/AppPreferences';

interface PreferencesContextValue {
  preferences: AppPreferences;
  loaded: boolean;
  error: string | null;
  setPreference: (key: PreferenceKey, value: boolean) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(
  undefined,
);

/** App-wide privacy preferences, so toggles apply immediately everywhere. */
export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const [preferences, setPreferences] =
    useState<AppPreferences>(DEFAULT_PREFERENCES);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(preferences);

  useEffect(() => {
    latest.current = preferences;
  }, [preferences]);

  useEffect(() => {
    hapticsService.setEnabled(preferences.hapticsEnabled);
  }, [preferences.hapticsEnabled]);

  useEffect(() => {
    soundService.setEnabled(preferences.soundEnabled);
  }, [preferences.soundEnabled]);

  useEffect(() => {
    let active = true;
    void container.settings.getPreferences.execute().then(result => {
      if (!active) {
        return;
      }
      if (result.ok) {
        setPreferences(result.data);
      } else {
        setError(result.error.message);
      }
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const setPreference = useCallback((key: PreferenceKey, value: boolean) => {
    const previous = latest.current;
    // Optimistic update so the switch responds instantly; roll back on failure.
    setPreferences(applyPreferenceChange(previous, key, value));
    void container.settings.updatePreference
      .execute(previous, key, value)
      .then(result => {
        if (result.ok) {
          setPreferences(result.data);
          setError(null);
        } else {
          setPreferences(previous);
          setError(result.error.message);
        }
      });
  }, []);

  const value = useMemo(
    () => ({ preferences, loaded, error, setPreference }),
    [preferences, loaded, error, setPreference],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used inside a PreferencesProvider');
  }
  return ctx;
}
