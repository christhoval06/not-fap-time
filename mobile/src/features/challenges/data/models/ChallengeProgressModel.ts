import { ChallengeProgress } from '../../domain/entities/ChallengeProgress';

function parseTimestamp(raw: unknown): Date | null {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('toDate' in raw) ||
    typeof raw.toDate !== 'function'
  ) {
    return null;
  }
  try {
    const date: unknown = raw.toDate();
    return date instanceof Date && Number.isFinite(date.getTime())
      ? date
      : null;
  } catch {
    return null;
  }
}

export const ChallengeProgressModel = {
  fromRaw(
    challengeId: string,
    raw: Record<string, unknown> | undefined,
  ): ChallengeProgress {
    const progress = raw?.progress;
    const lastCountedDay = raw?.lastCountedDay;
    return {
      challengeId,
      progress:
        typeof progress === 'number' &&
        Number.isSafeInteger(progress) &&
        progress >= 0
          ? progress
          : 0,
      status: raw?.status === 'completed' ? 'completed' : 'active',
      lastCountedDay:
        typeof lastCountedDay === 'number' &&
        Number.isSafeInteger(lastCountedDay)
          ? lastCountedDay
          : null,
      completedAt: parseTimestamp(raw?.completedAt),
    };
  },
};
