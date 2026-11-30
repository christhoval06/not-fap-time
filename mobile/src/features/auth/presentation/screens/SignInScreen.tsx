import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { PrivacyPromiseCard } from '../components/PrivacyPromiseCard';
import { SignInHero } from '../components/SignInHero';
import { SignInProviderButtons } from '../components/SignInProviderButtons';
import { useSignIn } from '../hooks/useSignIn';

interface SignInScreenProps {
  onSignedIn: () => void;
}

/** Shown after onboarding: every member signs in with Apple or Google before the PIN intro. */
export function SignInScreen({ onSignedIn }: SignInScreenProps): React.JSX.Element {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;
  const { t } = useTranslation();
  const { providers, signingIn, error, signIn } = useSignIn(onSignedIn);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
        <SignInHero />
        <PrivacyPromiseCard />
        <SignInProviderButtons
          providers={providers}
          signingIn={signingIn}
          error={error}
          onSignIn={signIn}
        />
        <Text style={[typography.caption, styles.center, { color: colors.textMuted }]}>
          {t('auth.signIn.footer')}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { textAlign: 'center' },
});
