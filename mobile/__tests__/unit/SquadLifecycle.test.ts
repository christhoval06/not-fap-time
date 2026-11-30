import { err, ok } from '@core/errors/AppError';
import type {
  SquadListing,
  SquadProfile,
  SquadSprintLength,
} from '@features/groups/domain/entities/Squad';
import type { SquadJoinRequest } from '@features/groups/domain/entities/Squad';
import type {
  SquadManagementRepository,
  SquadRequestsRepository,
} from '@features/groups/domain/repository/SquadRepositories';
import {
  ApproveSquadRequest,
  CancelSquadRequest,
  DeclineSquadRequest,
  ListIncomingSquadRequests,
  ListPendingSquadRequests,
  RequestSquadJoin,
} from '@features/groups/domain/usecases/SquadRequestUseCases';
import {
  PublishSquad,
  SetSquadSprint,
  UnpublishSquad,
} from '@features/groups/domain/usecases/SquadManagementUseCases';

const listing: SquadListing = {
  id: 'group',
  name: 'Risers',
  ownerUid: 'owner',
  description: '',
  tags: [],
  focusArea: 'general',
  memberCount: 2,
  sprint: null,
  searchTokens: ['risers'],
  createdAt: null,
  updatedAt: null,
};

class InMemoryRequests implements SquadRequestsRepository {
  readonly entries = new Map<string, SquadJoinRequest>();
  readonly members = new Set<string>();

  async pending() {
    return ok(
      [...this.entries.values()].filter(request => request.uid === 'me'),
    );
  }

  async incoming(groupId: string) {
    return ok(
      [...this.entries.values()].filter(
        request => request.groupId === groupId && request.ownerUid === 'owner',
      ),
    );
  }

  async request(groupId: string, ownerUid: string) {
    if (
      groupId !== listing.id ||
      ownerUid !== listing.ownerUid ||
      this.entries.has(groupId) ||
      this.members.has('me')
    ) {
      return err({ kind: 'forbidden' } as const);
    }
    this.entries.set(groupId, {
      groupId,
      ownerUid,
      uid: 'me',
      handle: 'MyHandle',
      createdAt: null,
    });
    return ok(undefined);
  }

  async cancel(groupId: string) {
    return this.decline(groupId, 'me');
  }

  async decline(groupId: string, uid: string) {
    if (this.entries.get(groupId)?.uid !== uid)
      return err({ kind: 'missingRequest' } as const);
    this.entries.delete(groupId);
    return ok(undefined);
  }

  async approve(groupId: string, uid: string) {
    const result = await this.decline(groupId, uid);
    if (result.ok) this.members.add(uid);
    return result;
  }
}

it('requests, lists, cancels, declines and approves squad membership', async () => {
  const repo = new InMemoryRequests();
  const request = new RequestSquadJoin(repo);
  const pending = new ListPendingSquadRequests(repo);
  await request.execute(listing);
  expect(await request.execute(listing)).toEqual(err({ kind: 'forbidden' }));
  const result = await new ListIncomingSquadRequests(repo).execute(listing.id);
  expect(result).toEqual(
    ok([expect.objectContaining({ uid: 'me', handle: 'MyHandle' })]),
  );

  await new CancelSquadRequest(repo).execute(listing.id);
  expect(await pending.execute()).toEqual(ok([]));
  await request.execute(listing);
  await new DeclineSquadRequest(repo).execute(listing.id, 'me');
  expect(await pending.execute()).toEqual(ok([]));
  expect(repo.members.size).toBe(0);

  await request.execute(listing);
  expect(await new ApproveSquadRequest(repo).execute(listing.id, 'me')).toEqual(
    ok(undefined),
  );
  expect(await pending.execute()).toEqual(ok([]));
  expect(repo.members.has('me')).toBe(true);
  expect(await new ApproveSquadRequest(repo).execute(listing.id, 'me')).toEqual(
    err({ kind: 'missingRequest' }),
  );
});

it('publishes, updates and unpublishes the listing, and starts and ends a sprint', async () => {
  const profiles = new Map<string, SquadProfile>();
  const repo: SquadManagementRepository = {
    publish: async (id, profile) => {
      profiles.set(id, profile);
      return ok(undefined);
    },
    unpublish: async id => {
      profiles.delete(id);
      return ok(undefined);
    },
    setSprint: async (_id, lengthDays: SquadSprintLength | null) =>
      ok(lengthDays ? { startDay: 12, lengthDays } : null),
  };
  const publish = new PublishSquad(repo);
  const profile: SquadProfile = {
    description: 'Early check-ins',
    tags: ['earlyRisers'],
    focusArea: 'general',
  };
  await publish.execute(listing.id, profile);
  expect(profiles.get(listing.id)).toEqual(profile);
  await publish.execute(listing.id, {
    ...profile,
    description: 'Morning check-ins',
  });
  expect(profiles.get(listing.id)?.description).toBe('Morning check-ins');
  await new UnpublishSquad(repo).execute(listing.id);
  expect(profiles.has(listing.id)).toBe(false);
  const setSprint = new SetSquadSprint(repo);
  expect(await setSprint.execute(listing.id, 60)).toEqual(
    ok({ startDay: 12, lengthDays: 60 }),
  );
  expect(await setSprint.execute(listing.id, null)).toEqual(ok(null));
});
