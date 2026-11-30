import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { MetricTile, SurfaceCard } from '@core/ui';
import { DAILY_HABIT_POINTS_CAP } from '../../domain/entities/Challenge';

export function PointsSummaryCard({
  points,
  habitPoints,
}: {
  points: number | null;
  habitPoints: number | null;
}): React.JSX.Element | null {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const habitPointsLabel =
    habitPoints === null
      ? undefined
      : t('challenges.habitPointsToday', {
          earned: habitPoints,
          cap: DAILY_HABIT_POINTS_CAP,
        });

  if (points === null) {
    return habitPointsLabel ? (
      <SurfaceCard>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textPrimary },
          ]}
        >
          {habitPointsLabel}
        </Text>
      </SurfaceCard>
    ) : null;
  }

  return (
    <MetricTile
      label={t('challenges.totalPoints')}
      value={t('challenges.pointsTotal', { val: points })}
      subtitle={habitPointsLabel}
      accentColor={theme.colors.milestone}
    />
  );
}
