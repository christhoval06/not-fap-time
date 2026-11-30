import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { container } from '@core/di/container';
import { getTodayDateKey } from '@features/streak/domain/entities/Streak';
import { ChallengeWithProgress } from '../../domain/entities/ChallengeWithProgress';

export function useChallengeFeed() {
  const [challenges, setChallenges] = useState<ChallengeWithProgress[]>([]);
  const [points, setPoints] = useState<number | null>(null);
  const [habitPoints, setHabitPoints] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const requestId = useRef(0);
  const localDate = useRef(getTodayDateKey());

  const load = useCallback(async () => {
    const id = ++requestId.current;
    const today = getTodayDateKey();
    if (today !== localDate.current) {
      localDate.current = today;
      setHabitPoints(null);
      setChallenges(current =>
        current.map(item =>
          item.doneToday ? { ...item, doneToday: false } : item,
        ),
      );
    }

    const [catalog, summary, todaySummary] = await Promise.all([
      container.challenges.getChallenges.execute(),
      container.challenges.getMyPoints.execute(),
      container.challenges.getTodayHabitPoints.execute(),
    ]);
    if (id !== requestId.current || getTodayDateKey() !== today) {
      return;
    }

    if (catalog.ok) setChallenges(catalog.data);
    if (summary.ok) setPoints(summary.data);
    if (todaySummary.ok) setHabitPoints(todaySummary.data);
    setError(!catalog.ok || !summary.ok || !todaySummary.ok);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let rollover: ReturnType<typeof setTimeout>;
      const reloadAndSchedule = () => {
        void load();
        clearTimeout(rollover);
        const nextMidnight = new Date();
        nextMidnight.setHours(24, 0, 0, 0);
        rollover = setTimeout(
          reloadAndSchedule,
          nextMidnight.getTime() - Date.now(),
        );
      };
      reloadAndSchedule();
      const subscription = AppState.addEventListener('change', state => {
        if (state === 'active') reloadAndSchedule();
      });
      return () => {
        requestId.current++;
        clearTimeout(rollover);
        subscription.remove();
      };
    }, [load]),
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
  }, [load]);

  return {
    challenges,
    setChallenges,
    points,
    setPoints,
    habitPoints,
    loading,
    refreshing,
    error,
    load,
    refresh,
  };
}
