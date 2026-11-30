import React, { createContext, useContext, useMemo } from 'react';
import { StatusBar } from 'react-native';
import { AppTheme, ThemeId } from './tokens';
import { THEMES } from './themes';
import { useThemePreference } from './useThemePreference';

interface ThemeContextValue {
  theme: AppTheme;
  themeId: ThemeId;
  setThemeId: (id: ThemeId) => Promise<void>;
  themeReady: boolean;
  themeSaving: boolean;
  themeSaveFailed: boolean;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

interface ThemeProviderProps {
  initialTheme?: ThemeId;
  children: React.ReactNode;
}

export function ThemeProvider({
  initialTheme = 'kineticDark',
  children,
}: ThemeProviderProps): React.JSX.Element {
  const { themeId, setThemeId, themeReady, themeSaving, themeSaveFailed } =
    useThemePreference(initialTheme);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: THEMES[themeId],
      themeId,
      setThemeId,
      themeReady,
      themeSaving,
      themeSaveFailed,
    }),
    [themeId, setThemeId, themeReady, themeSaving, themeSaveFailed],
  );

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar
        barStyle={value.theme.isDark ? 'light-content' : 'dark-content'}
      />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside a ThemeProvider');
  }
  return ctx;
}
