import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, StatusBadge, SurfaceCard } from '@core/ui';
import type { LinkProvider } from '@features/auth/domain/entities/AccountLink';

interface UsernameCardProps {
  handle: string | null;
  linkedProviders: LinkProvider[];
  /** Explains how many changes are left or when the next one is possible. */
  limitNote: string | null;
  canChange: boolean;
  onEdit: () => void;
}

export function UsernameCard({
  handle,
  linkedProviders,
  limitNote,
  canChange,
  onEdit,
}: UsernameCardProps): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  return (
    <SurfaceCard style={{ gap: spacing.md }}>
      <View style={{ gap: spacing.xs }}>
        <Text
          accessibilityRole="header"
          style={[typography.caption, { color: colors.textSecondary }]}
        >
          {t('profile.username.publicName')}
        </Text>
        <Text style={[typography.h2, { color: colors.textPrimary }]}>
          {handle ?? t('profile.username.anonymousName')}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {linkedProviders.map(provider => (
          <StatusBadge
            key={provider}
            label={t(`profile.account.linkedWith.${provider}`)}
            tone="streak"
          />
        ))}
      </View>
      <AppButton
        label={t(
          handle === null
            ? 'profile.username.choose'
            : 'profile.username.change',
        )}
        onPress={onEdit}
        disabled={!canChange}
      />
      {limitNote && (
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {limitNote}
        </Text>
      )}
    </SurfaceCard>
  );
}
