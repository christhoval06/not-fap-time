import { AppError, ErrorCode } from '@core/errors/AppError';

const KNOWN_CODES: [suffix: string, code: ErrorCode, message: string][] = [
  ['not-found', 'NOT_FOUND', 'Friend request no longer exists'],
  ['resource-exhausted', 'RATE_LIMITED', 'Friend limit reached'],
  ['permission-denied', 'UNAUTHORIZED', 'Friend action denied'],
  ['unauthenticated', 'UNAUTHORIZED', 'Sign-in required'],
  ['invalid-argument', 'VALIDATION_ERROR', 'Invalid friend action'],
];

export function translateFriendsError(error: unknown): AppError {
  const code = (error as { code?: unknown } | null)?.code;
  const match =
    typeof code === 'string'
      ? KNOWN_CODES.find(([suffix]) => code.endsWith(suffix))
      : undefined;
  return match
    ? new AppError(match[1], match[2], error)
    : new AppError('NETWORK_ERROR', 'Friends operation failed', error);
}
