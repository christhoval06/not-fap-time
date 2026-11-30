import { useCallback, useEffect, useState } from 'react';
import { container } from '@core/di/container';
import { hapticsService } from '@core/haptics/HapticsService';
import { soundService } from '@core/sound/SoundService';
import { MILESTONE_TIERS } from '@features/profile/domain/entities/Milestone';
import { getTodayDateKey, Streak } from '@features/streak/domain/entities/Streak';

const MILESTONE_FOLLOW_UP_MS = 180;

const isMilestoneDay = (days: number) =>
  MILESTONE_TIERS.some((tier) => tier.days === days);

/** A double pulse so reaching a milestone feels different from a normal check-in. */
const celebrateMilestone = () => {
  hapticsService.success();
  setTimeout(hapticsService.impact, MILESTONE_FOLLOW_UP_MS);
};

interface UseStreakState {
  streak: Streak | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  isCheckedInToday: boolean;
  refresh: () => Promise<void>;
  checkInToday: () => Promise<void>;
  resetStreak: () => Promise<void>;
}

export function useStreak(): UseStreakState {
  const [streak, setStreak] = useState<Streak | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      const result = await container.streak.getStreak.execute();
      if (cancelled) {
        return;
      }
      if (result.ok) {
        setStreak(result.data);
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
    const result = await container.streak.getStreak.execute();
    if (result.ok) {
      setStreak(result.data);
    } else {
      setError(result.error.message);
    }
    setLoading(false);
  }, []);

  const checkInToday = useCallback(async () => {
    setSubmitting(true);
    setError(null);
    const result = await container.streak.checkInToday.execute();
    if (result.ok) {
      setStreak(result.data);
      // Today is logged: drop tonight's reminder.
      void container.reminders.sync.execute({
        lastCheckInDate: result.data.lastCheckInDate,
      });
      void container.leaderboard.syncMyEntry.execute(result.data);
      soundService.play('checkIn');
      if (isMilestoneDay(result.data.currentDays)) {
        celebrateMilestone();
      } else {
        hapticsService.success();
      }
    } else {
      hapticsService.error();
      setError(result.error.message);
    }
    setSubmitting(false);
  }, []);

  const resetStreak = useCallback(async () => {
    setSubmitting(true);
    setError(null);
    const result = await container.streak.resetStreak.execute();
    if (result.ok) {
      setStreak(result.data);
      void container.reminders.sync.execute({
        lastCheckInDate: result.data.lastCheckInDate,
      });
      void container.leaderboard.syncMyEntry.execute(result.data);
      soundService.play('slip');
      hapticsService.impact();
    } else {
      hapticsService.error();
      setError(result.error.message);
    }
    setSubmitting(false);
  }, []);

  const isCheckedInToday = streak?.lastCheckInDate === getTodayDateKey();

  return {
    streak,
    loading,
    submitting,
    error,
    isCheckedInToday,
    refresh,
    checkInToday,
    resetStreak,
  };
}
