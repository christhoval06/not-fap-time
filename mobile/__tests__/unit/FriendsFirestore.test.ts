import { FirestoreFriendsDataSource } from '@features/friends/data/datasources/FirestoreFriendsDataSource';
import { translateFriendsError } from '@features/friends/data/repository/translateFriendsError';

const mockGetDoc = jest.fn();
const mockSetDoc = jest.fn();
const mockFunction = jest.fn();
const mockCallable = jest.fn((_service: string, _name: string) => mockFunction);

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: () => 'db',
  collection: (...parts: string[]) => parts.join('/'),
  doc: (...parts: string[]) => parts.join('/'),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  setDoc: (...args: unknown[]) => mockSetDoc(...args),
  serverTimestamp: () => 'server-timestamp',
}));

jest.mock('@react-native-firebase/functions', () => ({
  getFunctions: () => 'functions',
  httpsCallable: (service: string, name: string) => mockCallable(service, name),
}));

beforeEach(() => jest.clearAllMocks());

it('writes the current public handle verbatim from the profile source of truth', async () => {
  mockGetDoc.mockResolvedValueOnce({ data: () => ({ handle: 'Calm_Falcon' }) });

  await new FirestoreFriendsDataSource().send('myUid', 'theirUid');

  expect(mockGetDoc).toHaveBeenCalledWith('db/users/myUid');
  expect(mockSetDoc).toHaveBeenCalledWith('db/friendRequests/myUid_theirUid', {
    from: 'myUid',
    to: 'theirUid',
    fromHandle: 'Calm_Falcon',
    createdAt: 'server-timestamp',
  });
});

it.each([
  ['functions/not-found', 'NOT_FOUND'],
  ['functions/resource-exhausted', 'RATE_LIMITED'],
  ['firestore/permission-denied', 'UNAUTHORIZED'],
])('translates %s into %s', (code, errorCode) => {
  expect(translateFriendsError({ code }).code).toBe(errorCode);
});

it.each([
  ['accept', 'acceptFriendRequest'],
  ['remove', 'removeFriend'],
] as const)(
  'calls the %s backend action with only the other UID',
  async (action, name) => {
    await new FirestoreFriendsDataSource()[action]('friend');
    expect(mockCallable).toHaveBeenCalledWith('functions', name);
    expect(mockFunction).toHaveBeenCalledWith({ uid: 'friend' });
  },
);
