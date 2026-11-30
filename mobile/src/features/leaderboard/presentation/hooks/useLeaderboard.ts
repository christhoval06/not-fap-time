import { useCallback, useEffect, useRef, useState } from 'react';
import { container } from '@core/di/container';
import { LeaderboardEntry } from '@features/leaderboard/domain/entities/LeaderboardEntry';

interface UseLeaderboardState {
  entries: LeaderboardEntry[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  silentRefresh: () => Promise<void>;
}

export function useLeaderboard(): UseLeaderboardState {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialLoadComplete = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      // Publish our own entry first so existing streaks appear (and stale ones are
      // corrected) without waiting for the next check-in. Failure is non-fatal.
      await container.leaderboard.syncMyEntry.execute();
      const result = await container.leaderboard.getTopEntries.execute();
      if (cancelled) {
        return;
      }
      initialLoadComplete.current = true;
      if (result.ok) {
        setEntries(result.data);
        setError(null);
      } else {
        setError(result.error.message);
      }
      setLoading(false);
    };

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await container.leaderboard.getTopEntries.execute();
    if (result.ok) {
      setEntries(result.data);
    } else {
      setError(result.error.message);
    }
    setLoading(false);
  }, []);

  const silentRefresh = useCallback(async () => {
    // The initial load queries the rankings after publishing our own entry.
    if (!initialLoadComplete.current) {
      return;
    }
    const result = await container.leaderboard.getTopEntries.execute();
    if (result.ok) {
      setEntries(result.data);
      setError(null);
    }
  }, []);

  return {
    entries,
    loading,
    error,
    refresh,
    silentRefresh,
  };
}
