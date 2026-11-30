import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { container } from '@core/di/container';
import { getTodayDateKey } from '@features/streak/domain/entities/Streak';
import type { FeedSquad } from '../../domain/entities/FeedEntry';

export function useFeedComposerOptions() {
  const [groups, setGroups] = useState<FeedSquad[]>();
  const [groupError, setGroupError] = useState(false);
  const [streak, setStreak] = useState<{ days: number; checkedIn: boolean }>();
  const [streakError, setStreakError] = useState(false);
  const request = useRef(0);

  const fetchGroups = useCallback(async () => {
    const version = ++request.current;
    const result = await container.groups.getMyGroups
      .execute()
      .catch(() => undefined);
    if (version !== request.current) return;
    if (result?.ok) {
      setGroups(result.data);
      setGroupError(false);
    } else {
      setGroupError(true);
    }
  }, []);

  const fetchStreak = useCallback(
    () =>
      container.streak.getStreak
        .execute()
        .then(result => {
          setStreakError(!result.ok);
          if (result.ok) {
            setStreak({
              days: result.data.currentDays,
              checkedIn: result.data.lastCheckInDate === getTodayDateKey(),
            });
          }
        })
        .catch(() => setStreakError(true)),
    [],
  );

  useFocusEffect(
    useCallback(() => {
      void fetchGroups();
      void fetchStreak();
      return () => {
        request.current++;
      };
    }, [fetchGroups, fetchStreak]),
  );

  return { groups, groupError, fetchGroups, streak, streakError, fetchStreak };
}
