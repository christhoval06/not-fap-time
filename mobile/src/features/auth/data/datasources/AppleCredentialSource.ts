import { Platform } from 'react-native';
import { appleAuth } from '@invertase/react-native-apple-authentication';
import { AppleAuthProvider } from '@react-native-firebase/auth';
import { AppError, err, ok } from '@core/errors/AppError';
import { ProviderCredentialSource } from './ProviderCredentialSource';

export class AppleCredentialSource implements ProviderCredentialSource {
  isAvailable(): boolean {
    return Platform.OS === 'ios' && appleAuth.isSupported;
  }

  async getCredential() {
    try {
      // No name/email scopes: the account stays anonymous to the app.
      const response = await appleAuth.performRequest({
        requestedOperation: appleAuth.Operation.LOGIN,
        requestedScopes: [],
      });
      if (!response.identityToken) {
        return err(new AppError('UNAUTHORIZED', 'Apple returned no identity token'));
      }
      return ok(
        AppleAuthProvider.credential(response.identityToken, response.nonce),
      );
    } catch (error) {
      if ((error as { code?: string })?.code === appleAuth.Error.CANCELED) {
        return err(new AppError('CANCELLED', 'Apple sign-in was cancelled'));
      }
      return err(new AppError('UNAUTHORIZED', 'Apple sign-in failed', error));
    }
  }
}
