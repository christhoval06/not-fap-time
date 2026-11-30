import { ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import {
  GroupKeyStatus,
  memberKeyId,
  WrappedGroupKey,
} from '../entities/GroupKeys';
import {
  DeviceKeyDirectory,
  GroupKeyVault,
  MemberKeyRepository,
} from '../repository/GroupKeyRepositories';
import { GroupRepository } from '../repository/GroupRepository';

/**
 * Converges the current group key across all member devices:
 *  1. Publish this device's public key.
 *  2. If this device lacks the current group key, unwrap the copy addressed to it.
 *  3. If this device holds the key, wrap it for every member device still missing one.
 *
 * Any member holding the key can distribute it, so new members and new devices
 * receive it as soon as any online member syncs.
 */
export class SyncGroupKeysUseCase {
  constructor(
    private readonly auth: AuthRepository,
    private readonly groups: GroupRepository,
    private readonly vault: GroupKeyVault,
    private readonly directory: DeviceKeyDirectory,
    private readonly memberKeys: MemberKeyRepository,
  ) {}

  async execute(groupId: string): Promise<Result<GroupKeyStatus>> {
    const uidResult = await this.auth.ensureSignedIn();
    if (!uidResult.ok) return uidResult;
    const uid = uidResult.data;

    const identityResult = await this.vault.getIdentity();
    if (!identityResult.ok) return identityResult;
    const identity = identityResult.data;

    const published = await this.directory.publishDevice(uid, identity);
    if (!published.ok) return published;

    const groupResult = await this.groups.getGroup(groupId);
    if (!groupResult.ok) return groupResult;
    const { keyVersion, memberIds } = groupResult.data;

    const wrappedResult = await this.memberKeys.listWrappedKeys(
      groupId,
      keyVersion,
    );
    if (!wrappedResult.ok) return wrappedResult;
    const wrapped = wrappedResult.data;

    const hasKey = await this.vault.hasGroupKey(groupId, keyVersion);
    if (!hasKey.ok) return hasKey;

    if (!hasKey.data) {
      const mine = wrapped.find(
        (k) =>
          k.recipientUid === uid &&
          k.recipientKeyId === identity.keyId &&
          memberIds.includes(k.wrappedBy),
      );

      if (mine) {
        const unwrapped = await this.vault.unwrapGroupKey(groupId, keyVersion, mine);
        if (!unwrapped.ok) {
          // Corrupt or forged copy: remove it so another member can re-wrap.
          await this.memberKeys.deleteWrappedKey(mine);
          return ok('awaiting_key');
        }
      } else {
        const bootstrapped = await this.tryBootstrap(
          groupResult.data.keyBootstrapKeyId,
          groupId,
          keyVersion,
          identity.keyId,
          wrapped.length,
        );
        if (!bootstrapped) return ok('awaiting_key');
      }
    }

    await this.distribute(groupId, keyVersion, memberIds, uid, wrapped);
    return ok('ready');
  }

  /**
   * Generates the initial group key when nobody has one yet: groups created
   * before key sharing, or a new group whose creator device crashed before
   * distributing. Only the device holding the one-time claim may generate, so
   * two devices can never create divergent keys.
   */
  private async tryBootstrap(
    currentClaim: string | null,
    groupId: string,
    keyVersion: number,
    myKeyId: string,
    wrappedCount: number,
  ): Promise<boolean> {
    // Someone already distributed a key: wait for a copy instead of forking.
    if (wrappedCount > 0) return false;
    // Only the very first key version is bootstrapped; rotations are separate.
    if (keyVersion !== 1) return false;
    if (currentClaim !== null && currentClaim !== myKeyId) return false;

    if (currentClaim === null) {
      const claim = await this.groups.claimKeyBootstrap(groupId, myKeyId);
      if (!claim.ok || !claim.data) return false;
    }

    const created = await this.vault.createGroupKey(groupId, keyVersion);
    return created.ok;
  }

  /** Best effort: failures here never block this device from chatting. */
  private async distribute(
    groupId: string,
    keyVersion: number,
    memberIds: string[],
    uid: string,
    existing: WrappedGroupKey[],
  ): Promise<void> {
    const devicesResult = await this.directory.getDevices(memberIds);
    if (!devicesResult.ok) return;

    const existingIds = new Set(
      existing.map((k) => memberKeyId(k.recipientUid, k.recipientKeyId, k.keyVersion)),
    );
    const missing = devicesResult.data.filter(
      (d) => !existingIds.has(memberKeyId(d.uid, d.keyId, keyVersion)),
    );

    const toSave: WrappedGroupKey[] = [];
    for (const device of missing) {
      const material = await this.vault.wrapGroupKey(
        groupId,
        keyVersion,
        device.keyId,
        device.publicKey,
      );
      if (!material.ok) continue;
      toSave.push({
        groupId,
        keyVersion,
        recipientUid: device.uid,
        recipientKeyId: device.keyId,
        ephemeralPublicKey: material.data.ephemeralPublicKey,
        wrappedKey: material.data.wrappedKey,
        wrappedBy: uid,
      });
    }

    if (toSave.length > 0) {
      await this.memberKeys.saveWrappedKeys(toSave);
    }
  }
}
