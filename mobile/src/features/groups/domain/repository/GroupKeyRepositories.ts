import { Result } from '@core/errors/AppError';
import {
  DeviceIdentity,
  MemberDevice,
  WrappedGroupKey,
} from '../entities/GroupKeys';

/**
 * On-device key operations (Secure Enclave / Android Keystore).
 * Raw group keys never cross this boundary.
 */
export interface GroupKeyVault {
  getIdentity(): Promise<Result<DeviceIdentity>>;
  hasGroupKey(groupId: string, keyVersion: number): Promise<Result<boolean>>;
  createGroupKey(groupId: string, keyVersion: number): Promise<Result<void>>;
  wrapGroupKey(
    groupId: string,
    keyVersion: number,
    recipientKeyId: string,
    recipientPublicKey: string,
  ): Promise<Result<{ ephemeralPublicKey: string; wrappedKey: string }>>;
  unwrapGroupKey(
    groupId: string,
    keyVersion: number,
    material: { ephemeralPublicKey: string; wrappedKey: string },
  ): Promise<Result<void>>;
}

/** Public-key directory: users/{uid}/devices/{keyId}. */
export interface DeviceKeyDirectory {
  publishDevice(uid: string, identity: DeviceIdentity): Promise<Result<void>>;
  getDevices(uids: string[]): Promise<Result<MemberDevice[]>>;
}

/** Wrapped group keys: groups/{groupId}/memberKeys/{uid}_{keyId}_v{n}. */
export interface MemberKeyRepository {
  listWrappedKeys(
    groupId: string,
    keyVersion: number,
  ): Promise<Result<WrappedGroupKey[]>>;
  /** Best effort; returns how many were written. Existing docs are skipped. */
  saveWrappedKeys(keys: WrappedGroupKey[]): Promise<Result<number>>;
  deleteWrappedKey(key: WrappedGroupKey): Promise<Result<void>>;
}
