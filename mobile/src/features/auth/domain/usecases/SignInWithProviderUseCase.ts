import { AppError, err, Result } from '@core/errors/AppError';
import { LinkProvider } from '../entities/AccountLink';
import { AuthSession, isVerifiedSession } from '../entities/AuthSession';
import { SessionRepository } from '../repository/SessionRepository';

export class SignInWithProviderUseCase {
  constructor(private readonly repository: SessionRepository) {}

  availableProviders(): LinkProvider[] {
    return this.repository.availableProviders();
  }

  async execute(provider: LinkProvider): Promise<Result<AuthSession>> {
    if (!this.repository.availableProviders().includes(provider)) {
      return err(
        new AppError('VALIDATION_ERROR', `${provider} sign-in is not available`),
      );
    }
    const result = await this.repository.signInWith(provider);
    if (result.ok && !isVerifiedSession(result.data)) {
      return err(new AppError('UNAUTHORIZED', 'Sign-in did not verify the account'));
    }
    return result;
  }
}
