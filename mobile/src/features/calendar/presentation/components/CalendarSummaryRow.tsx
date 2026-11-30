import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { SurfaceCard } from '@core/ui';

interface CalendarSummaryRowProps {
  currentDays: number;
  bestDays: number;
  successRate: number;
}

export function CalendarSummaryRow({
  currentDays,
  bestDays,
  successRate,
}: CalendarSummaryRowProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={[styles.row, { gap: theme.spacing.sm }]}>
      <SurfaceCard style={styles.statCard}>
        <View style={styles.topRow}>
          <Text style={[theme.typography.micro, styles.label, { color: theme.colors.textSecondary }]}>
            {t('calendar.streakStat')}
          </Text>
          <View style={[styles.dot, { backgroundColor: theme.colors.streak }]} />
        </View>
        <View style={styles.valueRow}>
          <Text style={[theme.typography.h1, styles.tabular, { color: theme.colors.streak }]}>
            {currentDays}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            {t('calendar.daysUnit')}
          </Text>
        </View>
      </SurfaceCard>

      <SurfaceCard style={styles.statCard}>
        <View style={styles.topRow}>
          <Text style={[theme.typography.micro, styles.label, { color: theme.colors.textSecondary }]}>
            {t('calendar.longestStat')}
          </Text>
          <View style={[styles.dot, { backgroundColor: theme.colors.milestone }]} />
        </View>
        <View style={styles.valueRow}>
          <Text style={[theme.typography.h1, styles.tabular, { color: theme.colors.milestone }]}>
            {bestDays}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            {t('calendar.daysUnit')}
          </Text>
        </View>
      </SurfaceCard>

      <SurfaceCard style={styles.statCard}>
        <View style={styles.topRow}>
          <Text style={[theme.typography.micro, styles.label, { color: theme.colors.textSecondary }]}>
            {t('calendar.successStat')}
          </Text>
          <Text style={[theme.typography.micro, { color: theme.colors.streak }]}>
            {t('calendar.cleanBadge')}
          </Text>
        </View>
        <View style={styles.valueRow}>
          <Text style={[theme.typography.h1, styles.tabular, { color: theme.colors.textPrimary }]}>
            {successRate}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            %
          </Text>
        </View>
      </SurfaceCard>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  statCard: { flex: 1, padding: 12, gap: 6 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { textTransform: 'uppercase', letterSpacing: 0.6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  tabular: { fontVariant: ['tabular-nums'] },
});
