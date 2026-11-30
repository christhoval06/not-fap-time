import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, MIN_TOUCH_TARGET, SurfaceCard } from '@core/ui';
import type { LinkProvider } from '@features/auth/domain/entities/AccountLink';

interface AccountLinkCardProps {
  availableProviders: LinkProvider[];
  linkingProvider: LinkProvider | null;
  error: string | null;
  onLink: (provider: LinkProvider) => void;
}

export function AccountLinkCard({
  availableProviders,
  linkingProvider,
  error,
  onLink,
}: AccountLinkCardProps): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, typography, radii } = theme;
  const disabled = linkingProvider !== null;
  const appleBusy = linkingProvider === 'apple';
  const googleBusy = linkingProvider === 'google';
  const appleLabel = t(
    appleBusy
      ? 'profile.account.linking.apple'
      : 'profile.account.continue.apple',
  );

  return (
    <SurfaceCard style={{ gap: spacing.md }}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
      >
        <ShieldCheck color={colors.streak} size={spacing.lg} />
        <Text
          accessibilityRole="header"
          style={[typography.h2, { color: colors.textPrimary, flex: 1 }]}
        >
          {t('profile.account.title')}
        </Text>
      </View>
      <Text style={[typography.body, { color: colors.textSecondary }]}>
        {t('profile.account.body')}
      </Text>
      <View style={{ gap: spacing.sm }}>
        {availableProviders.includes('apple') && (
          <Pressable
            onPress={() => onLink('apple')}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={appleLabel}
            accessibilityState={{ disabled, busy: appleBusy }}
            style={({ pressed }) => ({
              minHeight: MIN_TOUCH_TARGET,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.textPrimary,
              borderRadius: radii.md,
              padding: spacing.md,
              gap: spacing.sm,
              opacity: disabled || pressed ? 0.75 : 1,
            })}
          >
            {appleBusy && <ActivityIndicator color={colors.background} />}
            <Text
              style={[
                typography.bodyStrong,
                {
                  color: colors.background,
                  flexShrink: 1,
                  textAlign: 'center',
                },
              ]}
            >
              {appleLabel}
            </Text>
          </Pressable>
        )}
        {availableProviders.includes('google') && (
          <AppButton
            label={t(
              googleBusy
                ? 'profile.account.linking.google'
                : 'profile.account.continue.google',
            )}
            variant="secondary"
            onPress={() => onLink('google')}
            disabled={disabled}
            leading={
              googleBusy ? (
                <ActivityIndicator color={colors.streak} />
              ) : undefined
            }
          />
        )}
      </View>
      {error && (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[typography.caption, { color: colors.reset }]}
        >
          {t(error)}
        </Text>
      )}
    </SurfaceCard>
  );
}
