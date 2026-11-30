import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { container } from '@core/di/container';
import { hapticsService } from '@core/haptics/HapticsService';
import {
  ANCHOR_IDS,
  AnchorId,
  DailyAnchorLog,
  toggleAnchor,
} from '@features/anchors/domain/entities/DailyAnchors';
import { getTodayDateKey } from '@features/streak/domain/entities/Streak';

interface UseDailyAnchorsState {
  anchorIds: readonly AnchorId[];
  completed: ReadonlySet<AnchorId>;
  loading: boolean;
  error: string | null;
  toggle: (id: AnchorId) => void;
}

export function useDailyAnchors(): UseDailyAnchorsState {
  const [log, setLog] = useState<DailyAnchorLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const logRef = useRef<DailyAnchorLog | null>(null);
  // Saves run one after another so quick taps can't overwrite each other.
  const queue = useRef<Promise<void>>(Promise.resolve());

  const apply = useCallback((next: DailyAnchorLog) => {
    logRef.current = next;
    setLog(next);
  }, []);

  const load = useCallback(async () => {
    const result = await container.anchors.getToday.execute();
    if (result.ok) {
      apply(result.data);
      setError(null);
    } else {
      setError(result.error.message);
    }
    setLoading(false);
  }, [apply]);

  useEffect(() => {
    queue.current = queue.current.then(load);
    // Start a fresh list when the app comes back on a new day.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && logRef.current?.dateKey !== getTodayDateKey()) {
        queue.current = queue.current.then(load);
      }
    });
    return () => subscription.remove();
  }, [load]);

  const toggle = useCallback(
    (id: AnchorId) => {
      const current = logRef.current;
      if (!current) {
        return;
      }
      if (current.dateKey !== getTodayDateKey()) {
        // Past midnight with the app open: reload today instead of editing yesterday.
        queue.current = queue.current.then(load);
        return;
      }
      hapticsService.selection();
      const previous = current;
      apply(toggleAnchor(current, id));
      queue.current = queue.current.then(async () => {
        const result = await container.anchors.toggle.execute(id);
        if (result.ok) {
          setError(null);
        } else {
          hapticsService.error();
          apply(previous);
          setError(result.error.message);
        }
      });
    },
    [apply, load],
  );

  return {
    anchorIds: ANCHOR_IDS,
    completed: new Set(log?.completed ?? []),
    loading,
    error,
    toggle,
  };
}
