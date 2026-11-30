/** Number of digits in the app-lock PIN. */
export const PIN_LENGTH = 4;

/**
 * PIN every install starts with. It is shown once on the security intro
 * screen after onboarding and never displayed again.
 */
export const DEFAULT_APP_PIN = '1234';

export type PinEntryOutcome = 'incomplete' | 'match' | 'mismatch';

/** Pure check used by the lock screen after each key press. */
export function evaluatePinEntry(entry: string, expected: string): PinEntryOutcome {
  if (entry.length < expected.length) {
    return 'incomplete';
  }
  return entry === expected ? 'match' : 'mismatch';
}

/** True for exactly PIN_LENGTH digits. */
export function isValidPin(pin: string): boolean {
  return pin.length === PIN_LENGTH && /^[0-9]+$/.test(pin);
}
