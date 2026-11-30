import { AppError, err, Result } from '@core/errors/AppError';
import { GroupInvite } from '../entities/GroupInvite';
import { GroupInviteRepository } from '../repository/GroupInviteRepository';

export class CreateGroupInviteUseCase {
  constructor(private readonly repository: GroupInviteRepository) {}

  execute(groupId: string): Promise<Result<GroupInvite>> {
    if (!groupId) {
      return Promise.resolve(
        err(new AppError('VALIDATION_ERROR', 'Group is required')),
      );
    }
    return this.repository.createInvite(groupId);
  }
}
