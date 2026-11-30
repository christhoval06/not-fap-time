import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { MetricTile } from '@core/ui';
import { SQUAD_STATS_MINIMUM, SquadMetrics } from '../../domain/entities/Squad';

interface Props extends SquadMetrics {
  memberCount: number;
  showPending?: boolean;
  unavailable?: boolean;
}

export function SquadMetricsRow({
  memberCount,
  avgStreak,
  cleanTodayPct,
  showPending = false,
  unavailable = false,
}: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  if (
    memberCount < SQUAD_STATS_MINIMUM ||
    (avgStreak === undefined && cleanTodayPct === undefined)
  ) {
    if (!showPending) return null;
    return (
      <Text
        style={[
          theme.typography.caption,
          { color: theme.colors.textSecondary },
        ]}
      >
        {memberCount < SQUAD_STATS_MINIMUM
          ? t('squads.stats.minimum', { count: SQUAD_STATS_MINIMUM })
          : t(
              unavailable ? 'squads.stats.unavailable' : 'squads.stats.pending',
            )}
      </Text>
    );
  }
  return (
    <View
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}
    >
      {avgStreak !== undefined ? (
        <MetricTile
          compact
          label={t('squads.stats.average')}
          value={t('squads.stats.days', { count: avgStreak })}
        />
      ) : null}
      {cleanTodayPct !== undefined ? (
        <MetricTile
          compact
          label={t('squads.stats.pulse')}
          value={t('squads.stats.clean', { percent: cleanTodayPct })}
        />
      ) : null}
    </View>
  );
}
