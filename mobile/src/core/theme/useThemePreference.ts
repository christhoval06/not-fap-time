import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { THEMES } from './themes';
import { ThemeId } from './tokens';

const STORAGE_KEY = '@notfap/theme_preference';

function isThemeId(value: string | null): value is ThemeId {
  return value !== null && Object.prototype.hasOwnProperty.call(THEMES, value);
}

export function useThemePreference(initialTheme: ThemeId) {
  const [themeId, setSelectedTheme] = useState(initialTheme);
  const [themeReady, setThemeReady] = useState(false);
  const [themeSaving, setThemeSaving] = useState(false);
  const [themeSaveFailed, setThemeSaveFailed] = useState(false);
  const writeInProgress = useRef(false);

  useEffect(() => {
    let active = true;

    async function restoreTheme() {
      const saved = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
      if (active) {
        setSelectedTheme(isThemeId(saved) ? saved : initialTheme);
        setThemeReady(true);
      }
    }

    void restoreTheme();
    return () => {
      active = false;
    };
  }, [initialTheme]);

  const setThemeId = useCallback(
    async (next: ThemeId) => {
      if (!themeReady || writeInProgress.current || next === themeId) {
        return;
      }

      writeInProgress.current = true;
      setThemeSaving(true);
      setThemeSaveFailed(false);

      try {
        await AsyncStorage.setItem(STORAGE_KEY, next);
        setSelectedTheme(next);
      } catch {
        setThemeSaveFailed(true);
      } finally {
        writeInProgress.current = false;
        setThemeSaving(false);
      }
    },
    [themeId, themeReady],
  );

  return { themeId, setThemeId, themeReady, themeSaving, themeSaveFailed };
}
