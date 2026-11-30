import { useCallback, useEffect, useRef, useState } from 'react';
import { container } from '@core/di/container';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '../../domain/entities/LeaderboardEntry';

type Rankings = {
  metric: LeaderboardMetric;
  entries: LeaderboardEntry[];
  error: string | null;
};

export function useLeaderboard(sortBy: LeaderboardMetric | null = 'streak') {
  const [rankings, setRankings] = useState<Rankings>();
  const [refreshingMetric, setRefreshingMetric] =
    useState<LeaderboardMetric | null>(null);
  const initialSync = useRef<ReturnType<
    typeof container.leaderboard.syncMyEntry.execute
  > | null>(null);
  const requests = useRef({
    id: 0,
    loadedMetric: null as LeaderboardMetric | null,
  });

  const load = useCallback(
    async (silent = false) => {
      if (!sortBy) {
        return;
      }
      const tracker = requests.current;
      const id = ++tracker.id;
      const wasPublished = initialSync.current !== null;
      // Publish once on entry and again for points, which are awarded asynchronously.
      initialSync.current ??= container.leaderboard.syncMyEntry.execute();
      await initialSync.current;
      if (id !== tracker.id) {
        return;
      }
      if (sortBy === 'points' && wasPublished) {
        await container.leaderboard.syncMyEntry.execute();
      }
      if (id !== tracker.id) {
        return;
      }
      return container.leaderboard.getTopEntries
        .execute(undefined, sortBy)
        .then(result => {
          if (id !== tracker.id) {
            return;
          }
          tracker.loadedMetric = sortBy;
          if (result.ok) {
            setRankings({ metric: sortBy, entries: result.data, error: null });
          } else if (!silent) {
            setRankings({
              metric: sortBy,
              entries: [],
              error: result.error.message,
            });
          }
          setRefreshingMetric(null);
        });
    },
    [sortBy],
  );

  useEffect(() => {
    const tracker = requests.current;
    void load();
    return () => {
      tracker.id++;
      tracker.loadedMetric = null;
    };
  }, [load]);

  const refresh = useCallback(async () => {
    setRefreshingMetric(sortBy);
    await load();
  }, [load, sortBy]);

  const silentRefresh = useCallback(async () => {
    // The sort-change effect already loads the rankings on entry.
    if (sortBy && requests.current.loadedMetric === sortBy) {
      await load(true);
    }
  }, [load, sortBy]);

  const current = rankings?.metric === sortBy ? rankings : undefined;
  const entries = current?.entries ?? [];
  return {
    entries,
    currentUserEntry: entries.find(entry => entry.isCurrentUser),
    loading: !current,
    error: current?.error ?? null,
    refreshing: sortBy !== null && refreshingMetric === sortBy,
    refresh,
    silentRefresh,
  };
}
