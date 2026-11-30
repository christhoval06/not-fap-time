import { Result } from '@core/errors/AppError';

export interface PhotoPicker {
  /** Resolves to a data URI, or null when the user cancels. */
  pickPhoto(): Promise<Result<string | null>>;
}
