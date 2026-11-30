import { AppError, err, ok, Result } from '@core/errors/AppError';
import {
  INVITE_CODE_PATTERN,
  JoinedGroup,
  normalizeInviteCode,
} from '../entities/GroupInvite';
import { GroupInviteRepository } from '../repository/GroupInviteRepository';
import { SyncGroupKeysUseCase } from './SyncGroupKeysUseCase';

export class AcceptGroupInviteUseCase {
  constructor(
    private readonly repository: GroupInviteRepository,
    private readonly syncKeys: SyncGroupKeysUseCase,
  ) {}

  async execute(rawCode: string): Promise<Result<JoinedGroup>> {
    const code = normalizeInviteCode(rawCode);
    if (!INVITE_CODE_PATTERN.test(code)) {
      return err(new AppError('VALIDATION_ERROR', 'Invalid invite code'));
    }

    const joined = await this.repository.acceptInvite(code);
    if (!joined.ok) return joined;

    // Publish this device's public key so an existing member can wrap the group key for it.
    await this.syncKeys.execute(joined.data.groupId);
    return ok(joined.data);
  }
}
