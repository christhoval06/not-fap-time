import type {
  SquadProfile,
  SquadSprintLength,
} from '../../domain/entities/Squad';

export interface SquadDocument {
  id: string;
  data: Record<string, unknown>;
}

export interface SquadDirectoryDataSource {
  browse(token: string | null): Promise<SquadDocument[]>;
  rank(): Promise<SquadDocument[]>;
  listing(groupId: string): Promise<SquadDocument | undefined>;
  stats(groupId: string): Promise<SquadDocument | undefined>;
  avatars(uids: string[]): Promise<SquadDocument[]>;
}

export interface SquadRequestsDataSource {
  pending(uid: string): Promise<SquadDocument[]>;
  incoming(uid: string): Promise<SquadDocument[]>;
  request(input: {
    groupId: string;
    uid: string;
    ownerUid: string;
    handle: string;
  }): Promise<void>;
  remove(groupId: string, uid: string): Promise<void>;
}

export interface SquadActionsDataSource {
  approve(groupId: string, uid: string): Promise<void>;
  publish(groupId: string, profile: SquadProfile): Promise<void>;
  unpublish(groupId: string): Promise<void>;
  setSprint(
    groupId: string,
    lengthDays: SquadSprintLength | null,
  ): Promise<unknown>;
}
