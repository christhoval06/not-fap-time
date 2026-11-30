import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { PillTabs } from '@core/ui';
import {
  LeaderboardMetric,
  LeaderboardScope,
} from '../../domain/entities/LeaderboardEntry';

const SCOPES = ['global', 'squads', 'friends'] as const;
const METRICS = ['streak', 'allTime', 'monthly', 'points'] as const;

interface Props {
  scope: LeaderboardScope;
  metric: LeaderboardMetric;
  friendCount: number | null;
  onScopeChange: (scope: LeaderboardScope) => void;
  onMetricChange: (metric: LeaderboardMetric) => void;
}

export function LeaderboardFilters({
  scope,
  metric,
  friendCount,
  onScopeChange,
  onMetricChange,
}: Props) {
  const { theme } = useTheme();
  const { t, i18n } = useTranslation();
  const number = new Intl.NumberFormat(i18n.language);
  return (
    <View style={{ gap: theme.spacing.sm, paddingVertical: theme.spacing.sm }}>
      <PillTabs
        value={scope}
        onChange={onScopeChange}
        options={SCOPES.map(value => {
          const showCount = value === 'friends' && friendCount !== null;
          return {
            value,
            label: t(`leaderboard.scopes.${value}`),
            badge: showCount ? number.format(friendCount) : undefined,
            accessibilityLabel: showCount
              ? t('leaderboard.friendsCount', { count: friendCount })
              : undefined,
          };
        })}
      />
      {scope !== 'squads' ? (
        <PillTabs
          value={metric}
          onChange={onMetricChange}
          layout="scroll"
          options={METRICS.map(value => ({
            value,
            label: t(`leaderboard.metrics.${value}`),
          }))}
        />
      ) : null}
    </View>
  );
}
