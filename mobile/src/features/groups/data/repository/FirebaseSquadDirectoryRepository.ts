import { DEFAULT_AVATAR } from '@features/profile/domain/entities/Avatar';
import { PresetAvatarModel } from '@features/profile/data/models/PresetAvatarModel';
import { SQUAD_AVATAR_LIMIT } from '../../domain/entities/Squad';
import { SquadDirectoryRepository } from '../../domain/repository/SquadRepositories';
import {
  SquadDirectoryDataSource,
  SquadDocument,
} from '../datasources/SquadDataSource';
import { SquadDirectoryModel, SquadStatsModel } from '../models/SquadModels';
import { squadResult } from './squadResult';

const parse = (docs: SquadDocument[]) =>
  docs
    .map(doc => SquadDirectoryModel.toEntity(doc.id, doc.data))
    .filter(item => item !== null);

export class FirebaseSquadDirectoryRepository
  implements SquadDirectoryRepository
{
  constructor(private readonly source: SquadDirectoryDataSource) {}

  browse(token: string | null) {
    return squadResult(async () => parse(await this.source.browse(token)));
  }

  rank() {
    return squadResult(async () =>
      parse(await this.source.rank()).filter(
        listing => listing.avgStreak !== undefined,
      ),
    );
  }

  listing(groupId: string) {
    return squadResult(async () => {
      const doc = await this.source.listing(groupId);
      return doc ? SquadDirectoryModel.toEntity(doc.id, doc.data) : null;
    });
  }

  stats(groupId: string) {
    return squadResult(async () =>
      SquadStatsModel.toEntity((await this.source.stats(groupId))?.data),
    );
  }

  avatars(memberIds: string[]) {
    return squadResult(async () => {
      const uids = memberIds.slice(0, SQUAD_AVATAR_LIMIT);
      const docs = await this.source.avatars(uids);
      const byUid = new Map(
        docs.map(item => [
          item.id,
          PresetAvatarModel.fromRaw(item.data.avatar),
        ]),
      );
      return uids.map(uid => {
        const avatar = byUid.get(uid);
        return { uid, avatar: avatar ?? DEFAULT_AVATAR };
      });
    });
  }
}
