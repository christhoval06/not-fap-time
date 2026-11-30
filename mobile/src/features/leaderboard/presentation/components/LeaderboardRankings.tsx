import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import {
  AppButton,
  SkeletonGroup,
  SkeletonListItem,
  SurfaceCard,
} from '@core/ui';
import { LeaderboardMetric } from '../../domain/entities/LeaderboardEntry';
import type { useLeaderboard } from '../hooks/useLeaderboard';
import { LeaderboardPosition } from './LeaderboardPosition';
import { LeaderboardRow } from './LeaderboardRow';

interface LeaderboardRankingsProps {
  metric: LeaderboardMetric;
  rankings: ReturnType<typeof useLeaderboard>;
}

export function LeaderboardRankings({
  metric,
  rankings,
}: LeaderboardRankingsProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { entries, currentUserEntry, loading, error, refreshing, refresh } =
    rankings;

  if (loading) {
    return (
      <SkeletonGroup
        accessibilityLabel={t('leaderboard.loading')}
        style={{ gap: theme.spacing.xs }}
      >
        {Array.from({ length: 8 }, (_, index) => (
          <SkeletonListItem
            key={index}
            avatarSize={theme.spacing.xl}
            trailing
          />
        ))}
      </SkeletonGroup>
    );
  }

  if (error !== null) {
    return (
      <SurfaceCard style={{ alignItems: 'center', gap: theme.spacing.sm }}>
        <Text style={[theme.typography.body, { color: theme.colors.reset }]}>
          {t('leaderboard.loadError')}
        </Text>
        <AppButton
          label={t('leaderboard.retry')}
          onPress={() => void refresh()}
          busy={refreshing}
          disabled={refreshing}
        />
      </SurfaceCard>
    );
  }

  return (
    <>
      <FlatList
        data={entries}
        keyExtractor={item => item.uid}
        renderItem={({ item }) => (
          <LeaderboardRow entry={item} metric={metric} />
        )}
        ItemSeparatorComponent={RankingsSeparator}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: theme.spacing.lg }}
        refreshing={refreshing}
        onRefresh={refresh}
        ListEmptyComponent={
          <SurfaceCard>
            <Text
              style={[
                theme.typography.body,
                styles.centered,
                { color: theme.colors.textSecondary },
              ]}
            >
              {t(
                metric === 'points'
                  ? 'leaderboard.emptyPoints'
                  : 'leaderboard.empty',
              )}
            </Text>
          </SurfaceCard>
        }
      />

      {currentUserEntry ? (
        <LeaderboardPosition entry={currentUserEntry} metric={metric} />
      ) : null}
    </>
  );
}

function RankingsSeparator(): React.JSX.Element {
  const { theme } = useTheme();
  return <View style={{ height: theme.spacing.sm }} />;
}

const styles = StyleSheet.create({
  centered: { textAlign: 'center' },
});
