import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Trophy } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { PresetAvatarView, StatusBadge, SurfaceCard } from '@core/ui';
import { LeaderboardEntry } from '@features/leaderboard/domain/entities/LeaderboardEntry';

interface LeaderboardRowProps {
  entry: LeaderboardEntry;
}

export function LeaderboardRow({
  entry,
}: LeaderboardRowProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const isTopThree = entry.rank <= 3;

  return (
    <SurfaceCard
      elevated={entry.isCurrentUser}
      style={[
        styles.row,
        entry.isCurrentUser ? { borderColor: theme.colors.primary } : undefined,
      ]}
    >
      <View
        style={[
          styles.rankBox,
          {
            backgroundColor: isTopThree
              ? `${theme.colors.milestone}20`
              : theme.colors.surfaceElevated,
            borderRadius: theme.radii.sm,
          },
        ]}
      >
        {entry.rank === 1 ? (
          <Trophy color={theme.colors.milestone} size={16} />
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
            #{entry.rank}
          </Text>
        )}
      </View>

      <PresetAvatarView avatar={entry.avatar} size={theme.spacing.xl} />

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text
            numberOfLines={1}
            style={[
              theme.typography.bodyStrong,
              { color: theme.colors.textPrimary },
            ]}
          >
            {entry.handle}
          </Text>
          {entry.isCurrentUser ? (
            <StatusBadge label={t('leaderboard.youBadge')} tone="primary" />
          ) : null}
        </View>
        <Text
          style={[
            theme.typography.micro,
            styles.tabular,
            { color: theme.colors.textMuted },
          ]}
        >
          {t('leaderboard.bestShort', { count: entry.bestDays })}
        </Text>
      </View>

      <Text
        style={[
          theme.typography.h2,
          styles.tabular,
          { color: theme.colors.streak },
        ]}
      >
        {t('leaderboard.daysShort', { count: entry.currentDays })}
      </Text>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  rankBox: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tabular: { fontVariant: ['tabular-nums'] },
});
