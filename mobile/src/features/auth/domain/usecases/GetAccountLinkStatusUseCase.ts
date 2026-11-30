import { Result } from '@core/errors/AppError';
import { AccountLinkStatus } from '../entities/AccountLink';
import { AccountLinkRepository } from '../repository/AccountLinkRepository';

export class GetAccountLinkStatusUseCase {
  constructor(private readonly repository: AccountLinkRepository) {}

  execute(): Promise<Result<AccountLinkStatus>> {
    return this.repository.getLinkStatus();
  }
}
