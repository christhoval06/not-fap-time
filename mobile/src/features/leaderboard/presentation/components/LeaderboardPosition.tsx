import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '../../domain/entities/LeaderboardEntry';
import { LeaderboardRow } from './LeaderboardRow';

interface LeaderboardPositionProps {
  entry: LeaderboardEntry;
  metric: LeaderboardMetric;
}

export function LeaderboardPosition({
  entry,
  metric,
}: LeaderboardPositionProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <View
      style={[
        styles.footer,
        {
          borderTopColor: theme.colors.border,
          backgroundColor: theme.colors.background,
          paddingVertical: theme.spacing.sm,
        },
      ]}
    >
      <Text
        style={[
          theme.typography.micro,
          styles.upper,
          { color: theme.colors.textMuted, marginBottom: theme.spacing.xs },
        ]}
      >
        {t('leaderboard.yourRank')}
      </Text>
      <LeaderboardRow entry={entry} metric={metric} />
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
  upper: { textTransform: 'uppercase' },
});
