import { ok } from '@core/errors/AppError';
import { GetMyStandingUseCase } from '@features/leaderboard/domain/usecases/GetMyStandingUseCase';
import { DEFAULT_AVATAR } from '@features/profile/domain/entities/Avatar';
import { getTierProgress } from '@features/leaderboard/domain/entities/Tier';
import {
  getRowBadge,
  getReliability,
  getTopPercent,
} from '@features/leaderboard/domain/entities/LeaderboardStanding';
import { LeaderboardEntryModel } from '@features/leaderboard/data/models/LeaderboardEntryModel';
import {
  chunkLeaderboardIds,
  rankFriendsEntries,
} from '@features/leaderboard/data/models/FriendsRankings';

it.each([
  [0, 'recruit'],
  [6, 'recruit'],
  [7, 'warrior'],
  [30, 'monk'],
  [60, 'guardian'],
  [90, 'sentinel'],
  [120, 'titan'],
  [180, 'sovereign'],
])('places %i streak days in %s', (days, tier) => {
  expect(getTierProgress(days).tier).toBe(tier);
});

it('tracks progress between tiers and caps it at Sovereign', () => {
  expect(getTierProgress(24)).toEqual({
    tier: 'warrior',
    next: { tier: 'monk', days: 30, daysLeft: 6 },
    progress: 17 / 23,
  });
  expect(getTierProgress(250)).toEqual({
    tier: 'sovereign',
    next: null,
    progress: 1,
  });
});

it('assigns badges only for active streaks and treats yesterday as hot', () => {
  expect(getRowBadge(2, 98, 100)).toBe('defending');
  expect(getRowBadge(2, 99, 100)).toBe('hotStreak');
  expect(getRowBadge(2, 100, 100)).toBe('hotStreak');
  expect(getRowBadge(2, null, 100)).toBe('defending');
  expect(getRowBadge(0, 100, 100)).toBeNull();
});

it('counts unique check-in dates in the inclusive local 30-day window', () => {
  expect(getReliability([70, 71, 90, 100, 100, 101], 100)).toBe(10);
  expect(getReliability([100], 100)).toBe(3.3);
});

it('rounds worldwide percent up and floors it at one', () => {
  expect(getTopPercent(6, 101)).toBe(7);
  expect(getTopPercent(0, 1000)).toBe(1);
  expect(getTopPercent(0, 0)).toBeNull();
});

it('round-trips optional mirrors and preserves a null last check-in', () => {
  const dto = LeaderboardEntryModel.toDto(
    'me',
    { currentDays: 4, bestDays: 7 },
    null,
    9,
    {
      streak: { lastCheckInDay: null },
      stats: { monthKey: '2026-11', monthlyGain: 0, recentDays: [10] },
      focus: { tagId: 'reader' },
    },
  );
  expect(dto).toEqual({
    handle: 'Vanguard-ME',
    currentDays: 4,
    bestDays: 7,
    points: 9,
    lastCheckInDay: null,
    monthKey: '2026-11',
    monthlyGain: 0,
    focusTag: 'reader',
  });
  expect(
    LeaderboardEntryModel.fromRaw('me', { ...dto }, 1, 'me'),
  ).toMatchObject(dto);
});

it('omits missing mirror fields and ignores malformed optional values', () => {
  const dto = LeaderboardEntryModel.toDto(
    'me',
    { currentDays: 4, bestDays: 7 },
    null,
    9,
    {},
  );
  expect(Object.keys(dto).sort()).toEqual([
    'bestDays',
    'currentDays',
    'handle',
    'points',
  ]);
  expect(
    LeaderboardEntryModel.fromRaw(
      'me',
      {
        ...dto,
        monthKey: '2026-99',
        monthlyGain: 8,
        lastCheckInDay: 1.5,
        focusTag: 'other',
      },
      1,
      'me',
    ),
  ).toMatchObject(dto);
  expect(
    LeaderboardEntryModel.fromRaw(
      'me',
      { monthKey: '2026-99', monthlyGain: 8, focusTag: 'other' },
      1,
      'me',
    ).monthlyGain,
  ).toBeUndefined();
});

it('deduplicates friends IDs and puts the current user in chunks of at most 30', () => {
  const friends = Array.from({ length: 60 }, (_, index) => String(index));
  const chunks = chunkLeaderboardIds(['me', ...friends, '0'], 'me');
  expect(chunks.map(chunk => chunk.length)).toEqual([30, 30, 1]);
  expect(chunks.flat()).toEqual(['me', ...friends]);
});

it('ranks friends using the selected field and filters monthly to the local month', () => {
  const make = (uid: string, raw: Record<string, unknown>) =>
    LeaderboardEntryModel.fromRaw(uid, raw, 0, 'me');
  const entries = [
    make('old', {
      currentDays: 1,
      bestDays: 99,
      points: 70,
      monthKey: '2026-10',
      monthlyGain: 50,
    }),
    make('me', {
      currentDays: 10,
      bestDays: 10,
      points: 20,
      monthKey: '2026-11',
      monthlyGain: 2,
    }),
    make('friend', {
      currentDays: 8,
      bestDays: 11,
      points: 10,
      monthKey: '2026-11',
      monthlyGain: 6,
    }),
  ];
  expect(
    rankFriendsEntries(entries, 'streak', '2026-11').map(x => x.uid),
  ).toEqual(['me', 'friend', 'old']);
  expect(
    rankFriendsEntries(entries, 'allTime', '2026-11').map(x => x.uid),
  ).toEqual(['old', 'friend', 'me']);
  expect(
    rankFriendsEntries(entries, 'points', '2026-11').map(x => x.uid),
  ).toEqual(['old', 'me', 'friend']);
  expect(
    rankFriendsEntries(entries, 'monthly', '2026-11').map(x => [x.uid, x.rank]),
  ).toEqual([
    ['friend', 1],
    ['me', 2],
  ]);
});

it('keeps the independently loaded personal rank and marks only a check-in today', async () => {
  const entry = {
    uid: 'me',
    handle: 'Me',
    currentDays: 24,
    bestDays: 31,
    points: 17,
    rank: 0,
    isCurrentUser: true,
    avatar: DEFAULT_AVATAR,
    lastCheckInDay: 100,
  };
  const useCase = new GetMyStandingUseCase(
    {
      getMyStanding: async () =>
        ok({
          entry,
          rank: 64,
          worldwide: { higher: 40, total: 1000 },
          recentDays: [100],
        }),
    },
    () => '2026-11',
    () => 100,
  );
  expect(await useCase.execute('streak')).toMatchObject({
    ok: true,
    data: {
      entry,
      rank: 64,
      topPercent: 5,
      reliability: 3.3,
      checkedInToday: true,
    },
  });
});
