/** Public username rules. Must stay in sync with isValidHandle() in firestore.rules. */
export const HANDLE_MIN_LENGTH = 3;
export const HANDLE_MAX_LENGTH = 20;

const ALLOWED_PATTERN = /^[A-Za-z0-9_]+$/;
const RESERVED_PREFIXES = [
  'vanguard',
  'admin',
  'support',
  'moderator',
  'official',
  'notfap',
];

export type HandleProblem =
  | 'tooShort'
  | 'tooLong'
  | 'invalidCharacters'
  | 'reserved';

/** Returns what is wrong with a username, or null when it is valid. */
export function findHandleProblem(handle: string): HandleProblem | null {
  if (handle.length < HANDLE_MIN_LENGTH) {
    return 'tooShort';
  }
  if (handle.length > HANDLE_MAX_LENGTH) {
    return 'tooLong';
  }
  if (!ALLOWED_PATTERN.test(handle)) {
    return 'invalidCharacters';
  }
  const key = toHandleKey(handle);
  if (RESERVED_PREFIXES.some(prefix => key.startsWith(prefix))) {
    return 'reserved';
  }
  return null;
}

/** Case-insensitive uniqueness key: "Ana" and "ana" are the same name. */
export function toHandleKey(handle: string): string {
  return handle.toLowerCase();
}

export type HandleCheck =
  | { kind: 'invalid'; problem: HandleProblem }
  | { kind: 'available' }
  | { kind: 'taken' }
  | { kind: 'current' };
