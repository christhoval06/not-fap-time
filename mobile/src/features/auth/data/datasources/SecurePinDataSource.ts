import { NativeModules } from 'react-native';

/** Keychain (iOS) / Keystore (Android) storage for the app-lock PIN. */
export interface SecurePinDataSource {
  readonly available: boolean;
  /** Resolves null when no PIN has been stored yet. */
  read(): Promise<string | null>;
  write(pin: string): Promise<void>;
}

interface NativeAppPinStore {
  getPin(): Promise<string | null>;
  setPin(pin: string): Promise<null>;
}

export class NativeSecurePinDataSource implements SecurePinDataSource {
  constructor(
    private readonly native: NativeAppPinStore | undefined = NativeModules.AppPinStore as
      | NativeAppPinStore
      | undefined,
  ) {}

  get available(): boolean {
    return Boolean(this.native);
  }

  async read(): Promise<string | null> {
    if (!this.native) {
      return null;
    }
    return this.native.getPin();
  }

  async write(pin: string): Promise<void> {
    if (!this.native) {
      throw new Error('AppPinStore is not linked. Rebuild the native app.');
    }
    await this.native.setPin(pin);
  }
}
