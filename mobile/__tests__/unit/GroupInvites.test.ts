import { AppError, err, ok, Result } from '@core/errors/AppError';
import {
  formatInviteCode,
  GroupInvite,
  JoinedGroup,
  normalizeInviteCode,
} from '@features/groups/domain/entities/GroupInvite';
import { GroupInviteRepository } from '@features/groups/domain/repository/GroupInviteRepository';
import { AcceptGroupInviteUseCase } from '@features/groups/domain/usecases/AcceptGroupInviteUseCase';
import { SyncGroupKeysUseCase } from '@features/groups/domain/usecases/SyncGroupKeysUseCase';
import { GroupModel } from '@features/groups/data/models/GroupModel';
import { WrappedGroupKeyModel } from '@features/groups/data/models/GroupKeyModels';
import { FakeAuth, FakeVault, identity, InMemoryGroups, InMemoryKeyStore } from '../../testing/GroupKeyFakes';

class FakeInviteRepo implements GroupInviteRepository {
  accepted: string[] = [];
  constructor(private readonly groups: InMemoryGroups, private readonly uid: string) {}

  async createInvite(groupId: string): Promise<Result<GroupInvite>> {
    return ok({ code: 'ABCD2345', groupId, expiresAt: new Date(0) });
  }
  async acceptInvite(code: string): Promise<Result<JoinedGroup>> {
    this.accepted.push(code);
    const g = this.groups.groups.get('g1');
    if (code !== 'ABCD2345' || !g) {
      return err(new AppError('NOT_FOUND', 'Invite is invalid or expired'));
    }
    g.memberIds.push(this.uid);
    return ok({ groupId: g.id, groupName: g.name });
  }
}

describe('invite codes', () => {
  it('normalizes user input', () => {
    expect(normalizeInviteCode(' abcd-2345 ')).toBe('ABCD2345');
  });
  it('formats for display', () => {
    expect(formatInviteCode('ABCD2345')).toBe('ABCD-2345');
  });
});

describe('AcceptGroupInviteUseCase', () => {
  const setup = () => {
    const groups = new InMemoryGroups(new FakeAuth('alice'));
    groups.groups.set('g1', {
      id: 'g1',
      name: 'Circle',
      memberIds: ['alice'],
      keyVersion: 1,
      keyBootstrapKeyId: 'a1',
      createdAt: new Date(0),
    });
    const store = new InMemoryKeyStore();
    const auth = new FakeAuth('bob');
    const view = Object.assign(Object.create(groups), { auth }) as InMemoryGroups;
    const sync = new SyncGroupKeysUseCase(auth, view, new FakeVault(identity('b1')), store, store);
    const repo = new FakeInviteRepo(groups, 'bob');
    return { groups, store, repo, useCase: new AcceptGroupInviteUseCase(repo, sync) };
  };

  it('rejects malformed codes without hitting the backend', async () => {
    const { repo, useCase } = setup();
    for (const bad of ['', 'abc', 'ABCD0000', 'ABCDI234', 'ABCD23456']) {
      const result = await useCase.execute(bad);
      expect(result.ok).toBe(false);
    }
    expect(repo.accepted).toEqual([]);
  });

  it('joins and publishes the device key so members can wrap for it', async () => {
    const { groups, store, useCase } = setup();
    const result = await useCase.execute('abcd-2345');
    expect(result).toEqual({ ok: true, data: { groupId: 'g1', groupName: 'Circle' } });
    expect(groups.groups.get('g1')!.memberIds).toContain('bob');
    expect(store.devices).toEqual([{ uid: 'bob', keyId: 'b1', publicKey: 'pub-b1' }]);
  });

  it('surfaces backend rejection', async () => {
    const { useCase } = setup();
    const result = await useCase.execute('ZZZZ2345');
    expect(result.ok).toBe(false);
  });
});

describe('group key models', () => {
  it('defaults missing keyVersion to 1', () => {
    expect(GroupModel.fromRaw('g', { name: 'x', memberIds: ['a'] }).keyVersion).toBe(1);
    expect(GroupModel.fromRaw('g', { keyVersion: 3 }).keyVersion).toBe(3);
  });

  it('round-trips wrapped keys and rejects incomplete docs', () => {
    const key = {
      groupId: 'g',
      keyVersion: 2,
      recipientUid: 'u',
      recipientKeyId: 'k',
      ephemeralPublicKey: 'e',
      wrappedKey: 'w',
      wrappedBy: 'm',
    };
    const raw = WrappedGroupKeyModel.toRaw(key, 123);
    expect(raw.createdAtMs).toBe(123);
    expect(WrappedGroupKeyModel.fromRaw('g', raw)).toEqual(key);
    expect(WrappedGroupKeyModel.fromRaw('g', { ...raw, wrappedKey: '' })).toBeNull();
    expect(WrappedGroupKeyModel.fromRaw('g', { ...raw, keyVersion: '2' })).toBeNull();
  });
});
