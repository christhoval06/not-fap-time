import { ok } from '@core/errors/AppError';
import { SquadListing } from '../entities/Squad';
import { filterSquads, squadSearchToken } from '../entities/SquadSearch';
import { SquadDirectoryRepository } from '../repository/SquadRepositories';

export class BrowseSquads {
  constructor(
    private readonly directory: Pick<SquadDirectoryRepository, 'browse'>,
  ) {}

  async execute(
    query: string,
    options: {
      token?: string;
      labels?: (listing: SquadListing) => string[];
    } = {},
  ) {
    const result = await this.directory.browse(
      options.token ?? squadSearchToken(query),
    );
    return result.ok
      ? ok(filterSquads(result.data, query, options.labels))
      : result;
  }
}

export class RankSquads {
  constructor(
    private readonly directory: Pick<SquadDirectoryRepository, 'rank'>,
  ) {}
  execute() {
    return this.directory.rank();
  }
}

export class GetSquadListing {
  constructor(
    private readonly directory: Pick<SquadDirectoryRepository, 'listing'>,
  ) {}
  execute(groupId: string) {
    return this.directory.listing(groupId);
  }
}

export class GetSquadStats {
  constructor(
    private readonly directory: Pick<SquadDirectoryRepository, 'stats'>,
  ) {}
  execute(groupId: string) {
    return this.directory.stats(groupId);
  }
}

export class GetSquadAvatars {
  constructor(
    private readonly directory: Pick<SquadDirectoryRepository, 'avatars'>,
  ) {}
  execute(memberIds: string[]) {
    return this.directory.avatars(memberIds);
  }
}
