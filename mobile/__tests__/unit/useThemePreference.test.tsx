import React, { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { useThemePreference } from '@core/theme/useThemePreference';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

let renderer: ReactTestRenderer;
let preference: ReturnType<typeof useThemePreference>;

function ThemeProbe() {
  const current = useThemePreference('kineticDark');
  useEffect(() => {
    preference = current;
  }, [current]);
  return null;
}

async function mount() {
  await act(async () => {
    renderer = create(<ThemeProbe />);
  });
}

afterEach(async () => {
  await act(async () => renderer?.unmount());
  jest.resetAllMocks();
});

it('restores a saved theme on startup', async () => {
  jest.mocked(AsyncStorage.getItem).mockResolvedValue('stealth');
  await mount();

  expect(preference.themeId).toBe('stealth');
});

it('uses the default theme for an unsupported stored value', async () => {
  jest.mocked(AsyncStorage.getItem).mockResolvedValue('constructor');
  await mount();

  expect(preference.themeId).toBe('kineticDark');
});

it('saves the selected theme on this device before applying it', async () => {
  jest.mocked(AsyncStorage.getItem).mockResolvedValue(null);
  jest.mocked(AsyncStorage.setItem).mockResolvedValue(undefined);
  await mount();

  await act(async () => preference.setThemeId('kineticLight'));

  expect(AsyncStorage.setItem).toHaveBeenCalledWith(
    '@notfap/theme_preference',
    'kineticLight',
  );
  expect(preference.themeId).toBe('kineticLight');
});

it('keeps the current theme on write failure and allows retrying', async () => {
  jest.mocked(AsyncStorage.getItem).mockResolvedValue(null);
  jest
    .mocked(AsyncStorage.setItem)
    .mockRejectedValueOnce(new Error('Storage unavailable'))
    .mockResolvedValueOnce(undefined);
  await mount();

  await act(async () => preference.setThemeId('kineticLight'));
  expect(preference.themeSaveFailed).toBe(true);
  expect(preference.themeId).toBe('kineticDark');

  await act(async () => preference.setThemeId('kineticLight'));
  expect(preference.themeSaveFailed).toBe(false);
  expect(preference.themeId).toBe('kineticLight');
});
