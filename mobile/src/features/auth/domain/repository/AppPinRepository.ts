import { Result } from '@core/errors/AppError';

/**
 * The app-lock PIN, kept in hardware-backed storage on this device only.
 *
 * Errors: VALIDATION_ERROR for a malformed PIN, UNKNOWN_ERROR when secure
 * storage is unavailable or fails.
 */
export interface AppPinRepository {
  /** The current PIN; the default PIN until the user picks their own. */
  getPin(): Promise<Result<string>>;
  setPin(pin: string): Promise<Result<void>>;
}
