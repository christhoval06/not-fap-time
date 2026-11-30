import { Result } from '@core/errors/AppError';

/** Narrow view of the auth feature: whether the account is linked. */
export interface LinkStatusProvider {
  isLinked(): Promise<Result<boolean>>;
}
