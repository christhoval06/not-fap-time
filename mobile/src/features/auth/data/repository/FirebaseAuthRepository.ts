import { getAuth } from '@react-native-firebase/auth';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';

/**
 * Returns the signed-in member's uid. It never creates an account: members
 * sign in with Apple or Google at the entry gate (see FirebaseSessionRepository).
 */
export class FirebaseAuthRepository implements AuthRepository {
  async ensureSignedIn(): Promise<Result<string>> {
    const user = getAuth().currentUser;
    if (!user || user.isAnonymous) {
      return err(new AppError('UNAUTHORIZED', 'Not signed in'));
    }
    return ok(user.uid);
  }
}
