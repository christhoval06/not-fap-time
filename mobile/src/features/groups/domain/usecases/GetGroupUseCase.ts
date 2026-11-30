import { GroupRepository } from '../repository/GroupRepository';

export class GetGroupUseCase {
  constructor(private readonly groups: GroupRepository) {}

  execute(groupId: string) {
    return this.groups.getGroup(groupId);
  }
}
