import { getFunctions, httpsCallable } from '@react-native-firebase/functions';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import {
  GroupInvite,
  JoinedGroup,
} from '@features/groups/domain/entities/GroupInvite';
import { GroupInviteRepository } from '@features/groups/domain/repository/GroupInviteRepository';

interface CreateInviteResponse {
  code: string;
  groupId: string;
  expiresAtMs: number;
}

interface AcceptInviteResponse {
  groupId: string;
  groupName: string;
}

function translate(error: unknown, fallback: string): AppError {
  const code = (error as { code?: string } | null)?.code ?? '';
  if (code.endsWith('not-found') || code.endsWith('failed-precondition')) {
    return new AppError('NOT_FOUND', 'Invite is invalid or expired', error);
  }
  if (code.endsWith('permission-denied') || code.endsWith('unauthenticated')) {
    return new AppError('UNAUTHORIZED', 'Not allowed', error);
  }
  if (code.endsWith('resource-exhausted')) {
    return new AppError('VALIDATION_ERROR', 'Group is full', error);
  }
  return new AppError('NETWORK_ERROR', fallback, error);
}

export class FirebaseGroupInviteRepository implements GroupInviteRepository {
  constructor(private readonly authRepository: AuthRepository) {}

  async createInvite(groupId: string): Promise<Result<GroupInvite>> {
    const auth = await this.authRepository.ensureSignedIn();
    if (!auth.ok) return auth;
    try {
      const callable = httpsCallable<{ groupId: string }, CreateInviteResponse>(
        getFunctions(),
        'createGroupInvite',
      );
      const { data } = await callable({ groupId });
      return ok({
        code: data.code,
        groupId: data.groupId,
        expiresAt: new Date(data.expiresAtMs),
      });
    } catch (error) {
      return err(translate(error, 'Could not create invite'));
    }
  }

  async acceptInvite(code: string): Promise<Result<JoinedGroup>> {
    const auth = await this.authRepository.ensureSignedIn();
    if (!auth.ok) return auth;
    try {
      const callable = httpsCallable<{ code: string }, AcceptInviteResponse>(
        getFunctions(),
        'acceptGroupInvite',
      );
      const { data } = await callable({ code });
      return ok({ groupId: data.groupId, groupName: data.groupName });
    } catch (error) {
      return err(translate(error, 'Could not join group'));
    }
  }
}
