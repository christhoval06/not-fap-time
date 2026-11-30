import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { MetricTile } from '@core/ui';
import { MyStanding } from '../../domain/entities/LeaderboardStanding';

export function StandingMetrics({
  standing,
  worldwide,
}: {
  standing: MyStanding;
  worldwide: boolean;
}) {
  const { theme } = useTheme();
  const { t, i18n } = useTranslation();
  const reliability = new Intl.NumberFormat(i18n.language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(standing.reliability);

  return (
    <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
      {worldwide ? (
        <MetricTile
          compact
          label={t('leaderboard.standing')}
          value={
            standing.topPercent === null
              ? t('leaderboard.notAvailable')
              : t('leaderboard.topPercent', { value: standing.topPercent })
          }
        />
      ) : null}
      <MetricTile
        compact
        label={t('leaderboard.reliability')}
        value={t('leaderboard.reliabilityValue', { value: reliability })}
      />
    </View>
  );
}
