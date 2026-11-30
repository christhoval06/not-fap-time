import { AppTheme, radii, spacing, typography, ThemeId } from './tokens';

export const kineticDarkTheme: AppTheme = {
  id: 'kineticDark',
  isDark: true,
  colors: {
    background: '#0B0E14',
    surface: '#141923',
    surfaceElevated: '#1E2534',
    primary: '#6366F1',
    onPrimary: '#FFFFFF',
    streak: '#00E5A3',
    milestone: '#F59E0B',
    reset: '#FB7185',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    border: '#232B3B',
  },
  spacing,
  radii,
  typography,
};

export const kineticLightTheme: AppTheme = {
  id: 'kineticLight',
  isDark: false,
  colors: {
    background: '#F6F8FC',
    surface: '#FFFFFF',
    surfaceElevated: '#EEF2F9',
    primary: '#4F46E5',
    onPrimary: '#FFFFFF',
    streak: '#059669',
    milestone: '#D97706',
    reset: '#E11D48',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    border: '#E2E8F0',
  },
  spacing,
  radii,
  typography,
};

export const stealthTheme: AppTheme = {
  id: 'stealth',
  isDark: true,
  colors: {
    background: '#09090B',
    surface: '#121215',
    surfaceElevated: '#1C1C21',
    primary: '#E4E4E7',
    onPrimary: '#09090B',
    streak: '#D4D4D8',
    milestone: '#A1A1AA',
    reset: '#71717A',
    textPrimary: '#FAFAFA',
    textSecondary: '#A1A1AA',
    textMuted: '#52525B',
    border: '#27272A',
  },
  spacing,
  radii,
  typography,
};

export const THEMES: Record<ThemeId, AppTheme> = {
  kineticDark: kineticDarkTheme,
  kineticLight: kineticLightTheme,
  stealth: stealthTheme,
};
