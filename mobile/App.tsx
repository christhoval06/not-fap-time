import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { container } from '@core/di/container';
import { LanguagePreferenceProvider } from '@core/l10n/LanguagePreferenceProvider';
import { RootTabs } from '@core/navigation/RootTabs';
import { appSwitcherPrivacy } from '@core/security/AppSwitcherPrivacy';
import { ThemeProvider, useTheme } from '@core/theme';
import { PrivacyShieldOverlay } from '@core/ui';
import { AuthGate } from '@features/auth/presentation/components/AuthGate';
import { PinLockScreen } from '@features/auth/presentation/screens/PinLockScreen';
import { SecurityIntroScreen } from '@features/auth/presentation/screens/SecurityIntroScreen';
import { OnboardingScreen } from '@features/onboarding/presentation/screens/OnboardingScreen';
import { HandleBootstrap } from '@features/profile/presentation/components/HandleBootstrap';
import { HeaderAvatarBridge } from '@features/profile/presentation/components/HeaderAvatarBridge';
import { AvatarProvider } from '@features/profile/presentation/hooks/AvatarProvider';
import { CheckInReminderSync } from '@features/reminders/presentation/components/CheckInReminderSync';
import {
  PreferencesProvider,
  usePreferences,
} from '@features/settings/presentation/hooks/usePreferences';

const ONBOARDING_KEY = '@notfap/onboarding_done';
const PIN_ENABLED_KEY = '@notfap/pin_enabled';
/** Set once the user has seen the one-time default-PIN screen. */
const SECURITY_INTRO_KEY = '@notfap/security_intro_done';

/** First launch shows onboarding; sign-in and the app come after it. */
function OnboardingGate({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element | null {
  const { themeReady } = useTheme();
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(ONBOARDING_KEY).then(value => {
      if (active) {
        setOnboardingDone(value === 'true');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (onboardingDone === null || !themeReady) {
    return null;
  }
  if (!onboardingDone) {
    return (
      <OnboardingScreen
        onComplete={() => {
          setOnboardingDone(true);
          void AsyncStorage.setItem(ONBOARDING_KEY, 'true');
        }}
      />
    );
  }
  return <>{children}</>;
}

function AppGate(): React.JSX.Element | null {
  const { themeReady } = useTheme();
  const [ready, setReady] = useState(false);
  const [securityIntroDone, setSecurityIntroDone] = useState(false);
  // Live values, so changes made in Settings apply without a restart.
  const { preferences, loaded, setPreference } = usePreferences();
  const pinEnabled = preferences.appLockEnabled;
  const biometricEnabled = preferences.biometricEnabled;
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      const [introVal, pinVal] = await Promise.all([
        AsyncStorage.getItem(SECURITY_INTRO_KEY),
        AsyncStorage.getItem(PIN_ENABLED_KEY),
      ]);
      if (!active) {
        return;
      }
      setSecurityIntroDone(introVal === 'true');
      // Decide the initial lock state from storage so there is no flash of the lock screen.
      setUnlocked(pinVal === 'false');
      setReady(true);
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'background' && pinEnabled) {
        setUnlocked(false);
      }
    });
    return () => sub.remove();
  }, [pinEnabled]);

  if (!ready || !loaded || !themeReady) {
    return null;
  }

  if (!securityIntroDone) {
    return (
      <SecurityIntroScreen
        initialBiometricEnabled={biometricEnabled}
        onComplete={nextBiometric => {
          if (nextBiometric !== biometricEnabled) {
            setPreference('biometricEnabled', nextBiometric);
          }
          setSecurityIntroDone(true);
          // The user just saw their PIN; don't ask for it right away.
          setUnlocked(true);
          void AsyncStorage.setItem(SECURITY_INTRO_KEY, 'true');
        }}
      />
    );
  }

  if (pinEnabled && !unlocked) {
    return (
      <PinLockScreen
        biometricEnabled={biometricEnabled}
        onUnlock={() => setUnlocked(true)}
      />
    );
  }

  return (
    <NavigationContainer>
      <RootTabs />
      <CheckInReminderSync />
      <HandleBootstrap />
    </NavigationContainer>
  );
}

function AppSwitcherShield(): React.JSX.Element | null {
  const { preferences } = usePreferences();
  const { t } = useTranslation();
  const { theme } = useTheme();
  const enabled = preferences.hideInAppSwitcher;
  const { colors } = theme;

  useEffect(() => {
    appSwitcherPrivacy.setEnabled(enabled);
  }, [enabled]);

  useEffect(() => {
    appSwitcherPrivacy.setAppearance(
      t('app.name'),
      t('privacyShield.protected'),
      t('privacyShield.hint'),
      colors.background,
      colors.streak,
      colors.textPrimary,
      colors.textSecondary,
    );
  }, [colors, t]);

  return <PrivacyShieldOverlay enabled={enabled} />;
}

export default function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <ThemeProvider initialTheme="kineticDark">
        <PreferencesProvider>
          <LanguagePreferenceProvider
            getLanguagePreference={container.settings.getLanguagePreference}
            setLanguagePreference={container.settings.setLanguagePreference}
          >
            {/* Onboarding -> sign-in -> default PIN intro -> app. Account data
                loads only after sign-in, for a real member. */}
            <OnboardingGate>
              <AuthGate>
                <AvatarProvider>
                  <HeaderAvatarBridge>
                    <AppGate />
                  </HeaderAvatarBridge>
                </AvatarProvider>
              </AuthGate>
            </OnboardingGate>
            <AppSwitcherShield />
          </LanguagePreferenceProvider>
        </PreferencesProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
