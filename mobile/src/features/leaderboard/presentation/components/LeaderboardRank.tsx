import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Trophy } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';

export function LeaderboardRank({ rank }: { rank: number }): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const isTopThree = rank <= 3;
  const label = t('leaderboard.rankShort', { val: rank });

  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.rankBox,
        {
          backgroundColor: isTopThree
            ? `${theme.colors.milestone}20`
            : theme.colors.surfaceElevated,
          borderRadius: theme.radii.sm,
          width: theme.spacing.xl,
          height: theme.spacing.xl,
        },
      ]}
    >
      {rank === 1 ? (
        <Trophy color={theme.colors.milestone} size={theme.spacing.md} />
      ) : (
        <Text
          style={[
            theme.typography.bodyStrong,
            styles.tabular,
            {
              color: isTopThree
                ? theme.colors.milestone
                : theme.colors.textSecondary,
            },
          ]}
        >
          {label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rankBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabular: { fontVariant: ['tabular-nums'] },
});
