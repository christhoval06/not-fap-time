import React, { useState } from 'react';
import { I18nManager, Pressable, Text, View } from 'react-native';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { StatusBadge, SurfaceCard } from '@core/ui';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '../../domain/entities/LeaderboardEntry';
import { getRowBadge } from '../../domain/entities/LeaderboardStanding';
import { getTierProgress } from '../../domain/entities/Tier';
import { useRankingLabels } from '../hooks/useRankingLabels';
import { RankingAvatar } from './RankingAvatar';

interface Props {
  entry: LeaderboardEntry;
  metric: LeaderboardMetric;
  today: number;
}

export function LeaderboardRow({ entry, metric, today }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { metricValue, rowLabel } = useRankingLabels();
  const [expanded, setExpanded] = useState(false);
  const Chevron = expanded
    ? ChevronDown
    : I18nManager.isRTL
    ? ChevronLeft
    : ChevronRight;
  const badge = getRowBadge(entry.currentDays, entry.lastCheckInDay, today);
  const rank = t('leaderboard.rankShort', { val: entry.rank });
  const value = metricValue(entry, metric);
  const focus = entry.focusTag
    ? t(`leaderboard.focus.tags.${entry.focusTag}`)
    : undefined;
  return (
    <SurfaceCard
      elevated={entry.isCurrentUser}
      style={{ padding: theme.spacing.sm }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={rowLabel(entry, value, badge, focus)}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(!expanded)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          minHeight: theme.spacing.xxl,
        }}
      >
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary },
          ]}
        >
          {rank}
        </Text>
        <RankingAvatar avatar={entry.avatar} size={theme.spacing.xl} />
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <Text
            numberOfLines={1}
            style={[
              theme.typography.bodyStrong,
              { color: theme.colors.textPrimary },
            ]}
          >
            {entry.handle}
          </Text>
          {badge ? (
            <StatusBadge
              tone={badge === 'hotStreak' ? 'streak' : 'milestone'}
              label={t(`leaderboard.badges.${badge}`)}
            />
          ) : null}
          {focus ? (
            <Text
              style={[
                theme.typography.micro,
                { color: theme.colors.textSecondary },
              ]}
            >
              {focus}
            </Text>
          ) : null}
        </View>
        <Text
          style={[theme.typography.bodyStrong, { color: theme.colors.streak }]}
        >
          {value}
        </Text>
        <Chevron color={theme.colors.textSecondary} size={theme.spacing.md} />
      </Pressable>
      {expanded ? (
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary, paddingTop: theme.spacing.sm },
          ]}
        >
          {t('leaderboard.rowDetails', {
            tier: t(
              `leaderboard.tiers.${
                getTierProgress(entry.currentDays).tier
              }.name`,
            ),
            count: entry.bestDays,
          })}
        </Text>
      ) : null}
    </SurfaceCard>
  );
}
