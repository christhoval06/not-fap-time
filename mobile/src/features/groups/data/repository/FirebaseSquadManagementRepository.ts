import { SquadProfile, SquadSprintLength } from '../../domain/entities/Squad';
import { SquadManagementRepository } from '../../domain/repository/SquadRepositories';
import { SquadActionsDataSource } from '../datasources/SquadDataSource';
import { SquadSprintModel } from '../models/SquadModels';
import { squadResult } from './squadResult';

export class FirebaseSquadManagementRepository
  implements SquadManagementRepository
{
  constructor(
    private readonly source: Omit<SquadActionsDataSource, 'approve'>,
  ) {}

  publish(groupId: string, profile: SquadProfile) {
    return squadResult(() => this.source.publish(groupId, profile));
  }

  unpublish(groupId: string) {
    return squadResult(() => this.source.unpublish(groupId));
  }

  setSprint(groupId: string, lengthDays: SquadSprintLength | null) {
    return squadResult(async () =>
      SquadSprintModel.toEntity(
        await this.source.setSprint(groupId, lengthDays),
      ),
    );
  }
}
