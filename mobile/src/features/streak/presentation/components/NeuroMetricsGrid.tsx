import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Brain, LucideIcon, Moon, RefreshCw, Zap } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppTheme, useTheme } from '@core/theme';
import { MetricTile, SectionHeader } from '@core/ui';
import {
  buildRecoveryMetrics,
  RecoveryMetric,
  RecoveryMetricId,
} from '@features/streak/domain/entities/RecoveryMetrics';

interface NeuroMetricsGridProps {
  days: number;
}

const MIN_TWO_COLUMN_WIDTH = 320;

const ICONS: Record<RecoveryMetricId, LucideIcon> = {
  energy: Zap,
  clarity: Brain,
  dopamine: RefreshCw,
  sleep: Moon,
};

const accentFor = (id: RecoveryMetricId, theme: AppTheme): string => {
  switch (id) {
    case 'energy':
      return theme.colors.streak;
    case 'dopamine':
      return theme.colors.milestone;
    default:
      return theme.colors.primary;
  }
};

export function NeuroMetricsGrid({
  days,
}: NeuroMetricsGridProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const availableWidth = width - theme.spacing.md * 2;
  const singleColumn =
    availableWidth < MIN_TWO_COLUMN_WIDTH * Math.max(1, fontScale);
  const metrics = buildRecoveryMetrics(days);

  const renderTile = (metric: RecoveryMetric) => {
    const Icon = ICONS[metric.id];
    const color = accentFor(metric.id, theme);
    const label = t(`metrics.${metric.id}.label`);
    const stage = t(`metrics.${metric.id}.stages.${metric.stage}`);
    const value = t('metrics.percent', { percent: metric.percent });
    return (
      <MetricTile
        key={metric.id}
        label={label}
        value={value}
        subtitle={stage}
        accentColor={color}
        progress={metric.progress}
        icon={<Icon color={color} size={15} />}
        accessibilityLabel={t('metrics.a11y', { label, value, stage })}
      />
    );
  };

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title={t('metrics.sectionTitle')}
        description={t('metrics.estimate')}
      />

      {singleColumn ? (
        metrics.map(renderTile)
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            {metrics.slice(0, 2).map(renderTile)}
          </View>
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            {metrics.slice(2).map(renderTile)}
          </View>
        </>
      )}
    </View>
  );
}
