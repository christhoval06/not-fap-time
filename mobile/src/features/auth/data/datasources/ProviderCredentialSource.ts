import type { AuthCredential } from '@react-native-firebase/auth';
import { Result } from '@core/errors/AppError';

/** Runs a provider's native sign-in sheet and returns a Firebase credential. */
export interface ProviderCredentialSource {
  isAvailable(): boolean;
  getCredential(): Promise<Result<AuthCredential>>;
}
