/**
 * Username change limits. Must stay in sync with canChangeHandleNow() in
 * firestore.rules, which enforces them on the server.
 */
export const MAX_HANDLE_CHANGES = 3;
export const HANDLE_CHANGE_COOLDOWN_DAYS = 14;

const DAY_MS = 86_400_000;

/** The member's username and how often they have changed it. */
export interface HandleProfile {
  /** null until a random starter name has been assigned. */
  handle: string | null;
  /** Changes made after the random starter name (0..MAX_HANDLE_CHANGES). */
  changesUsed: number;
  lastChangedAt: Date | null;
}

export type HandleChangeAllowance =
  | { kind: 'allowed'; remaining: number }
  | { kind: 'coolingDown'; remaining: number; availableAt: Date }
  | { kind: 'limitReached' };

export function getHandleChangeAllowance(
  profile: HandleProfile,
  now: Date = new Date(),
): HandleChangeAllowance {
  const remaining = Math.max(0, MAX_HANDLE_CHANGES - profile.changesUsed);
  if (remaining === 0) {
    return { kind: 'limitReached' };
  }
  if (profile.lastChangedAt) {
    const availableAt = new Date(
      profile.lastChangedAt.getTime() + HANDLE_CHANGE_COOLDOWN_DAYS * DAY_MS,
    );
    if (now < availableAt) {
      return { kind: 'coolingDown', remaining, availableAt };
    }
  }
  return { kind: 'allowed', remaining };
}
