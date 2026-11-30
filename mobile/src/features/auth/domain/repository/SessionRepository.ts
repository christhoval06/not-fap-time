import { Result } from '@core/errors/AppError';
import { LinkProvider } from '../entities/AccountLink';
import { AuthSession } from '../entities/AuthSession';

/**
 * Provider sign-in for the app's entry gate.
 *
 * Errors: CANCELLED when the user closes the provider sheet, NETWORK_ERROR when
 * offline, UNAUTHORIZED for any other sign-in failure.
 */
export interface SessionRepository {
  /** Resolves once the persisted session has been restored; null when signed out. */
  getSession(): Promise<Result<AuthSession | null>>;
  availableProviders(): LinkProvider[];
  signInWith(provider: LinkProvider): Promise<Result<AuthSession>>;
}
