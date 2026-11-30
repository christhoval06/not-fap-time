import { toHandleKey } from '@features/profile/domain/entities/Handle';
import { HandleProfile } from '@features/profile/domain/entities/HandleChangePolicy';

/**
 * Shape of users/{uid}. Holds no PII: only the public username and how often
 * it was changed. changedAt is a server timestamp so the rules can enforce
 * the cooldown; it is absent until the first change.
 */
export interface UserProfileDto {
  handle: string;
  handleKey: string;
  updatedAtMs: number;
  changeCount: number;
  changedAt?: unknown;
}

type Raw = Record<string, unknown> | undefined;

function toDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return value;
  }
  const toDateFn = (value as { toDate?: () => Date } | null)?.toDate;
  return typeof toDateFn === 'function' ? toDateFn.call(value) : null;
}

export const UserProfileModel = {
  handleFromRaw(raw: Raw): string | null {
    return typeof raw?.handle === 'string' ? raw.handle : null;
  },

  handleKeyFromRaw(raw: Raw): string | null {
    return typeof raw?.handleKey === 'string' ? raw.handleKey : null;
  },

  /** Docs written before change limits existed count as 0 changes used. */
  toEntity(raw: Raw): HandleProfile {
    const count = raw?.changeCount;
    return {
      handle: UserProfileModel.handleFromRaw(raw),
      changesUsed: typeof count === 'number' && Number.isInteger(count) ? count : 0,
      lastChangedAt: toDate(raw?.changedAt),
    };
  },

  /** The random starter name: no change used yet. */
  toInitialDto(handle: string, now: Date = new Date()): UserProfileDto {
    return {
      handle,
      handleKey: toHandleKey(handle),
      updatedAtMs: now.getTime(),
      changeCount: 0,
    };
  },

  /** A user-chosen name; `changedAt` is the server-timestamp sentinel. */
  toChangeDto(
    handle: string,
    previous: HandleProfile,
    changedAt: unknown,
    now: Date = new Date(),
  ): UserProfileDto {
    return {
      handle,
      handleKey: toHandleKey(handle),
      updatedAtMs: now.getTime(),
      changeCount: previous.changesUsed + 1,
      changedAt,
    };
  },
};
