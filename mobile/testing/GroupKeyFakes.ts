import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { Group } from '@features/groups/domain/entities/Group';
import {
  DeviceIdentity,
  memberKeyId,
  MemberDevice,
  WrappedGroupKey,
} from '@features/groups/domain/entities/GroupKeys';
import {
  DeviceKeyDirectory,
  GroupKeyVault,
  MemberKeyRepository,
} from '@features/groups/domain/repository/GroupKeyRepositories';
import { GroupRepository } from '@features/groups/domain/repository/GroupRepository';

export class FakeAuth implements AuthRepository {
  constructor(public uid: string) {}
  async ensureSignedIn(): Promise<Result<string>> {
    return ok(this.uid);
  }
}

export class InMemoryGroups implements GroupRepository {
  groups = new Map<string, Group>();
  constructor(private readonly auth: FakeAuth) {}

  async getMyGroups() {
    return ok([...this.groups.values()].filter((g) => g.memberIds.includes(this.auth.uid)));
  }
  async getGroup(groupId: string): Promise<Result<Group>> {
    const g = this.groups.get(groupId);
    return g ? ok(g) : err(new AppError('NOT_FOUND', 'Group not found'));
  }
  async createGroup(name: string, bootstrapKeyId: string): Promise<Result<Group>> {
    const g: Group = {
      id: `g${this.groups.size + 1}`,
      name,
      memberIds: [this.auth.uid],
      keyVersion: 1,
      keyBootstrapKeyId: bootstrapKeyId,
      createdAt: new Date(0),
    };
    this.groups.set(g.id, g);
    return ok(g);
  }
  claims: string[] = [];
  /** Mirrors the write-once transaction: first claimer wins. */
  async claimKeyBootstrap(groupId: string, keyId: string): Promise<Result<boolean>> {
    this.claims.push(keyId);
    const g = this.groups.get(groupId);
    if (!g) return ok(false);
    if (g.keyBootstrapKeyId === null) {
      g.keyBootstrapKeyId = keyId;
      return ok(true);
    }
    return ok(g.keyBootstrapKeyId === keyId);
  }
  /** A group created before key sharing: no claim, no keys anywhere. */
  addLegacyGroup(id: string, memberIds: string[]): void {
    this.groups.set(id, {
      id,
      name: 'Legacy',
      memberIds,
      keyVersion: 1,
      keyBootstrapKeyId: null,
      createdAt: new Date(0),
    });
  }
}

/**
 * Simulates a device's secure storage. "Wrapping" is modelled as tagging the
 * group key with the recipient keyId; unwrap fails if the tag doesn't match.
 */
export class FakeVault implements GroupKeyVault {
  keys = new Map<string, string>();
  constructor(public identity: DeviceIdentity) {}

  private k(groupId: string, v: number) {
    return `${groupId}:${v}`;
  }
  async getIdentity() {
    return ok(this.identity);
  }
  async hasGroupKey(groupId: string, v: number) {
    return ok(this.keys.has(this.k(groupId, v)));
  }
  async createGroupKey(groupId: string, v: number): Promise<Result<void>> {
    if (this.keys.has(this.k(groupId, v))) {
      return err(new AppError('ENCRYPTION_ERROR', 'exists'));
    }
    this.keys.set(this.k(groupId, v), `secret-${groupId}-${v}`);
    return ok(undefined);
  }
  async wrapGroupKey(groupId: string, v: number, recipientKeyId: string, _pub: string) {
    const key = this.keys.get(this.k(groupId, v));
    if (!key) return err(new AppError('ENCRYPTION_ERROR', 'missing'));
    return ok({ ephemeralPublicKey: 'eph', wrappedKey: `${recipientKeyId}|${key}` });
  }
  async unwrapGroupKey(
    groupId: string,
    v: number,
    material: { ephemeralPublicKey: string; wrappedKey: string },
  ): Promise<Result<void>> {
    const [to, key] = material.wrappedKey.split('|');
    if (to !== this.identity.keyId || !key) {
      return err(new AppError('ENCRYPTION_ERROR', 'bad wrap'));
    }
    this.keys.set(this.k(groupId, v), key);
    return ok(undefined);
  }
}

/** Shared "Firestore": device directory + memberKeys, with create-only semantics. */
export class InMemoryKeyStore implements DeviceKeyDirectory, MemberKeyRepository {
  devices: MemberDevice[] = [];
  wrapped = new Map<string, WrappedGroupKey>();
  deleted: string[] = [];

  async publishDevice(uid: string, identity: DeviceIdentity): Promise<Result<void>> {
    if (!this.devices.some((d) => d.uid === uid && d.keyId === identity.keyId)) {
      this.devices.push({ uid, keyId: identity.keyId, publicKey: identity.publicKey });
    }
    return ok(undefined);
  }
  async getDevices(uids: string[]) {
    return ok(this.devices.filter((d) => uids.includes(d.uid)));
  }
  async listWrappedKeys(groupId: string, keyVersion: number) {
    return ok(
      [...this.wrapped.values()].filter(
        (k) => k.groupId === groupId && k.keyVersion === keyVersion,
      ),
    );
  }
  async saveWrappedKeys(keys: WrappedGroupKey[]) {
    let n = 0;
    for (const k of keys) {
      const id = `${k.groupId}/${memberKeyId(k.recipientUid, k.recipientKeyId, k.keyVersion)}`;
      if (!this.wrapped.has(id)) {
        this.wrapped.set(id, k);
        n++;
      }
    }
    return ok(n);
  }
  async deleteWrappedKey(k: WrappedGroupKey): Promise<Result<void>> {
    const id = `${k.groupId}/${memberKeyId(k.recipientUid, k.recipientKeyId, k.keyVersion)}`;
    this.wrapped.delete(id);
    this.deleted.push(id);
    return ok(undefined);
  }
}

export const identity = (keyId: string): DeviceIdentity => ({
  keyId,
  publicKey: `pub-${keyId}`,
  hardwareBacked: true,
});
