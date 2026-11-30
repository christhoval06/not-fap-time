import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { MetricTile, StatusBadge, SurfaceCard } from '@core/ui';
import { Avatar } from '@features/profile/domain/entities/Avatar';
import { ProfileAvatarButton } from './ProfileAvatarButton';

interface ProfileIdentityCardProps {
  handle: string | null;
  isLinked: boolean;
  currentDays: number;
  bestDays: number;
  earnedCount: number;
  totalCount: number;
  avatar: Avatar;
  onEditAvatar: () => void;
}

export function ProfileIdentityCard({
  handle,
  isLinked,
  currentDays,
  bestDays,
  earnedCount,
  totalCount,
  avatar,
  onEditAvatar,
}: ProfileIdentityCardProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const currentLabel = t('profile.stats.current');
  const longestLabel = t('profile.stats.longest');

  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <View style={[styles.row, { gap: theme.spacing.md }]}>
        <ProfileAvatarButton avatar={avatar} onPress={onEditAvatar} />
        <View style={[styles.flex, { gap: theme.spacing.xs }]}>
          <Text
            accessibilityRole="header"
            style={[theme.typography.h2, { color: theme.colors.textPrimary }]}
          >
            {handle ?? t('profile.identity.title')}
          </Text>
          <StatusBadge
            label={t(
              isLinked
                ? 'profile.account.linkedBadge'
                : 'profile.identity.badge',
            )}
            tone={isLinked ? 'streak' : 'neutral'}
          />
        </View>
      </View>

      <View style={[styles.stats, { gap: theme.spacing.sm }]}>
        <MetricTile
          compact
          label={currentLabel}
          value={t('profile.stats.days', { count: currentDays })}
          accessibilityLabel={t('profile.stats.daysA11y', {
            label: currentLabel,
            count: currentDays,
          })}
        />
        <MetricTile
          compact
          label={longestLabel}
          value={t('profile.stats.days', { count: bestDays })}
          accessibilityLabel={t('profile.stats.daysA11y', {
            label: longestLabel,
            count: bestDays,
          })}
        />
        <MetricTile
          compact
          label={t('profile.stats.badges')}
          value={t('profile.stats.badgesValue', {
            earned: earnedCount,
            total: totalCount,
          })}
          accessibilityLabel={t('profile.stats.badgesA11y', {
            earned: earnedCount,
            total: totalCount,
          })}
        />
      </View>

      <Text
        style={[
          theme.typography.caption,
          { color: theme.colors.textSecondary },
        ]}
      >
        {t('profile.identity.note')}
      </Text>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  // Wraps tiles onto a new line when large Dynamic Type makes them too wide.
  stats: { flexDirection: 'row', flexWrap: 'wrap' },
});
