import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { GoogleAuthProvider } from '@react-native-firebase/auth';
import { AppError, err, ok } from '@core/errors/AppError';
import { authConfig } from '@configs/auth';
import { ProviderCredentialSource } from './ProviderCredentialSource';

let configured = false;

export class GoogleCredentialSource implements ProviderCredentialSource {
  isAvailable(): boolean {
    return authConfig.googleWebClientId.length > 0;
  }

  async getCredential() {
    try {
      if (!configured) {
        // Only the ID token is needed; no Google APIs or email scope requested.
        GoogleSignin.configure({ webClientId: authConfig.googleWebClientId });
        configured = true;
      }
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      if (!isSuccessResponse(response)) {
        return err(new AppError('CANCELLED', 'Google sign-in was cancelled'));
      }
      const { idToken } = response.data;
      if (!idToken) {
        return err(new AppError('UNAUTHORIZED', 'Google returned no ID token'));
      }
      return ok(GoogleAuthProvider.credential(idToken));
    } catch (error) {
      if (isErrorWithCode(error) && error.code === statusCodes.IN_PROGRESS) {
        return err(new AppError('CANCELLED', 'Google sign-in already running'));
      }
      return err(new AppError('UNAUTHORIZED', 'Google sign-in failed', error));
    }
  }
}
