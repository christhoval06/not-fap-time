import { useRef, useState } from 'react';
import { container } from '@core/di/container';
import { getTodayDateKey } from '@features/streak/domain/entities/Streak';
import { ChallengeWithProgress } from '../../domain/entities/ChallengeWithProgress';
import { ActionError, getHabitErrorKey } from './challengeActionErrors';
import { getChallengeSections } from './getChallengeSections';
import { useChallengeFeed } from './useChallengeFeed';

export function useChallenges() {
  const { challenges, setChallenges, setPoints, load, ...feed } =
    useChallengeFeed();
  const [actionErrors, setActionErrors] = useState<
    Partial<Record<string, { reason: ActionError; claimDate: string | null }>>
  >({});
  const [busyIds, setBusyIds] = useState<ReadonlyMap<string, string | null>>(
    new Map(),
  );
  const pending = useRef(new Map<string, string | null>());

  const runAction = async (
    id: string,
    action: () => Promise<ActionError | undefined>,
    claimDate: string | null = null,
  ) => {
    if (pending.current.has(id)) return;

    pending.current.set(id, claimDate);
    setBusyIds(new Map(pending.current));
    setActionErrors(current => ({ ...current, [id]: undefined }));

    try {
      const reason = await action();
      if (reason) {
        setActionErrors(current => ({
          ...current,
          [id]: { reason, claimDate },
        }));
      }
    } finally {
      pending.current.delete(id);
      setBusyIds(new Map(pending.current));
    }
  };

  const join = (challenge: ChallengeWithProgress) =>
    runAction(challenge.id, async () => {
      const result = await container.challenges.join.execute(challenge);
      if (!result.ok) {
        return result.error.code === 'VALIDATION_ERROR'
          ? 'joinWindow'
          : 'joinFailed';
      }
      await load();
      return undefined;
    });

  const leave = (challenge: ChallengeWithProgress) =>
    runAction(challenge.id, async () => {
      const result = await container.challenges.leave.execute(challenge.id);
      if (!result.ok) return 'leaveFailed';
      await load();
      return undefined;
    });

  const markDone = (challenge: ChallengeWithProgress) => {
    const claimDate = getTodayDateKey();
    return runAction(
      challenge.id,
      async () => {
        const result = await container.challenges.logDailyHabit.execute(
          challenge,
        );
        if (!result.ok) {
          if (result.error.code === 'CONFLICT') void load();
          return getHabitErrorKey(result.error.code);
        }

        const { progress, status, total } = result.data;
        setPoints(current => Math.max(current ?? 0, total));
        const doneToday = getTodayDateKey() === claimDate;
        setChallenges(current =>
          current.map(item =>
            item.id === challenge.id
              ? { ...item, progress, participation: status, doneToday }
              : item,
          ),
        );
        await load();
        return undefined;
      },
      claimDate,
    );
  };

  const today = getTodayDateKey();
  const sections = getChallengeSections(
    challenges.map(challenge =>
      busyIds.get(challenge.id) === today
        ? { ...challenge, doneToday: true }
        : challenge,
    ),
  );

  const actionErrorFor = (id: string) => {
    const item = actionErrors[id];
    return item && (item.claimDate === null || item.claimDate === today)
      ? item.reason
      : undefined;
  };
  return { ...feed, sections, busyIds, actionErrorFor, join, leave, markDone };
}
