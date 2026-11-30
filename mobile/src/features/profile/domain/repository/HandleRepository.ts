import { Result } from '@core/errors/AppError';
import { HandleProfile } from '../entities/HandleChangePolicy';

/**
 * 'initial' assigns the random starter name (only when the member has none);
 * 'change' replaces it and counts against the change limit.
 */
export type HandleClaimKind = 'initial' | 'change';

export interface HandleRepository {
  /** The user's username, or null before the starter name is assigned. */
  getMyHandle(): Promise<Result<string | null>>;
  getMyProfile(): Promise<Result<HandleProfile>>;
  /** Uid that owns this username (case-insensitive), or null if it is free. */
  getHandleOwner(handle: string): Promise<Result<string | null>>;
  getMyUid(): Promise<Result<string>>;
  /**
   * Reserves the username and releases the previous one.
   * CONFLICT if taken (or, for 'initial', if a name was assigned meanwhile).
   */
  claimHandle(handle: string, kind: HandleClaimKind): Promise<Result<HandleProfile>>;
}
