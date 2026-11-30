import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton } from '@core/ui';
import type { LinkProvider } from '@features/auth/domain/entities/AccountLink';

interface SignInProviderButtonsProps {
  providers: LinkProvider[];
  signingIn: LinkProvider | null;
  error: string | null;
  onSignIn: (provider: LinkProvider) => void;
}

export function SignInProviderButtons({
  providers,
  signingIn,
  error,
  onSignIn,
}: SignInProviderButtonsProps): React.JSX.Element {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;
  const { t } = useTranslation();
  const disabled = signingIn !== null;

  const button = (provider: LinkProvider) => {
    const busy = signingIn === provider;
    const inverse = provider === 'apple';
    return (
      <AppButton
        key={provider}
        variant={inverse ? 'inverse' : 'secondary'}
        label={t(busy ? `auth.signIn.busy.${provider}` : `auth.signIn.continue.${provider}`)}
        onPress={() => onSignIn(provider)}
        disabled={disabled}
        busy={busy}
        leading={
          busy ? (
            <ActivityIndicator color={inverse ? colors.background : colors.streak} />
          ) : undefined
        }
      />
    );
  };

  return (
    <View style={{ gap: spacing.sm }}>
      {providers.map(button)}
      {providers.length === 0 && (
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {t('auth.signIn.errors.unavailable')}
        </Text>
      )}
      {error && (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[typography.caption, { color: colors.reset, textAlign: 'center' }]}
        >
          {t(error)}
        </Text>
      )}
    </View>
  );
}
