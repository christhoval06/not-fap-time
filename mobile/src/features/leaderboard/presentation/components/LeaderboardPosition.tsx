import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { StatusBadge, SurfaceCard } from '@core/ui';
import { LeaderboardMetric } from '../../domain/entities/LeaderboardEntry';
import { MyStanding } from '../../domain/entities/LeaderboardStanding';
import { useRankingLabels } from '../hooks/useRankingLabels';
import { RankingAvatar } from './RankingAvatar';
import { StandingMetrics } from './StandingMetrics';
import { TierProgress } from './TierProgress';

interface Props {
  standing: MyStanding;
  metric: LeaderboardMetric;
  monthKey: string;
}

export function LeaderboardPosition({ standing, metric, monthKey }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { metricValue } = useRankingLabels();
  const { entry, tier, rank, checkedInToday } = standing;
  return (
    <SurfaceCard
      style={{ gap: theme.spacing.md, borderColor: theme.colors.primary }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
        }}
      >
        <View style={{ alignItems: 'center', gap: theme.spacing.xs }}>
          <RankingAvatar avatar={entry.avatar} size={theme.spacing.xxl} />
          {rank === null ? null : (
            <StatusBadge
              tone="milestone"
              label={t('leaderboard.rankShort', { val: rank })}
            />
          )}
        </View>
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: theme.spacing.xs,
            }}
          >
            <Text
              numberOfLines={1}
              style={[
                theme.typography.h3,
                { color: theme.colors.textPrimary, flexShrink: 1 },
              ]}
            >
              {entry.handle}
            </Text>
            <StatusBadge tone="primary" label={t('leaderboard.youBadge')} />
          </View>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary },
            ]}
          >
            {t(`leaderboard.tiers.${tier.tier}.name`)}
          </Text>
          {checkedInToday ? (
            <StatusBadge tone="streak" label={t('leaderboard.todayGain')} />
          ) : null}
        </View>
      </View>
      <View>
        <Text
          style={[
            theme.typography.display,
            { color: theme.colors.streak, textTransform: 'uppercase' },
          ]}
        >
          {metricValue(entry, metric, monthKey)}
        </Text>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary },
          ]}
        >
          {t(`leaderboard.taglines.${metric}`)}
        </Text>
      </View>
      <StandingMetrics standing={standing} worldwide={metric === 'streak'} />
      <TierProgress progress={tier} />
    </SurfaceCard>
  );
}
