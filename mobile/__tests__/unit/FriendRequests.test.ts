import { ok } from '@core/errors/AppError';
import { SendFriendRequestUseCase } from '@features/friends/domain/usecases/SendFriendRequestUseCase';
import {
  FriendRequestsRepository,
  FriendshipsRepository,
} from '@features/friends/domain/repository/FriendsRepository';
import { FriendRequest } from '@features/friends/domain/entities/Friend';

function setup() {
  const incoming: FriendRequest[] = [];
  const outgoing: FriendRequest[] = [];
  const accepted: string[] = [];
  const friends: string[] = [];
  const handles = new Map([
    ['calm_falcon', 'friend'],
    ['mine', 'myUid'],
  ]);
  const requests: FriendRequestsRepository = {
    getMyUid: async () => ok('myUid'),
    findUid: async username => ok(handles.get(username) ?? null),
    getIncoming: async () => ok(incoming),
    getOutgoing: async () => ok(outgoing),
    send: async uid => {
      outgoing.push({
        id: 'myUid_' + uid,
        from: 'myUid',
        to: uid,
        fromHandle: 'Me',
      });
      return ok(undefined);
    },
    accept: async uid => {
      accepted.push(uid);
      incoming.length = 0;
      return ok(undefined);
    },
    declineOrCancel: async () => ok(undefined),
  };
  const friendships: FriendshipsRepository = {
    getFriendIds: async () => ok(friends),
    remove: async () => ok(undefined),
  };
  return {
    send: new SendFriendRequestUseCase(requests, friendships),
    incoming,
    outgoing,
    accepted,
    friends,
  };
}

it('finds a claimed handle case-insensitively and sends a request', async () => {
  const { send, outgoing } = setup();
  expect(await send.execute(' Calm_Falcon ')).toEqual(
    ok({ status: 'sent', uid: 'friend' }),
  );
  expect(outgoing.map(request => request.to)).toEqual(['friend']);
});

it.each([
  ['unknown', 'NOT_FOUND'],
  ['mine', 'VALIDATION_ERROR'],
])('rejects %s before writing a request', async (username, code) => {
  const { send, outgoing } = setup();
  expect(await send.execute(username)).toMatchObject({
    ok: false,
    error: { code },
  });
  expect(outgoing).toEqual([]);
});

it('accepts a pending reverse request instead of sending one', async () => {
  const { send, incoming, outgoing, accepted } = setup();
  incoming.push({
    id: 'friend_myUid',
    from: 'friend',
    to: 'myUid',
    fromHandle: 'Calm_Falcon',
  });
  expect(await send.execute('Calm_Falcon')).toEqual(
    ok({ status: 'accepted', uid: 'friend' }),
  );
  expect(accepted).toEqual(['friend']);
  expect(outgoing).toEqual([]);
});

it('keeps a duplicate submission idempotent', async () => {
  const { send, outgoing } = setup();
  await send.execute('Calm_Falcon');
  expect(await send.execute('Calm_Falcon')).toEqual(
    ok({ status: 'pending', uid: 'friend' }),
  );
  expect(outgoing).toHaveLength(1);
});

it('rejects a request to an existing friend', async () => {
  const { send, friends } = setup();
  friends.push('friend');
  expect(await send.execute('Calm_Falcon')).toMatchObject({
    ok: false,
    error: { code: 'CONFLICT' },
  });
});
