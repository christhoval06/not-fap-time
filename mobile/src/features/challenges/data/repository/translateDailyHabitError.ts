import { AppError, ErrorCode } from '@core/errors/AppError';

const callableErrors: ReadonlyArray<readonly [string, ErrorCode, string]> = [
  ['already-exists', 'CONFLICT', 'Habit already marked done today'],
  ['resource-exhausted', 'RATE_LIMITED', 'Daily habit points limit reached'],
  [
    'failed-precondition',
    'VALIDATION_ERROR',
    'Habit cannot be marked done today',
  ],
  ['invalid-argument', 'VALIDATION_ERROR', 'Invalid habit claim'],
  ['not-found', 'NOT_FOUND', 'Habit challenge not found'],
  ['unauthenticated', 'UNAUTHORIZED', 'Sign in to mark this habit done'],
  ['permission-denied', 'UNAUTHORIZED', 'Habit claim is not allowed'],
];

export function translateDailyHabitError(error: unknown): AppError {
  const code = (error as { code?: unknown } | null)?.code;
  const match =
    typeof code === 'string'
      ? callableErrors.find(([suffix]) => code.endsWith(suffix))
      : undefined;
  return match
    ? new AppError(match[1], match[2], error)
    : new AppError('NETWORK_ERROR', 'Could not mark habit done', error);
}
