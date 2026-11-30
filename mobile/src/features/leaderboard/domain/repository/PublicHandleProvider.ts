import { Result } from '@core/errors/AppError';

/** The username to show publicly; null means use the anonymous handle. */
export interface PublicHandleProvider {
  getMyHandle(): Promise<Result<string | null>>;
}
