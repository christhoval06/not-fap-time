import type { FeedSnapshot } from '../datasources/FeedDataSource';

function count(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : 0;
}

function isTimestamp(
  value: unknown,
): value is { toDate(): Date; nanoseconds: number } {
  return (
    !!value && typeof (value as { toDate?: unknown }).toDate === 'function'
  );
}

export const FeedSnapshotModel = {
  toEntity(id: string, raw: Record<string, unknown>): FeedSnapshot {
    const stamp = isTimestamp(raw.createdAt) ? raw.createdAt : undefined;
    return {
      id,
      authorId: typeof raw.authorId === 'string' ? raw.authorId : '',
      ciphertext: typeof raw.ciphertext === 'string' ? raw.ciphertext : '',
      keyVersion: typeof raw.keyVersion === 'number' ? raw.keyVersion : -1,
      createdAt: stamp?.toDate() ?? new Date(0),
      sortNanos: stamp?.nanoseconds ?? 0,
      reactionCount: count(raw.reactionCount),
      commentCount: count(raw.commentCount),
    };
  },
};
