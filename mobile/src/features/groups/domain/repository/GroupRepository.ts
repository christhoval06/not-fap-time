import { Result } from '@core/errors/AppError';
import { Group } from '../entities/Group';

export interface GroupRepository {
  getMyGroups(): Promise<Result<Group[]>>;
  getGroup(groupId: string): Promise<Result<Group>>;
  /**
   * Creates the group at keyVersion 1 with the caller as sole member, already
   * claimed for key bootstrap by `bootstrapKeyId` (the creating device).
   */
  createGroup(name: string, bootstrapKeyId: string): Promise<Result<Group>>;
  /**
   * Atomically claims key generation for a group that has no claim yet
   * (pre-key-sharing groups) and backfills keyVersion 1.
   * Resolves true if this device holds the claim (now or already), false if
   * another device won.
   */
  claimKeyBootstrap(groupId: string, keyId: string): Promise<Result<boolean>>;
}
