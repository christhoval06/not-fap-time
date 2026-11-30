import { ok, Result } from '@core/errors/AppError';
import { AccountLinkModel } from '@features/auth/data/models/AccountLinkModel';
import {
  AccountLinkStatus,
  LinkProvider,
} from '@features/auth/domain/entities/AccountLink';
import { AccountLinkRepository } from '@features/auth/domain/repository/AccountLinkRepository';
import { LinkAccountUseCase } from '@features/auth/domain/usecases/LinkAccountUseCase';
import { UserProfileModel } from '@features/profile/data/models/UserProfileModel';
import { findHandleProblem } from '@features/profile/domain/entities/Handle';
import { ChangeHandleUseCase } from '@features/profile/domain/usecases/ChangeHandleUseCase';
import { CheckHandleAvailabilityUseCase } from '@features/profile/domain/usecases/CheckHandleAvailabilityUseCase';

import { InMemoryHandleRepository, ME } from '../../testing/HandleFakes';

const linked = (value: boolean) => ({ isLinked: async () => ok(value) });

describe('findHandleProblem', () => {
  it.each([
    ['Calm_Falcon', null],
    ['abc', null],
    ['ab', 'tooShort'],
    ['a'.repeat(21), 'tooLong'],
    ['has space', 'invalidCharacters'],
    ['dash-name', 'invalidCharacters'],
    ['Vanguard_1', 'reserved'],
    ['ADMIN', 'reserved'],
  ])('%s -> %s', (handle, problem) => {
    expect(findHandleProblem(handle)).toBe(problem);
  });
});

describe('CheckHandleAvailabilityUseCase', () => {
  it('reports invalid names without hitting the repository', async () => {
    const repo = new InMemoryHandleRepository();
    const spy = jest.spyOn(repo, 'getHandleOwner');
    const result = await new CheckHandleAvailabilityUseCase(repo).execute('a');
    expect(result).toEqual(ok({ kind: 'invalid', problem: 'tooShort' }));
    expect(spy).not.toHaveBeenCalled();
  });

  it('distinguishes available, taken (any case) and current', async () => {
    const repo = new InMemoryHandleRepository();
    repo.registry.set('iron_wolf', 'someone-else');
    repo.registry.set('calm_falcon', ME);
    const check = new CheckHandleAvailabilityUseCase(repo);

    expect(await check.execute('  Free_Name ')).toEqual(ok({ kind: 'available' }));
    expect(await check.execute('IRON_WOLF')).toEqual(ok({ kind: 'taken' }));
    expect(await check.execute('Calm_Falcon')).toEqual(ok({ kind: 'current' }));
  });
});

describe('ChangeHandleUseCase', () => {
  it('requires a linked account', async () => {
    const repo = new InMemoryHandleRepository();
    const result = await new ChangeHandleUseCase(repo, linked(false)).execute('Calm_Falcon');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('UNAUTHORIZED');
    }
    expect(repo.myHandle).toBeNull();
  });

  it('rejects invalid names', async () => {
    const result = await new ChangeHandleUseCase(
      new InMemoryHandleRepository(),
      linked(true),
    ).execute('no spaces allowed');
    expect(!result.ok && result.error.code).toBe('VALIDATION_ERROR');
  });

  it('claims a trimmed name and releases the previous one', async () => {
    const repo = new InMemoryHandleRepository();
    const change = new ChangeHandleUseCase(repo, linked(true));

    repo.profile = { handle: 'Calm_Falcon482', changesUsed: 0, lastChangedAt: null };
    repo.registry.set('calm_falcon482', ME);

    const result = await change.execute(' Iron_Wolf ');
    expect(result.ok && result.data.handle).toBe('Iron_Wolf');
    expect(result.ok && result.data.changesUsed).toBe(1);
    expect([...repo.registry.keys()]).toEqual(['iron_wolf']);
    expect(repo.claims).toEqual(['change']);
  });

  it('passes through CONFLICT when the name is taken', async () => {
    const repo = new InMemoryHandleRepository();
    repo.registry.set('iron_wolf', 'someone-else');
    const result = await new ChangeHandleUseCase(repo, linked(true)).execute('Iron_Wolf');
    expect(!result.ok && result.error.code).toBe('CONFLICT');
  });
});

class FakeAccountLinkRepository implements AccountLinkRepository {
  public linkCalls: LinkProvider[] = [];
  constructor(private status: AccountLinkStatus) {}
  async getLinkStatus(): Promise<Result<AccountLinkStatus>> {
    return ok(this.status);
  }
  async linkWith(provider: LinkProvider): Promise<Result<AccountLinkStatus>> {
    this.linkCalls.push(provider);
    this.status = { ...this.status, isLinked: true, linkedProviders: [provider] };
    return ok(this.status);
  }
}

describe('LinkAccountUseCase', () => {
  const anonymous: AccountLinkStatus = {
    isLinked: false,
    linkedProviders: [],
    availableProviders: ['google'],
  };

  it('links an available provider', async () => {
    const repo = new FakeAccountLinkRepository(anonymous);
    const result = await new LinkAccountUseCase(repo).execute('google');
    expect(result.ok && result.data.linkedProviders).toEqual(['google']);
  });

  it('refuses a provider this device cannot offer', async () => {
    const repo = new FakeAccountLinkRepository(anonymous);
    const result = await new LinkAccountUseCase(repo).execute('apple');
    expect(!result.ok && result.error.code).toBe('VALIDATION_ERROR');
    expect(repo.linkCalls).toHaveLength(0);
  });

  it('does not re-link an already linked provider', async () => {
    const repo = new FakeAccountLinkRepository({
      ...anonymous,
      isLinked: true,
      linkedProviders: ['google'],
    });
    await new LinkAccountUseCase(repo).execute('google');
    expect(repo.linkCalls).toHaveLength(0);
  });
});

describe('data models', () => {
  it('maps Firebase provider ids and ignores others', () => {
    expect(
      AccountLinkModel.toLinkedProviders(['firebase', 'google.com', 'apple.com', 'google.com']),
    ).toEqual(['google', 'apple']);
  });

  it('stores only the public username, its lowercase key and change counter', () => {
    expect(UserProfileModel.toInitialDto('Calm_Falcon', new Date(5))).toEqual({
      handle: 'Calm_Falcon',
      handleKey: 'calm_falcon',
      updatedAtMs: 5,
      changeCount: 0,
    });
    const previous = { handle: 'Calm_Falcon', changesUsed: 1, lastChangedAt: null };
    expect(
      UserProfileModel.toChangeDto('Iron_Wolf', previous, 'SERVER_TIME', new Date(6)),
    ).toEqual({
      handle: 'Iron_Wolf',
      handleKey: 'iron_wolf',
      updatedAtMs: 6,
      changeCount: 2,
      changedAt: 'SERVER_TIME',
    });
    expect(UserProfileModel.handleFromRaw(undefined)).toBeNull();
  });

  it('reads a profile, treating docs from before the limits as 0 changes', () => {
    expect(UserProfileModel.toEntity(undefined)).toEqual({
      handle: null,
      changesUsed: 0,
      lastChangedAt: null,
    });
    expect(UserProfileModel.toEntity({ handle: 'Old_Name', handleKey: 'old_name' })).toEqual({
      handle: 'Old_Name',
      changesUsed: 0,
      lastChangedAt: null,
    });
    const changedAt = new Date(10);
    expect(
      UserProfileModel.toEntity({
        handle: 'Iron_Wolf',
        changeCount: 2,
        changedAt: { toDate: () => changedAt },
      }),
    ).toEqual({ handle: 'Iron_Wolf', changesUsed: 2, lastChangedAt: changedAt });
  });
});
