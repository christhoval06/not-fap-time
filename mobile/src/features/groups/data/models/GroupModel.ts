import { Group } from '@features/groups/domain/entities/Group';
import { SquadSprintModel } from './SquadModels';

export const GroupModel = {
  fromRaw(id: string, raw: Record<string, unknown> | undefined): Group {
    const name = typeof raw?.name === 'string' ? raw.name : 'Private Group';
    const memberIds = Array.isArray(raw?.memberIds)
      ? raw.memberIds.filter((item): item is string => typeof item === 'string')
      : [];
    const keyVersion =
      typeof raw?.keyVersion === 'number' && Number.isInteger(raw.keyVersion)
        ? raw.keyVersion
        : 1;
    const keyBootstrapKeyId =
      typeof raw?.keyBootstrapKeyId === 'string' ? raw.keyBootstrapKeyId : null;
    const createdAt =
      typeof raw?.createdAtMs === 'number'
        ? new Date(raw.createdAtMs)
        : new Date();

    return {
      id,
      name,
      memberIds,
      keyVersion,
      keyBootstrapKeyId,
      createdAt,
      createdBy: typeof raw?.createdBy === 'string' ? raw.createdBy : null,
      sprint: SquadSprintModel.toEntity(raw?.sprint),
    };
  },
};
