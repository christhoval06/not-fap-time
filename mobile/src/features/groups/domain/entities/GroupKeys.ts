/** This device's public identity (private half lives in Secure Enclave / Keystore). */
export interface DeviceIdentity {
  keyId: string;
  publicKey: string;
  hardwareBacked: boolean;
}

/** A published device public key belonging to a user. */
export interface MemberDevice {
  uid: string;
  keyId: string;
  publicKey: string;
}

/** A group key wrapped (ECDH + HKDF + AES-GCM) for one recipient device. */
export interface WrappedGroupKey {
  groupId: string;
  keyVersion: number;
  recipientUid: string;
  recipientKeyId: string;
  ephemeralPublicKey: string;
  wrappedKey: string;
  wrappedBy: string;
}

export type GroupKeyStatus = 'ready' | 'awaiting_key';

export const memberKeyId = (
  recipientUid: string,
  recipientKeyId: string,
  keyVersion: number,
): string => `${recipientUid}_${recipientKeyId}_v${keyVersion}`;
