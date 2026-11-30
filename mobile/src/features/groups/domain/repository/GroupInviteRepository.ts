import { Result } from '@core/errors/AppError';
import { GroupInvite, JoinedGroup } from '../entities/GroupInvite';

export interface GroupInviteRepository {
  createInvite(groupId: string): Promise<Result<GroupInvite>>;
  acceptInvite(code: string): Promise<Result<JoinedGroup>>;
}
