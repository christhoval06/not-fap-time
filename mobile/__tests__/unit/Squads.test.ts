import { ok } from '@core/errors/AppError';
import { GroupModel } from '@features/groups/data/models/GroupModel';
import {
  SquadDirectoryModel,
  SquadStatsModel,
} from '@features/groups/data/models/SquadModels';
import { mapSquadError } from '@features/groups/data/repository/mapSquadError';
import {
  filterSquads,
  squadSearchToken,
} from '@features/groups/domain/entities/SquadSearch';
import {
  getSprintProgress,
  squadJoinState,
} from '@features/groups/domain/entities/SquadStatus';
import { BrowseSquads } from '@features/groups/domain/usecases/SquadDirectoryUseCases';
import { RequestSquadJoin } from '@features/groups/domain/usecases/SquadRequestUseCases';

const raw = {
  name: 'Early Risers',
  description: 'Morning check-ins',
  ownerUid: 'owner',
  focusArea: 'noPorn',
  tags: ['earlyRisers', 'unknown'],
  searchTokens: ['early', 'risers', 'earlyrisers', 'noporn'],
  memberCount: 3,
  avgStreak: 34,
  cleanTodayPct: 96,
  sprint: { startDay: 100, lengthDays: 30 },
  updatedAt: { toDate: () => new Date(123) },
};
const listing = () => SquadDirectoryModel.toEntity('squad', raw)!;

it('parses directory data and suppresses metrics for small squads', () => {
  expect(listing()).toMatchObject({
    id: 'squad',
    tags: ['earlyRisers'],
    focusArea: 'noPorn',
    avgStreak: 34,
    cleanTodayPct: 96,
    sprint: raw.sprint,
    updatedAt: new Date(123),
  });
  expect(
    SquadDirectoryModel.toEntity('squad', { ...raw, memberCount: 2 })
      ?.avgStreak,
  ).toBeUndefined();
  expect(SquadDirectoryModel.toEntity('squad', undefined)).toBeNull();
});

it('parses private stats and preserves legacy group compatibility', () => {
  expect(SquadStatsModel.toEntity(raw)).toMatchObject({
    memberCount: 3,
    avgStreak: 34,
    cleanTodayPct: 96,
    updatedAt: new Date(123),
  });
  expect(SquadStatsModel.toEntity({ ...raw, memberCount: 2 })).toBeNull();
  expect(SquadStatsModel.toEntity(undefined)).toBeNull();
  expect(
    GroupModel.fromRaw('squad', { ...raw, createdBy: 'owner' }),
  ).toMatchObject({ createdBy: 'owner', sprint: raw.sprint });
  expect(GroupModel.fromRaw('legacy', {})).toMatchObject({
    sprint: null,
    createdBy: null,
  });
  expect(
    GroupModel.fromRaw('bad', { sprint: { startDay: 1.5, lengthDays: 42 } })
      .sprint,
  ).toBeNull();
});

it('clamps sprint days and completes at the next UTC boundary', () => {
  const day = (utcDay: number) =>
    getSprintProgress(listing().sprint!, utcDay * 86_400_000);
  expect(day(99)).toMatchObject({ day: 1, complete: false });
  expect(day(100)).toMatchObject({ day: 1, complete: false });
  expect(day(129)).toMatchObject({ day: 30, complete: false });
  expect(day(130)).toMatchObject({ day: 30, complete: true });
});

it('uses the first normalized token and filters against the full query', () => {
  expect(squadSearchToken(' EARLY risers ')).toBe('early');
  expect(squadSearchToken('noPorn')).toBe('noporn');
  expect(squadSearchToken('ea risers')).toBeNull();
  expect(filterSquads([listing()], 'EARLY   risers')).toEqual([listing()]);
  expect(filterSquads([listing()], 'early readers')).toEqual([]);
});

it('prioritizes membership over stale pending requests', () => {
  const pending = new Set(['squad']);
  expect(squadJoinState('squad', pending, pending)).toBe('member');
  expect(squadJoinState('squad', new Set(), pending)).toBe('requested');
  expect(squadJoinState('other', new Set(), pending)).toBe('notJoined');
});

it('queries and filters a directory repository, and forwards the listed owner', async () => {
  const tokens: (string | null)[] = [];
  const browse = new BrowseSquads({
    browse: async token => {
      tokens.push(token);
      return ok([listing()]);
    },
  });
  expect(await browse.execute('early readers')).toEqual(ok([]));
  expect(tokens).toEqual(['early']);
  const requests = new Map<string, string>();
  const request = new RequestSquadJoin({
    request: async (id, owner) => {
      requests.set(id, owner);
      return ok(undefined);
    },
  });
  expect(await request.execute(listing())).toEqual(ok(undefined));
  expect(requests.get('squad')).toBe('owner');
});

it.each([
  ['functions/invalid-argument', 'description', 'description'],
  ['functions/invalid-argument', 'tags', 'tags'],
  ['functions/invalid-argument', 'focusArea', 'focusArea'],
  ['functions/permission-denied', undefined, 'forbidden'],
  ['functions/not-found', 'request-not-found', 'missingRequest'],
  ['functions/not-found', undefined, 'missing'],
  ['functions/resource-exhausted', undefined, 'full'],
  ['functions/failed-precondition', 'not-public', 'notPublic'],
  ['functions/unavailable', undefined, 'unavailable'],
])('maps %s (%s) to %s', (code, reason, expected) => {
  expect(mapSquadError({ code, details: { reason } }).kind).toBe(expected);
});
