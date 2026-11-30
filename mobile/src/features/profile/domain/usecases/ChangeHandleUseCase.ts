import { AppError, err, Result } from '@core/errors/AppError';
import { findHandleProblem } from '../entities/Handle';
import {
  getHandleChangeAllowance,
  HandleProfile,
} from '../entities/HandleChangePolicy';
import { HandleRepository } from '../repository/HandleRepository';
import { LinkStatusProvider } from '../repository/LinkStatusProvider';

/**
 * Replaces the member's username. Allowed MAX_HANDLE_CHANGES times, with a
 * cooldown between changes (see HandleChangePolicy). RATE_LIMITED otherwise.
 */
export class ChangeHandleUseCase {
  constructor(
    private readonly repository: HandleRepository,
    private readonly linkStatus: LinkStatusProvider,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(rawHandle: string): Promise<Result<HandleProfile>> {
    const handle = rawHandle.trim();
    const problem = findHandleProblem(handle);
    if (problem) {
      return err(
        new AppError('VALIDATION_ERROR', `Invalid username: ${problem}`),
      );
    }

    const linked = await this.linkStatus.isLinked();
    if (!linked.ok) {
      return linked;
    }
    if (!linked.data) {
      return err(
        new AppError('UNAUTHORIZED', 'Link an account before choosing a username'),
      );
    }

    const profile = await this.repository.getMyProfile();
    if (!profile.ok) {
      return profile;
    }
    const allowance = getHandleChangeAllowance(profile.data, this.now());
    if (allowance.kind !== 'allowed') {
      return err(new AppError('RATE_LIMITED', `Username change: ${allowance.kind}`));
    }

    // A member who never got a starter name sets their first one for free.
    return this.repository.claimHandle(
      handle,
      profile.data.handle === null ? 'initial' : 'change',
    );
  }
}
