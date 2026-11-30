import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { PresetAvatarView, StatusBadge, SurfaceCard } from '@core/ui';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '@features/leaderboard/domain/entities/LeaderboardEntry';

import { LeaderboardRank } from './LeaderboardRank';

interface LeaderboardRowProps {
  entry: LeaderboardEntry;
  metric: LeaderboardMetric;
}

export function LeaderboardRow({
  entry,
  metric,
}: LeaderboardRowProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  return (
    <SurfaceCard
      elevated={entry.isCurrentUser}
      style={[
        styles.row,
        { paddingVertical: theme.spacing.sm, gap: theme.spacing.md },
        entry.isCurrentUser ? { borderColor: theme.colors.primary } : undefined,
      ]}
    >
      <LeaderboardRank rank={entry.rank} />

      <PresetAvatarView avatar={entry.avatar} size={theme.spacing.xl} />

      <View style={[styles.info, { gap: theme.spacing.xs }]}>
        <View style={[styles.nameRow, { gap: theme.spacing.sm }]}>
          <Text
            numberOfLines={1}
            style={[
              theme.typography.bodyStrong,
              styles.handle,
              { color: theme.colors.textPrimary },
            ]}
          >
            {entry.handle}
          </Text>
          {entry.isCurrentUser ? (
            <StatusBadge label={t('leaderboard.youBadge')} tone="primary" />
          ) : null}
        </View>
        {metric === 'streak' ? (
          <Text
            style={[
              theme.typography.micro,
              styles.tabular,
              { color: theme.colors.textMuted },
            ]}
          >
            {t('leaderboard.bestShort', { count: entry.bestDays })}
          </Text>
        ) : null}
      </View>

      <Text
        style={[
          theme.typography.h2,
          styles.tabular,
          {
            color:
              metric === 'points'
                ? theme.colors.milestone
                : theme.colors.streak,
          },
        ]}
      >
        {metric === 'points'
          ? t('leaderboard.pointsShort', { count: entry.points })
          : t('leaderboard.daysShort', { count: entry.currentDays })}
      </Text>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: { flex: 1 },
  handle: { flexShrink: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
});
