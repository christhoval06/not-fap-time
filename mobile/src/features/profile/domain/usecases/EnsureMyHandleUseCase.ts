import { Result } from '@core/errors/AppError';
import { HandleProfile } from '../entities/HandleChangePolicy';
import { HandleRepository } from '../repository/HandleRepository';

const MAX_ATTEMPTS = 5;

/**
 * Returns the member's username profile, assigning a random starter name the
 * first time. Concurrent calls share one assignment.
 */
export class EnsureMyHandleUseCase {
  private inFlight: Promise<Result<HandleProfile>> | null = null;

  constructor(
    private readonly repository: HandleRepository,
    private readonly randomHandle: () => string,
  ) {}

  execute(): Promise<Result<HandleProfile>> {
    if (!this.inFlight) {
      this.inFlight = this.run().finally(() => {
        this.inFlight = null;
      });
    }
    return this.inFlight;
  }

  private async run(): Promise<Result<HandleProfile>> {
    let profile = await this.repository.getMyProfile();
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      if (!profile.ok || profile.data.handle !== null) {
        return profile;
      }
      const claimed = await this.repository.claimHandle(this.randomHandle(), 'initial');
      if (claimed.ok || claimed.error.code !== 'CONFLICT') {
        return claimed;
      }
      // Name taken, or another device assigned one first: read again and retry.
      profile = await this.repository.getMyProfile();
    }
    return profile;
  }
}
