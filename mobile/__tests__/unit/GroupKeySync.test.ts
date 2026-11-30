import { CreateGroupUseCase } from '@features/groups/domain/usecases/CreateGroupUseCase';
import { SyncGroupKeysUseCase } from '@features/groups/domain/usecases/SyncGroupKeysUseCase';
import {
  FakeAuth,
  FakeVault,
  identity,
  InMemoryGroups,
  InMemoryKeyStore,
} from '../../testing/GroupKeyFakes';

/** One simulated device: its own auth + vault, sharing the backend stores. */
function device(
  uid: string,
  keyId: string,
  groups: InMemoryGroups,
  store: InMemoryKeyStore,
) {
  const auth = new FakeAuth(uid);
  const vault = new FakeVault(identity(keyId));
  // Each device sees the same group docs, but its own signed-in uid.
  const view = Object.assign(Object.create(groups), { auth }) as InMemoryGroups;
  const sync = new SyncGroupKeysUseCase(auth, view, vault, store, store);
  return { auth, vault, sync, create: new CreateGroupUseCase(view, vault, sync) };
}

describe('SyncGroupKeysUseCase', () => {
  let store: InMemoryKeyStore;
  let groups: InMemoryGroups;

  beforeEach(() => {
    store = new InMemoryKeyStore();
    groups = new InMemoryGroups(new FakeAuth('alice'));
  });

  it('creator generates key v1 and publishes their device', async () => {
    const alicePhone = device('alice', 'a1', groups, store);
    const created = await alicePhone.create.execute('  Iron Circle ');

    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.data.name).toBe('Iron Circle');
    expect(alicePhone.vault.keys.get(`${created.data.id}:1`)).toBeDefined();
    expect(store.devices).toEqual([{ uid: 'alice', keyId: 'a1', publicKey: 'pub-a1' }]);
  });

  it('new member awaits key until an existing member syncs, then unwraps it', async () => {
    const alicePhone = device('alice', 'a1', groups, store);
    const created = await alicePhone.create.execute('Circle');
    if (!created.ok) throw created.error;
    const gid = created.data.id;

    // Bob joins (server adds him to memberIds) and syncs: no copy for him yet.
    groups.groups.get(gid)!.memberIds.push('bob');
    const bobPhone = device('bob', 'b1', groups, store);
    expect(await bobPhone.sync.execute(gid)).toEqual({ ok: true, data: 'awaiting_key' });

    // Alice syncs and wraps for Bob's newly published device.
    expect(await alicePhone.sync.execute(gid)).toEqual({ ok: true, data: 'ready' });

    // Bob syncs again and receives the identical group key.
    expect(await bobPhone.sync.execute(gid)).toEqual({ ok: true, data: 'ready' });
    expect(bobPhone.vault.keys.get(`${gid}:1`)).toBe(alicePhone.vault.keys.get(`${gid}:1`));
  });

  it("any holder distributes to a member's second device (cross-device)", async () => {
    const alicePhone = device('alice', 'a1', groups, store);
    const created = await alicePhone.create.execute('Circle');
    if (!created.ok) throw created.error;
    const gid = created.data.id;

    const aliceTablet = device('alice', 'a2', groups, store);
    expect((await aliceTablet.sync.execute(gid)).ok).toBe(true);
    await alicePhone.sync.execute(gid);
    expect(await aliceTablet.sync.execute(gid)).toEqual({ ok: true, data: 'ready' });

    // Tablet can now serve keys too: a new member gets theirs from the tablet alone.
    groups.groups.get(gid)!.memberIds.push('carol');
    const carol = device('carol', 'c1', groups, store);
    await carol.sync.execute(gid);
    await aliceTablet.sync.execute(gid);
    expect(await carol.sync.execute(gid)).toEqual({ ok: true, data: 'ready' });
  });

  it('ignores copies wrapped by non-members', async () => {
    const alicePhone = device('alice', 'a1', groups, store);
    const created = await alicePhone.create.execute('Circle');
    if (!created.ok) throw created.error;
    const gid = created.data.id;
    groups.groups.get(gid)!.memberIds.push('bob');

    const bobPhone = device('bob', 'b1', groups, store);
    await bobPhone.sync.execute(gid);
    await store.saveWrappedKeys([
      {
        groupId: gid,
        keyVersion: 1,
        recipientUid: 'bob',
        recipientKeyId: 'b1',
        ephemeralPublicKey: 'eph',
        wrappedKey: 'b1|attacker-key',
        wrappedBy: 'mallory',
      },
    ]);

    expect(await bobPhone.sync.execute(gid)).toEqual({ ok: true, data: 'awaiting_key' });
    expect(bobPhone.vault.keys.size).toBe(0);
  });

  it('deletes a copy that fails to unwrap so it can be re-wrapped', async () => {
    const alicePhone = device('alice', 'a1', groups, store);
    const created = await alicePhone.create.execute('Circle');
    if (!created.ok) throw created.error;
    const gid = created.data.id;
    groups.groups.get(gid)!.memberIds.push('bob');

    const bobPhone = device('bob', 'b1', groups, store);
    await bobPhone.sync.execute(gid);
    await store.saveWrappedKeys([
      {
        groupId: gid,
        keyVersion: 1,
        recipientUid: 'bob',
        recipientKeyId: 'b1',
        ephemeralPublicKey: 'eph',
        wrappedKey: 'garbage',
        wrappedBy: 'alice',
      },
    ]);

    expect(await bobPhone.sync.execute(gid)).toEqual({ ok: true, data: 'awaiting_key' });
    expect(store.deleted).toEqual([`${gid}/bob_b1_v1`]);

    await alicePhone.sync.execute(gid);
    expect(await bobPhone.sync.execute(gid)).toEqual({ ok: true, data: 'ready' });
  });
});

describe('SyncGroupKeysUseCase bootstrap (pre-key-sharing groups)', () => {
  let store: InMemoryKeyStore;
  let groups: InMemoryGroups;

  beforeEach(() => {
    store = new InMemoryKeyStore();
    groups = new InMemoryGroups(new FakeAuth('alice'));
    groups.addLegacyGroup('legacy', ['alice', 'bob']);
  });

  it('first member device to sync claims, generates v1 and distributes', async () => {
    const bob = device('bob', 'b1', groups, store);
    const alice = device('alice', 'a1', groups, store);

    // Alice's device is published but nobody holds a key yet.
    await alice.vault.getIdentity();
    await store.publishDevice('alice', alice.vault.identity);

    // Bob (not the creator) syncs first and wins the claim.
    expect(await bob.sync.execute('legacy')).toEqual({ ok: true, data: 'ready' });
    expect(groups.groups.get('legacy')!.keyBootstrapKeyId).toBe('b1');

    // Alice does not fork a second key; she unwraps Bob's.
    expect(await alice.sync.execute('legacy')).toEqual({ ok: true, data: 'ready' });
    expect(alice.vault.keys.get('legacy:1')).toBe(bob.vault.keys.get('legacy:1'));
  });

  it('losing claimer waits instead of generating a divergent key', async () => {
    const a1 = device('alice', 'a1', groups, store);
    const a2 = device('alice', 'a2', groups, store);

    // a2 wins the claim but has not distributed yet (e.g. went offline).
    await groups.claimKeyBootstrap('legacy', 'a2');

    expect(await a1.sync.execute('legacy')).toEqual({ ok: true, data: 'awaiting_key' });
    expect(a1.vault.keys.size).toBe(0);

    // a2 comes back: claim is already its own, so it generates and distributes.
    expect(await a2.sync.execute('legacy')).toEqual({ ok: true, data: 'ready' });
    expect(await a1.sync.execute('legacy')).toEqual({ ok: true, data: 'ready' });
    expect(a1.vault.keys.get('legacy:1')).toBe(a2.vault.keys.get('legacy:1'));
  });

  it('never bootstraps when wrapped copies already exist', async () => {
    const bob = device('bob', 'b1', groups, store);
    await store.saveWrappedKeys([
      {
        groupId: 'legacy',
        keyVersion: 1,
        recipientUid: 'alice',
        recipientKeyId: 'a1',
        ephemeralPublicKey: 'eph',
        wrappedKey: 'a1|k',
        wrappedBy: 'alice',
      },
    ]);

    expect(await bob.sync.execute('legacy')).toEqual({ ok: true, data: 'awaiting_key' });
    expect(groups.claims).toEqual([]);
    expect(bob.vault.keys.size).toBe(0);
  });

  it('new groups are born claimed, so a second creator device cannot race', async () => {
    const phone = device('alice', 'a1', groups, store);
    const created = await phone.create.execute('Fresh');
    if (!created.ok) throw created.error;
    expect(created.data.keyBootstrapKeyId).toBe('a1');

    // Simulate phone dying before its copies landed.
    store.wrapped.clear();
    const tablet = device('alice', 'a2', groups, store);
    expect(await tablet.sync.execute(created.data.id)).toEqual({ ok: true, data: 'awaiting_key' });
    expect(tablet.vault.keys.size).toBe(0);
  });
});
