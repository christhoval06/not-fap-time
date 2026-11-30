import { readLeaderboardStanding } from '@features/leaderboard/data/datasources/readLeaderboardStanding';
import { writeFocusTag } from '@features/leaderboard/data/datasources/focusTagDocuments';
import { publishLeaderboardEntry } from '@features/leaderboard/data/datasources/publishLeaderboardEntry';

const mockGetDoc = jest.fn();
const mockGetCount = jest.fn();
const mockBatch = {
  set: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  commit: jest.fn(),
};
const mockTransaction = {
  get: jest.fn(),
  set: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: () => 'db',
  collection: (db: string, path: string) => `${db}/${path}`,
  doc: (...parts: string[]) => parts.join('/'),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  getCountFromServer: (...args: unknown[]) => mockGetCount(...args),
  orderBy: (...args: unknown[]) => ['orderBy', ...args],
  where: (...args: unknown[]) => ['where', ...args],
  endBefore: (...args: unknown[]) => ['endBefore', ...args],
  query: (...args: unknown[]) => args,
  deleteField: () => 'delete-field',
  serverTimestamp: () => 'server-timestamp',
  writeBatch: () => mockBatch,
  runTransaction: (
    _db: unknown,
    action: (tx: typeof mockTransaction) => Promise<void>,
  ) => action(mockTransaction),
}));

jest.mock(
  '@features/profile/data/datasources/FirestoreAvatarDataSource',
  () => ({
    avatarDocument: () => 'db/users/me/profile/avatar',
  }),
);

const snapshot = (data?: Record<string, unknown>) => ({
  exists: () => data !== undefined,
  data: () => data,
});

beforeEach(() => jest.clearAllMocks());

it('uses the score and ID cursor for an out-of-list rank and strict scores for top percent', async () => {
  const own = snapshot({ handle: 'Me', currentDays: 12, bestDays: 20 });
  mockGetDoc
    .mockResolvedValueOnce(own)
    .mockResolvedValueOnce(snapshot({ recentDays: [123] }));
  const counts = [63, 40, 1000];
  mockGetCount.mockImplementation(async () => {
    const count = counts.shift();
    return { data: () => ({ count }) };
  });

  const standing = await readLeaderboardStanding(
    'me',
    'streak',
    '2026-11',
    true,
  );

  expect(standing).toMatchObject({
    rank: 64,
    worldwide: { higher: 40, total: 1000 },
    recentDays: [123],
  });
  expect(mockGetCount.mock.calls).toEqual([
    [
      [
        ['db/leaderboard', ['orderBy', 'currentDays', 'desc']],
        ['endBefore', own],
      ],
    ],
    [['db/leaderboard', ['where', 'currentDays', '>', 12]]],
    ['db/leaderboard'],
  ]);
});

it('sets the private focus and public mirror in one batch', async () => {
  mockGetDoc.mockResolvedValueOnce(snapshot({ focusTag: 'pillar' }));
  await writeFocusTag('me', 'reader');

  expect(mockBatch.set).toHaveBeenCalledWith('db/users/me/profile/focus', {
    tagId: 'reader',
  });
  expect(mockBatch.update).toHaveBeenCalledWith('db/leaderboard/me', {
    focusTag: 'reader',
  });
  expect(mockBatch.commit).toHaveBeenCalledTimes(1);
});

it('clears both focus fields even when the first publication races the initial read', async () => {
  mockGetDoc.mockResolvedValueOnce(snapshot());
  mockTransaction.get.mockResolvedValueOnce(snapshot({ focusTag: 'reader' }));
  await writeFocusTag('me', null);

  expect(mockTransaction.delete).toHaveBeenCalledWith(
    'db/users/me/profile/focus',
  );
  expect(mockTransaction.update).toHaveBeenCalledWith('db/leaderboard/me', {
    focusTag: 'delete-field',
  });
  expect(mockBatch.commit).not.toHaveBeenCalled();
});

it('publishes the transactional streak, monthly and focus mirrors with private points', async () => {
  mockTransaction.get
    .mockResolvedValueOnce(
      snapshot({ currentDays: 9, bestDays: 35, lastCheckInDay: 123 }),
    )
    .mockResolvedValueOnce(snapshot())
    .mockResolvedValueOnce(snapshot({ total: 71 }))
    .mockResolvedValueOnce(
      snapshot({ monthKey: '2026-11', monthlyGain: 8, recentDays: [123] }),
    )
    .mockResolvedValueOnce(snapshot({ tagId: 'deepWork' }));

  await publishLeaderboardEntry(
    'me',
    { currentDays: 8, bestDays: 30 },
    'Calm_Falcon',
  );

  expect(mockTransaction.get.mock.calls.flat()).toEqual([
    'db/users/me/streaks/current',
    'db/users/me/profile/avatar',
    'db/users/me/points/summary',
    'db/users/me/stats/summary',
    'db/users/me/profile/focus',
  ]);
  expect(mockTransaction.set).toHaveBeenCalledWith('db/leaderboard/me', {
    handle: 'Calm_Falcon',
    currentDays: 9,
    bestDays: 35,
    points: 71,
    lastCheckInDay: 123,
    monthKey: '2026-11',
    monthlyGain: 8,
    focusTag: 'deepWork',
    updatedAt: 'server-timestamp',
  });
});
