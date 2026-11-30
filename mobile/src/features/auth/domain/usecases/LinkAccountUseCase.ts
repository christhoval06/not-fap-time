import { AppError, err, Result } from '@core/errors/AppError';
import { AccountLinkStatus, LinkProvider } from '../entities/AccountLink';
import { AccountLinkRepository } from '../repository/AccountLinkRepository';

export class LinkAccountUseCase {
  constructor(private readonly repository: AccountLinkRepository) {}

  async execute(provider: LinkProvider): Promise<Result<AccountLinkStatus>> {
    const status = await this.repository.getLinkStatus();
    if (!status.ok) {
      return status;
    }
    if (!status.data.availableProviders.includes(provider)) {
      return err(
        new AppError('VALIDATION_ERROR', `${provider} sign-in is not available`),
      );
    }
    if (status.data.linkedProviders.includes(provider)) {
      return status;
    }
    return this.repository.linkWith(provider);
  }
}
