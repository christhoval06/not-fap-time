import { Result } from '@core/errors/AppError';
import { Group } from '../entities/Group';
import { GroupRepository } from '../repository/GroupRepository';

export class GetMyGroupsUseCase {
  constructor(private readonly repository: GroupRepository) {}

  execute(): Promise<Result<Group[]>> {
    return this.repository.getMyGroups();
  }
}
