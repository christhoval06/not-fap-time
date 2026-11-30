import React from 'react';
import { Text, View } from 'react-native';
import { Crown } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { SurfaceCard } from '@core/ui';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '../../domain/entities/LeaderboardEntry';
import { getTierProgress } from '../../domain/entities/Tier';
import { useRankingLabels } from '../hooks/useRankingLabels';
import { RankingAvatar } from './RankingAvatar';

export function LeaderboardPodium({
  entries,
  metric,
}: {
  entries: LeaderboardEntry[];
  metric: LeaderboardMetric;
}) {
  const { theme } = useTheme();
  return (
    <SurfaceCard
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: theme.spacing.xs,
      }}
    >
      {[entries[1], entries[0], entries[2]].map((entry, slot) => (
        <View key={slot} style={{ flex: 1 }}>
          {entry ? <PodiumMember entry={entry} metric={metric} /> : null}
        </View>
      ))}
    </SurfaceCard>
  );
}

function PodiumMember({
  entry,
  metric,
}: {
  entry: LeaderboardEntry;
  metric: LeaderboardMetric;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { metricValue } = useRankingLabels();
  const { tier } = getTierProgress(entry.currentDays);
  const winner = entry.rank === 1;
  const accent = winner ? theme.colors.milestone : theme.colors.streak;
  const rank = t('leaderboard.rankShort', { val: entry.rank });

  return (
    <View style={{ alignItems: 'center', gap: theme.spacing.xs }}>
      {winner ? <Crown color={accent} size={theme.spacing.lg} /> : null}
      <RankingAvatar
        avatar={entry.avatar}
        size={winner ? theme.spacing.xxl + theme.spacing.sm : theme.spacing.xl}
      />
      <Text style={[theme.typography.micro, { color: accent }]}>{rank}</Text>
      <Text
        numberOfLines={1}
        style={[
          theme.typography.bodyStrong,
          { color: theme.colors.textPrimary },
        ]}
      >
        {entry.handle}
      </Text>
      <Text
        style={[
          theme.typography.caption,
          { color: accent, textAlign: 'center', textTransform: 'uppercase' },
        ]}
      >
        {metricValue(entry, metric)}
      </Text>
      <SurfaceCard
        elevated
        style={{
          alignSelf: 'stretch',
          alignItems: 'center',
          paddingHorizontal: theme.spacing.xs,
          paddingVertical: theme.spacing.sm,
          borderColor: winner ? accent : theme.colors.border,
        }}
      >
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textPrimary, textAlign: 'center' },
          ]}
        >
          {t(`leaderboard.tiers.${tier}.name`)}
        </Text>
        <Text
          style={[
            theme.typography.micro,
            { color: theme.colors.textSecondary, textAlign: 'center' },
          ]}
        >
          {t(`leaderboard.tiers.${tier}.subtitle`)}
        </Text>
      </SurfaceCard>
    </View>
  );
}
