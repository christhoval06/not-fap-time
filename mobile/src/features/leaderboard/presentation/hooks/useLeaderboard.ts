import { useCallback, useEffect, useRef, useState } from 'react';
import { container } from '@core/di/container';
import {
  LeaderboardMetric,
  LeaderboardScope,
} from '../../domain/entities/LeaderboardEntry';
import { loadLeaderboard, Rankings } from './loadLeaderboard';

export function useLeaderboard(
  metric: LeaderboardMetric = 'streak',
  scope: LeaderboardScope = 'global',
) {
  const key = `${scope}:${metric}`;
  const [rankings, setRankings] = useState<{ key: string; data: Rankings }>();
  const [refreshingKey, setRefreshingKey] = useState<string | null>(null);
  const [friendCount, setFriendCount] = useState<number | null>(null);
  const initialSync = useRef<ReturnType<
    typeof container.leaderboard.syncMyEntry.execute
  > | null>(null);
  const requests = useRef({ id: 0, loadedKey: null as string | null });

  const load = useCallback(
    (silent = false) => {
      const tracker = requests.current;
      const id = ++tracker.id;
      async function fetchRankings() {
        if (scope !== 'squads') {
          const wasPublished = initialSync.current !== null;
          initialSync.current ??= container.leaderboard.syncMyEntry.execute();
          const sync = await initialSync.current;
          if (id !== tracker.id) return undefined;
          // Points can be awarded after a daily action has already returned.
          if (!sync.ok || (metric === 'points' && wasPublished)) {
            initialSync.current = container.leaderboard.syncMyEntry.execute();
            await initialSync.current;
          }
        }
        return id === tracker.id
          ? loadLeaderboard({ scope, metric })
          : undefined;
      }

      return fetchRankings().then(data => {
        if (!data || id !== tracker.id) return;
        tracker.loadedKey = key;
        if (!silent || !data.error) {
          setRankings({ key, data });
        }
        if (data.friendCount !== null) {
          setFriendCount(data.friendCount);
        }
        setRefreshingKey(null);
      });
    },
    [key, metric, scope],
  );

  useEffect(() => {
    const tracker = requests.current;
    void load();
    return () => {
      tracker.id++;
      tracker.loadedKey = null;
    };
  }, [load]);

  const refresh = useCallback(async () => {
    setRefreshingKey(key);
    await load();
  }, [key, load]);

  const silentRefresh = useCallback(async () => {
    if (requests.current.loadedKey === key) {
      await load(true);
    }
  }, [key, load]);

  const current = rankings?.key === key ? rankings.data : undefined;
  return {
    entries: current?.entries ?? [],
    standing: current?.standing ?? null,
    friendCount,
    loading: !current,
    error: current?.error ?? false,
    standingError: current?.standingError ?? false,
    refreshing: refreshingKey === key,
    refresh,
    silentRefresh,
    today: container.leaderboard.todayLocalEpochDay(),
    monthKey: container.leaderboard.currentMonthKey(),
  };
}
