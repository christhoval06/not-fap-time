import { AppError, err, ok, Result } from '@core/errors/AppError';
import { toHandleKey } from '@features/profile/domain/entities/Handle';
import { HandleProfile } from '@features/profile/domain/entities/HandleChangePolicy';
import {
  HandleClaimKind,
  HandleRepository,
} from '@features/profile/domain/repository/HandleRepository';

export const ME = 'uid-me';

/** In-memory registry with the same uniqueness and counting as the rules. */
export class InMemoryHandleRepository implements HandleRepository {
  public registry = new Map<string, string>(); // key -> uid
  public profile: HandleProfile = { handle: null, changesUsed: 0, lastChangedAt: null };
  public claims: HandleClaimKind[] = [];

  get myHandle(): string | null {
    return this.profile.handle;
  }
  async getMyHandle(): Promise<Result<string | null>> {
    return ok(this.profile.handle);
  }
  async getMyProfile(): Promise<Result<HandleProfile>> {
    return ok(this.profile);
  }
  async getHandleOwner(handle: string): Promise<Result<string | null>> {
    return ok(this.registry.get(toHandleKey(handle)) ?? null);
  }
  async getMyUid(): Promise<Result<string>> {
    return ok(ME);
  }
  async claimHandle(
    handle: string,
    kind: HandleClaimKind,
  ): Promise<Result<HandleProfile>> {
    this.claims.push(kind);
    const key = toHandleKey(handle);
    const owner = this.registry.get(key);
    if ((owner && owner !== ME) || (kind === 'initial' && this.profile.handle)) {
      return err(new AppError('CONFLICT', 'taken'));
    }
    if (this.profile.handle) {
      this.registry.delete(toHandleKey(this.profile.handle));
    }
    this.registry.set(key, ME);
    this.profile =
      kind === 'initial'
        ? { handle, changesUsed: 0, lastChangedAt: null }
        : { handle, changesUsed: this.profile.changesUsed + 1, lastChangedAt: new Date() };
    return ok(this.profile);
  }
}
