import { ok, Result } from '@core/errors/AppError';
import { AccountLinkRepository } from '@features/auth/domain/repository/AccountLinkRepository';
import { LinkStatusProvider } from '@features/profile/domain/repository/LinkStatusProvider';

/** Adapts account linking to the narrow view the profile needs. */
export class AccountLinkStatusProvider implements LinkStatusProvider {
  constructor(private readonly accountLinkRepository: AccountLinkRepository) {}

  async isLinked(): Promise<Result<boolean>> {
    const result = await this.accountLinkRepository.getLinkStatus();
    return result.ok ? ok(result.data.isLinked) : result;
  }
}
