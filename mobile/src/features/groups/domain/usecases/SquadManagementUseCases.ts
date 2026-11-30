import { SquadProfile, SquadSprintLength } from '../entities/Squad';
import { SquadManagementRepository } from '../repository/SquadRepositories';

export class PublishSquad {
  constructor(
    private readonly management: Pick<SquadManagementRepository, 'publish'>,
  ) {}
  execute(groupId: string, profile: SquadProfile) {
    return this.management.publish(groupId, profile);
  }
}

export class UnpublishSquad {
  constructor(
    private readonly management: Pick<SquadManagementRepository, 'unpublish'>,
  ) {}
  execute(groupId: string) {
    return this.management.unpublish(groupId);
  }
}

export class SetSquadSprint {
  constructor(
    private readonly management: Pick<SquadManagementRepository, 'setSprint'>,
  ) {}
  execute(groupId: string, length: SquadSprintLength | null) {
    return this.management.setSprint(groupId, length);
  }
}
