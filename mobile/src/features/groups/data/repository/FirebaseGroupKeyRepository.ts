import { Platform } from 'react-native';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  where,
} from '@react-native-firebase/firestore';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import {
  DeviceIdentity,
  memberKeyId,
  MemberDevice,
  WrappedGroupKey,
} from '@features/groups/domain/entities/GroupKeys';
import {
  DeviceKeyDirectory,
  MemberKeyRepository,
} from '@features/groups/domain/repository/GroupKeyRepositories';
import { DeviceKeyModel, WrappedGroupKeyModel } from '../models/GroupKeyModels';

/** Implements both the public-key directory and wrapped memberKeys storage. */
export class FirebaseGroupKeyRepository
  implements DeviceKeyDirectory, MemberKeyRepository
{
  /** Avoids rewriting the same device doc on every sync. */
  private publishedFor: string | null = null;

  async publishDevice(uid: string, identity: DeviceIdentity): Promise<Result<void>> {
    const cacheKey = `${uid}:${identity.keyId}`;
    if (this.publishedFor === cacheKey) return ok(undefined);
    try {
      await setDoc(doc(getFirestore(), 'users', uid, 'devices', identity.keyId), {
        keyId: identity.keyId,
        publicKey: identity.publicKey,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        hardwareBacked: identity.hardwareBacked,
        createdAtMs: Date.now(),
      });
      this.publishedFor = cacheKey;
      return ok(undefined);
    } catch (error) {
      return err(new AppError('NETWORK_ERROR', 'Could not publish device key', error));
    }
  }

  async getDevices(uids: string[]): Promise<Result<MemberDevice[]>> {
    try {
      const db = getFirestore();
      const perUser = await Promise.all(
        uids.map(async (uid) => {
          const snap = await getDocs(collection(db, 'users', uid, 'devices'));
          return snap.docs
            .map((d) => {
              const device = DeviceKeyModel.fromRaw(uid, d.data());
              // Doc id must match the advertised keyId (native code re-checks keyId vs key).
              return device && device.keyId === d.id ? device : null;
            })
            .filter((d): d is MemberDevice => d !== null);
        }),
      );
      return ok(perUser.flat());
    } catch (error) {
      return err(new AppError('NETWORK_ERROR', 'Could not load member devices', error));
    }
  }

  async listWrappedKeys(
    groupId: string,
    keyVersion: number,
  ): Promise<Result<WrappedGroupKey[]>> {
    try {
      const snap = await getDocs(
        query(
          collection(getFirestore(), 'groups', groupId, 'memberKeys'),
          where('keyVersion', '==', keyVersion),
        ),
      );
      const keys = snap.docs
        .map((d) => WrappedGroupKeyModel.fromRaw(groupId, d.data()))
        .filter((k): k is WrappedGroupKey => k !== null);
      return ok(keys);
    } catch (error) {
      return err(new AppError('NETWORK_ERROR', 'Could not load group keys', error));
    }
  }

  async saveWrappedKeys(keys: WrappedGroupKey[]): Promise<Result<number>> {
    const db = getFirestore();
    const now = Date.now();
    // Individual writes: rules make memberKeys create-only, so a doc another member
    // already wrote is rejected without failing the rest.
    const results = await Promise.allSettled(
      keys.map((k) =>
        setDoc(
          doc(
            db,
            'groups',
            k.groupId,
            'memberKeys',
            memberKeyId(k.recipientUid, k.recipientKeyId, k.keyVersion),
          ),
          WrappedGroupKeyModel.toRaw(k, now),
        ),
      ),
    );
    return ok(results.filter((r) => r.status === 'fulfilled').length);
  }

  async deleteWrappedKey(key: WrappedGroupKey): Promise<Result<void>> {
    try {
      await deleteDoc(
        doc(
          getFirestore(),
          'groups',
          key.groupId,
          'memberKeys',
          memberKeyId(key.recipientUid, key.recipientKeyId, key.keyVersion),
        ),
      );
      return ok(undefined);
    } catch (error) {
      return err(new AppError('NETWORK_ERROR', 'Could not delete group key', error));
    }
  }
}
