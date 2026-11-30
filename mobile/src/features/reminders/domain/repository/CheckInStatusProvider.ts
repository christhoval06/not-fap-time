import { Result } from '@core/errors/AppError';

/** Narrow view of the streak: only what reminders need to know. */
export interface CheckInStatusProvider {
  /** Local YYYY-MM-DD of the last check-in, or null if none. */
  getLastCheckInDate(): Promise<Result<string | null>>;
}
