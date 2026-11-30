import { ok } from '@core/errors/AppError';
import { findHandleProblem } from '@features/profile/domain/entities/Handle';
import {
  getHandleChangeAllowance,
  HandleProfile,
} from '@features/profile/domain/entities/HandleChangePolicy';
import { generateRandomHandle } from '@features/profile/domain/entities/RandomHandle';
import { ChangeHandleUseCase } from '@features/profile/domain/usecases/ChangeHandleUseCase';
import { EnsureMyHandleUseCase } from '@features/profile/domain/usecases/EnsureMyHandleUseCase';
import { InMemoryHandleRepository } from '../../testing/HandleFakes';

const DAY_MS = 86_400_000;
const NOW = new Date('2026-11-29T12:00:00Z');
const daysBefore = (days: number) => new Date(NOW.getTime() - days * DAY_MS);
const profile = (changesUsed: number, lastChangedAt: Date | null): HandleProfile => ({
  handle: 'Iron_Wolf',
  changesUsed,
  lastChangedAt,
});
const linked = { isLinked: async () => ok(true) };

describe('generateRandomHandle', () => {
  it('always produces a valid, non-reserved username', () => {
    for (let i = 0; i < 500; i++) {
      expect(findHandleProblem(generateRandomHandle())).toBeNull();
    }
  });

  it('covers the extremes of the random source', () => {
    expect(generateRandomHandle(() => 0)).toBe('Calm_Falcon100');
    expect(generateRandomHandle(() => 0.9999)).toBe('Focused_Forge999');
  });
});

describe('getHandleChangeAllowance', () => {
  it('allows 3 changes on a starter name', () => {
    expect(getHandleChangeAllowance(profile(0, null), NOW)).toEqual({
      kind: 'allowed',
      remaining: 3,
    });
  });

  it('enforces 14 days between changes', () => {
    expect(getHandleChangeAllowance(profile(1, daysBefore(13)), NOW)).toEqual({
      kind: 'coolingDown',
      remaining: 2,
      availableAt: new Date(daysBefore(13).getTime() + 14 * DAY_MS),
    });
    expect(getHandleChangeAllowance(profile(1, daysBefore(14)), NOW)).toEqual({
      kind: 'allowed',
      remaining: 2,
    });
  });

  it('stops after 3 changes, however long ago', () => {
    expect(getHandleChangeAllowance(profile(3, daysBefore(400)), NOW)).toEqual({
      kind: 'limitReached',
    });
  });
});

describe('ChangeHandleUseCase limits', () => {
  it('rejects a change during the cooldown without writing', async () => {
    const repo = new InMemoryHandleRepository();
    repo.profile = profile(1, daysBefore(3));
    const result = await new ChangeHandleUseCase(repo, linked, () => NOW).execute('Quiet_Oak');
    expect(!result.ok && result.error.code).toBe('RATE_LIMITED');
    expect(repo.claims).toEqual([]);
  });

  it('rejects a fourth change', async () => {
    const repo = new InMemoryHandleRepository();
    repo.profile = profile(3, daysBefore(100));
    const result = await new ChangeHandleUseCase(repo, linked, () => NOW).execute('Quiet_Oak');
    expect(!result.ok && result.error.code).toBe('RATE_LIMITED');
  });

  it('lets a member with no name yet set one without using a change', async () => {
    const repo = new InMemoryHandleRepository();
    const result = await new ChangeHandleUseCase(repo, linked, () => NOW).execute('Quiet_Oak');
    expect(result.ok && result.data.changesUsed).toBe(0);
    expect(repo.claims).toEqual(['initial']);
  });
});

describe('EnsureMyHandleUseCase', () => {
  it('keeps an existing name', async () => {
    const repo = new InMemoryHandleRepository();
    repo.profile = profile(2, null);
    const result = await new EnsureMyHandleUseCase(repo, () => 'Calm_Falcon100').execute();
    expect(result).toEqual(ok(profile(2, null)));
    expect(repo.claims).toEqual([]);
  });

  it('assigns a random starter name that uses no change', async () => {
    const repo = new InMemoryHandleRepository();
    const result = await new EnsureMyHandleUseCase(repo, () => 'Calm_Falcon100').execute();
    expect(result).toEqual(ok({ handle: 'Calm_Falcon100', changesUsed: 0, lastChangedAt: null }));
    expect(repo.claims).toEqual(['initial']);
  });

  it('retries with a new name when one is taken', async () => {
    const repo = new InMemoryHandleRepository();
    repo.registry.set('calm_falcon100', 'someone-else');
    const names = ['Calm_Falcon100', 'Iron_Wolf200'];
    const result = await new EnsureMyHandleUseCase(repo, () => names.shift()!).execute();
    expect(result.ok && result.data.handle).toBe('Iron_Wolf200');
  });

  it('shares one assignment between concurrent callers', async () => {
    const repo = new InMemoryHandleRepository();
    let n = 0;
    const ensure = new EnsureMyHandleUseCase(repo, () => `Calm_Falcon${100 + n++}`);
    const [a, b] = await Promise.all([ensure.execute(), ensure.execute()]);
    expect(a).toEqual(b);
    expect(repo.claims).toEqual(['initial']);
  });
});
