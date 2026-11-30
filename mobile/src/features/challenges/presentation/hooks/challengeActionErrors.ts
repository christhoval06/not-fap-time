import { ErrorCode } from '@core/errors/AppError';

const habitErrors = {
  CONFLICT: 'habitAlreadyDone',
  RATE_LIMITED: 'habitLimit',
  VALIDATION_ERROR: 'habitUnavailable',
  NOT_FOUND: 'habitMissing',
  UNAUTHORIZED: 'habitUnauthorized',
} as const;

export type ActionError =
  | 'joinWindow'
  | 'joinFailed'
  | 'leaveFailed'
  | 'habitFailed'
  | (typeof habitErrors)[keyof typeof habitErrors];

const habitErrorByCode: Partial<Record<ErrorCode, ActionError>> = habitErrors;

export function getHabitErrorKey(code: ErrorCode): ActionError {
  return habitErrorByCode[code] ?? 'habitFailed';
}
