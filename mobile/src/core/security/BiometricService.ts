import { NativeModules } from 'react-native';

export interface BiometricService {
  isAvailable(): Promise<boolean>;
  authenticate(reason: string): Promise<boolean>;
}

interface NativeBiometricModule {
  isAvailable(): Promise<boolean>;
  authenticate(reason: string): Promise<boolean>;
}

const nativeBiometric = NativeModules.BiometricAuthModule as
  | NativeBiometricModule
  | undefined;

export const biometricService: BiometricService = {
  async isAvailable(): Promise<boolean> {
    if (!nativeBiometric) {
      return false;
    }
    try {
      return await nativeBiometric.isAvailable();
    } catch {
      return false;
    }
  },

  async authenticate(reason: string): Promise<boolean> {
    if (!nativeBiometric) {
      return false;
    }
    try {
      return await nativeBiometric.authenticate(reason);
    } catch {
      return false;
    }
  },
};
