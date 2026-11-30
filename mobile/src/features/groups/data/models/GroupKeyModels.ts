import {
  MemberDevice,
  WrappedGroupKey,
} from '@features/groups/domain/entities/GroupKeys';

const str = (v: unknown): string | null =>
  typeof v === 'string' && v.length > 0 ? v : null;

export const DeviceKeyModel = {
  fromRaw(uid: string, raw: Record<string, unknown> | undefined): MemberDevice | null {
    const keyId = str(raw?.keyId);
    const publicKey = str(raw?.publicKey);
    if (!keyId || !publicKey) return null;
    return { uid, keyId, publicKey };
  },
};

export const WrappedGroupKeyModel = {
  fromRaw(
    groupId: string,
    raw: Record<string, unknown> | undefined,
  ): WrappedGroupKey | null {
    const recipientUid = str(raw?.recipientUid);
    const recipientKeyId = str(raw?.recipientKeyId);
    const ephemeralPublicKey = str(raw?.ephemeralPublicKey);
    const wrappedKey = str(raw?.wrappedKey);
    const wrappedBy = str(raw?.wrappedBy);
    const keyVersion = raw?.keyVersion;
    if (
      !recipientUid ||
      !recipientKeyId ||
      !ephemeralPublicKey ||
      !wrappedKey ||
      !wrappedBy ||
      typeof keyVersion !== 'number'
    ) {
      return null;
    }
    return {
      groupId,
      keyVersion,
      recipientUid,
      recipientKeyId,
      ephemeralPublicKey,
      wrappedKey,
      wrappedBy,
    };
  },

  toRaw(key: WrappedGroupKey, createdAtMs: number): Record<string, unknown> {
    return {
      recipientUid: key.recipientUid,
      recipientKeyId: key.recipientKeyId,
      keyVersion: key.keyVersion,
      ephemeralPublicKey: key.ephemeralPublicKey,
      wrappedKey: key.wrappedKey,
      wrappedBy: key.wrappedBy,
      createdAtMs,
    };
  },
};
