import { Result } from '@core/errors/AppError';
import { AccountLinkStatus, LinkProvider } from '../entities/AccountLink';

/**
 * Links the current (anonymous) account to a sign-in provider, keeping the same
 * uid so streaks, leaderboard entry and groups stay with the user.
 *
 * Errors: CANCELLED when the user closes the provider sheet, CONFLICT when the
 * provider account already belongs to another user.
 */
export interface AccountLinkRepository {
  getLinkStatus(): Promise<Result<AccountLinkStatus>>;
  linkWith(provider: LinkProvider): Promise<Result<AccountLinkStatus>>;
}
