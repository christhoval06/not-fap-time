import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, ShieldCheck, TrendingUp } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { StatusBadge, SurfaceCard, type BadgeTone } from '@core/ui';
import type {
  ConsistencyLevel,
  TriggerInsights,
} from '../../domain/entities/TriggerInsights';

const consistencyTones: Record<ConsistencyLevel, BadgeTone> = {
  strong: 'streak',
  building: 'milestone',
  low: 'reset',
};

interface TriggerInsightsCardProps {
  insights: TriggerInsights;
}

export function TriggerInsightsCard({
  insights: { challengingWindow, consistency },
}: TriggerInsightsCardProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const iconSize = theme.typography.h3.fontSize;
  const rowStyle = [styles.insightRow, { gap: theme.spacing.sm }];
  const rowTextStyle = [styles.insightText, { gap: theme.spacing.xs }];
  const rowTitleStyle = [
    theme.typography.bodyStrong,
    { color: theme.colors.textPrimary },
  ];
  const rowSubtitleStyle = [
    theme.typography.caption,
    { color: theme.colors.textSecondary },
  ];

  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <View style={styles.header}>
        <View style={[styles.titleRow, { gap: theme.spacing.sm }]}>
          <TrendingUp color={theme.colors.primary} size={iconSize} />
          <Text
            style={[theme.typography.h3, { color: theme.colors.textPrimary }]}
          >
            {t('calendar.insightsTitle')}
          </Text>
        </View>
        <Text
          style={[
            theme.typography.micro,
            styles.upper,
            { color: theme.colors.textMuted },
          ]}
        >
          {t('calendar.insightsPeriod')}
        </Text>
      </View>

      <SurfaceCard elevated style={rowStyle}>
        <AlertTriangle color={theme.colors.milestone} size={iconSize} />
        <View style={rowTextStyle}>
          <Text style={rowTitleStyle}>{t('calendar.insightWindowTitle')}</Text>
          <Text style={rowSubtitleStyle}>
            {challengingWindow
              ? t(`calendar.insightWindows.${challengingWindow.window}`)
              : t('calendar.insightWindowEmpty')}
          </Text>
        </View>
        {challengingWindow && (
          <StatusBadge
            label={t('calendar.insightResetCount', {
              count: challengingWindow.resetCount,
            })}
            tone="milestone"
            outlined
          />
        )}
      </SurfaceCard>

      <SurfaceCard elevated style={rowStyle}>
        <ShieldCheck color={theme.colors.streak} size={iconSize} />
        <View style={rowTextStyle}>
          <Text style={rowTitleStyle}>
            {t('calendar.insightConsistencyTitle')}
          </Text>
          <Text style={rowSubtitleStyle}>
            {consistency
              ? t('calendar.insightConsistencySummary', {
                  checked: consistency.checkedInDays,
                  elapsed: consistency.elapsedDays,
                  rate: consistency.rate,
                })
              : t('calendar.insightConsistencyEmpty')}
          </Text>
        </View>
        {consistency && (
          <StatusBadge
            label={t(`calendar.insightConsistencyLevels.${consistency.level}`)}
            tone={consistencyTones[consistency.level]}
            outlined
          />
        )}
      </SurfaceCard>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  upper: { textTransform: 'uppercase' },
  insightRow: { flexDirection: 'row', alignItems: 'center' },
  insightText: { flex: 1 },
});
