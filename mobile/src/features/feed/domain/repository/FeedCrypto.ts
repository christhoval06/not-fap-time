import type { Result } from '@core/errors/AppError';

export interface FeedCrypto {
  encrypt(
    groupId: string,
    keyVersion: number,
    plaintext: string,
  ): Promise<Result<string>>;
  decrypt(
    groupId: string,
    keyVersion: number,
    ciphertext: string,
  ): Promise<Result<string>>;
}
