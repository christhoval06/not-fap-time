import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { container } from '@core/di/container';
import { hapticsService } from '@core/haptics/HapticsService';
import { soundService } from '@core/sound/SoundService';
import { Streak } from '@features/streak/domain/entities/Streak';
import {
  buildMilestoneProgress,
  MilestoneProgress,
} from '@features/profile/domain/entities/Milestone';

interface UseProfileState {
  currentDays: number;
  bestDays: number;
  milestones: MilestoneProgress;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  logSlip: () => Promise<void>;
}

export function useProfile(): UseProfileState {
  const [streak, setStreak] = useState<Streak | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const result = await container.streak.getStreak.execute();
    if (result.ok) {
      setStreak(result.data);
      setError(null);
    } else {
      setError(result.error.message);
    }
    setLoading(false);
  }, []);

  // Reload whenever the tab gains focus so a check-in on Home shows up here.
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const logSlip = useCallback(async () => {
    setSubmitting(true);
    const result = await container.streak.resetStreak.execute();
    if (result.ok) {
      setStreak(result.data);
      setError(null);
      void container.leaderboard.syncMyEntry.execute(result.data);
      // The day is no longer logged, so tonight's reminder comes back.
      void container.reminders.sync.execute({
        lastCheckInDate: result.data.lastCheckInDate,
      });
      soundService.play('slip');
      hapticsService.impact();
    } else {
      hapticsService.error();
      setError(result.error.message);
    }
    setSubmitting(false);
  }, []);

  const currentDays = streak?.currentDays ?? 0;
  const bestDays = Math.max(streak?.bestDays ?? 0, currentDays);
  const milestones = useMemo(
    () => buildMilestoneProgress(currentDays, bestDays),
    [currentDays, bestDays],
  );

  return {
    currentDays,
    bestDays,
    milestones,
    loading,
    submitting,
    error,
    refresh,
    logSlip,
  };
}
