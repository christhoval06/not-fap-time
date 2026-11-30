import { useCallback } from 'react';
import { Linking } from 'react-native';
import { ThemeId, useTheme } from '@core/theme';
import { hapticsService } from '@core/haptics/HapticsService';
import { soundService } from '@core/sound/SoundService';
import { PreferenceKey } from '@features/settings/domain/entities/AppPreferences';
import { usePreferences } from './usePreferences';

export const THEME_OPTIONS: readonly ThemeId[] = [
  'kineticDark',
  'kineticLight',
  'stealth',
];

export function useSettings(crisisPhone: string) {
  const { themeId, setThemeId, themeSaving, themeSaveFailed } = useTheme();
  const { preferences, error, setPreference } = usePreferences();

  const toggle = useCallback(
    (key: PreferenceKey) => (next: boolean) => {
      if (key === 'hapticsEnabled') {
        hapticsService.setEnabled(next);
      }
      hapticsService.selection();
      if (key === 'soundEnabled') {
        soundService.setEnabled(next);
        // A preview, so the user hears what they just turned on.
        soundService.play('checkIn');
      }
      setPreference(key, next);
    },
    [setPreference],
  );

  const selectTheme = useCallback(
    (id: ThemeId) => {
      hapticsService.selection();
      void setThemeId(id);
    },
    [setThemeId],
  );

  const callCrisisLine = useCallback(() => {
    void Linking.openURL(`tel:${crisisPhone}`);
  }, [crisisPhone]);

  return {
    themeId,
    selectTheme,
    themeSaving,
    preferences,
    saveFailed: Boolean(error) || themeSaveFailed,
    toggle,
    callCrisisLine,
  };
}
