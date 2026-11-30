import { NativeModules } from 'react-native';
import { AppError, err, ok, Result } from '@core/errors/AppError';

/** keyVersion 0 = legacy device-local key from before group key sharing. */
export const LEGACY_KEY_VERSION = 0;

export interface DeviceIdentityKey {
  /** hex(SHA-256(SPKI DER))[0..32] */
  keyId: string;
  /** base64 SPKI DER, P-256 */
  publicKey: string;
  hardwareBacked: boolean;
}

export interface WrappedKeyMaterial {
  ephemeralPublicKey: string;
  wrappedKey: string;
}

/** Message encryption with an already-present group key. */
export interface E2ECryptoService {
  encrypt(
    groupId: string,
    keyVersion: number,
    plaintext: string,
  ): Promise<Result<string>>;
  decrypt(
    groupId: string,
    keyVersion: number,
    payloadBase64: string,
  ): Promise<Result<string>>;
}

/**
 * Device identity + group key lifecycle. Raw key material never leaves native code;
 * structurally satisfies `GroupKeyVault` in the groups domain.
 */
export interface GroupKeyCryptoService {
  getIdentity(): Promise<Result<DeviceIdentityKey>>;
  hasGroupKey(groupId: string, keyVersion: number): Promise<Result<boolean>>;
  createGroupKey(groupId: string, keyVersion: number): Promise<Result<void>>;
  wrapGroupKey(
    groupId: string,
    keyVersion: number,
    recipientKeyId: string,
    recipientPublicKey: string,
  ): Promise<Result<WrappedKeyMaterial>>;
  unwrapGroupKey(
    groupId: string,
    keyVersion: number,
    material: WrappedKeyMaterial,
  ): Promise<Result<void>>;
}

interface NativeSecureCrypto {
  getIdentity(): Promise<DeviceIdentityKey>;
  hasGroupKey(groupId: string, keyVersion: number): Promise<boolean>;
  createGroupKey(groupId: string, keyVersion: number): Promise<void>;
  wrapGroupKey(
    groupId: string,
    keyVersion: number,
    recipientKeyId: string,
    recipientPublicKey: string,
  ): Promise<WrappedKeyMaterial>;
  unwrapGroupKey(
    groupId: string,
    keyVersion: number,
    ephemeralPublicKey: string,
    wrappedKey: string,
  ): Promise<void>;
  encryptMessage(
    groupId: string,
    keyVersion: number,
    plaintext: string,
  ): Promise<string>;
  decryptMessage(
    groupId: string,
    keyVersion: number,
    payloadBase64: string,
  ): Promise<string>;
}

const nativeCrypto = NativeModules.SecureCryptoModule as
  | NativeSecureCrypto
  | undefined;

export class NativeE2ECryptoService
  implements E2ECryptoService, GroupKeyCryptoService
{
  constructor(private readonly native: NativeSecureCrypto | undefined = nativeCrypto) {}

  encrypt(groupId: string, keyVersion: number, plaintext: string) {
    return this.call('Failed to encrypt message', (m) =>
      m.encryptMessage(groupId, keyVersion, plaintext),
    );
  }

  decrypt(groupId: string, keyVersion: number, payloadBase64: string) {
    return this.call('Unable to decrypt message', (m) =>
      m.decryptMessage(groupId, keyVersion, payloadBase64),
    );
  }

  getIdentity() {
    return this.call('Could not load device identity key', (m) =>
      m.getIdentity(),
    );
  }

  hasGroupKey(groupId: string, keyVersion: number) {
    return this.call('Could not read group key', (m) =>
      m.hasGroupKey(groupId, keyVersion),
    );
  }

  createGroupKey(groupId: string, keyVersion: number) {
    return this.call('Could not create group key', (m) =>
      m.createGroupKey(groupId, keyVersion),
    );
  }

  wrapGroupKey(
    groupId: string,
    keyVersion: number,
    recipientKeyId: string,
    recipientPublicKey: string,
  ) {
    return this.call('Could not wrap group key', (m) =>
      m.wrapGroupKey(groupId, keyVersion, recipientKeyId, recipientPublicKey),
    );
  }

  unwrapGroupKey(
    groupId: string,
    keyVersion: number,
    material: WrappedKeyMaterial,
  ) {
    return this.call('Could not unwrap group key', (m) =>
      m.unwrapGroupKey(
        groupId,
        keyVersion,
        material.ephemeralPublicKey,
        material.wrappedKey,
      ),
    );
  }

  private async call<T>(
    failureMessage: string,
    fn: (m: NativeSecureCrypto) => Promise<T>,
  ): Promise<Result<T>> {
    if (!this.native) {
      return err(
        new AppError(
          'ENCRYPTION_ERROR',
          'SecureCryptoModule is not linked. Rebuild the native app.',
        ),
      );
    }
    try {
      return ok(await fn(this.native));
    } catch (error) {
      return err(new AppError('ENCRYPTION_ERROR', failureMessage, error));
    }
  }
}
