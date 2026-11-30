import { ok } from '@core/errors/AppError';
import type {
  SquadDirectoryDataSource,
  SquadRequestsDataSource,
} from '@features/groups/data/datasources/SquadDataSource';
import { FirebaseSquadDirectoryRepository } from '@features/groups/data/repository/FirebaseSquadDirectoryRepository';
import { FirebaseSquadRequestsRepository } from '@features/groups/data/repository/FirebaseSquadRequestsRepository';
import { DEFAULT_AVATAR } from '@features/profile/domain/entities/Avatar';

it.each([
  ['Case-Sensitive', 'Case-Sensitive'],
  [null, 'Vanguard-ABCD'],
])('writes the leaderboard handle for %s', async (handle, expected) => {
  const sent: unknown[] = [];
  const source: SquadRequestsDataSource = {
    pending: async () => [],
    incoming: async () => [],
    request: async request => {
      sent.push(request);
    },
    remove: async () => {},
  };
  const repo = new FirebaseSquadRequestsRepository(
    { ensureSignedIn: async () => ok('abcd123') },
    { getMyHandle: async () => ok(handle) },
    source,
    { approve: async () => {} },
  );
  expect(await repo.request('group', 'owner')).toEqual(ok(undefined));
  expect(sent).toEqual([
    { uid: 'abcd123', groupId: 'group', ownerUid: 'owner', handle: expected },
  ]);
});

it('loads only the first three member avatars and defaults missing or photo avatars', async () => {
  const ids: string[][] = [];
  const source: SquadDirectoryDataSource = {
    browse: async () => [],
    rank: async () => [],
    listing: async () => undefined,
    stats: async () => undefined,
    avatars: async uids => {
      ids.push(uids);
      return [
        {
          id: 'liked',
          data: { avatar: { iconId: 'flame', toneId: 'streak' } },
        },
        {
          id: 'photo',
          data: { avatar: { photoUrl: 'https://example.org/avatar.png' } },
        },
      ];
    },
  };
  const repo = new FirebaseSquadDirectoryRepository(source);
  expect(await repo.avatars(['missing', 'liked', 'photo', 'excluded'])).toEqual(
    ok([
      { uid: 'missing', avatar: DEFAULT_AVATAR },
      {
        uid: 'liked',
        avatar: { kind: 'preset', iconId: 'flame', toneId: 'streak' },
      },
      { uid: 'photo', avatar: DEFAULT_AVATAR },
    ]),
  );
  expect(ids).toEqual([['missing', 'liked', 'photo']]);
});
