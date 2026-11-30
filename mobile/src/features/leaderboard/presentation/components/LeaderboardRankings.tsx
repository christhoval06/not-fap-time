import React from 'react';
import { FlatList, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { SectionHeader } from '@core/ui';
import {
  LeaderboardMetric,
  LeaderboardScope,
} from '../../domain/entities/LeaderboardEntry';
import type { useLeaderboard } from '../hooks/useLeaderboard';
import { LeaderboardPodium } from './LeaderboardPodium';
import { LeaderboardPosition } from './LeaderboardPosition';
import { LeaderboardRow } from './LeaderboardRow';
import { RankingsFooter } from './RankingsFooter';
import { RankingsState } from './RankingsState';

interface Props {
  scope: LeaderboardScope;
  metric: LeaderboardMetric;
  rankings: ReturnType<typeof useLeaderboard>;
  openFriends: () => void;
  openChallenges: () => void;
}

export function LeaderboardRankings({
  scope,
  metric,
  rankings,
  openFriends,
  openChallenges,
}: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const {
    entries,
    standing,
    loading,
    error,
    standingError,
    refreshing,
    refresh,
    friendCount,
    monthKey,
    today,
  } = rankings;
  const noFriends = scope === 'friends' && friendCount === 0;
  const visible = scope !== 'squads' && !loading && !error && !noFriends;
  const community = visible ? entries.slice(3) : [];
  const podium = visible ? entries.slice(0, 3) : [];

  return (
    <FlatList
      data={community}
      keyExtractor={entry => entry.uid}
      refreshing={refreshing}
      onRefresh={refresh}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        gap: theme.spacing.sm,
        paddingBottom: theme.spacing.lg,
      }}
      ListHeaderComponent={
        <View style={{ gap: theme.spacing.md }}>
          {scope === 'squads' ? <RankingsState state="squads" /> : null}
          {scope !== 'squads' && loading ? (
            <RankingsState state="loading" />
          ) : null}
          {!loading && error ? (
            <RankingsState state="error" onPress={() => void refresh()} />
          ) : null}
          {!loading && !error && noFriends ? (
            <RankingsState state="noFriends" onPress={openFriends} />
          ) : null}
          {podium.length ? (
            <LeaderboardPodium entries={podium} metric={metric} />
          ) : null}
          {visible && entries.length === 0 ? (
            <RankingsState state="empty" />
          ) : null}
          {!loading && !error && standingError ? (
            <RankingsState
              state="standingError"
              onPress={() => void refresh()}
            />
          ) : null}
          {!loading && standing ? (
            <LeaderboardPosition
              standing={standing}
              metric={metric}
              monthKey={monthKey}
            />
          ) : null}
          {community.length ? (
            <SectionHeader
              title={t('leaderboard.community')}
              trailingLabel={t('leaderboard.rankRange', {
                first: community[0].rank,
                last: community[community.length - 1].rank,
              })}
            />
          ) : null}
        </View>
      }
      renderItem={({ item }) => (
        <LeaderboardRow entry={item} metric={metric} today={today} />
      )}
      ListFooterComponent={
        <RankingsFooter
          openFriends={openFriends}
          openChallenges={openChallenges}
        />
      }
    />
  );
}
