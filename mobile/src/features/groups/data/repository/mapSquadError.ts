import { SquadError } from '../../domain/repository/SquadRepositories';

export function mapSquadError(error: unknown): SquadError {
  const failure = error as {
    code?: unknown;
    details?: { reason?: unknown };
  } | null;
  const code =
    typeof failure?.code === 'string'
      ? failure.code.split('/').pop()
      : undefined;
  const reason = failure?.details?.reason;
  switch (code) {
    case 'invalid-argument':
      return {
        kind:
          reason === 'description' ||
          reason === 'tags' ||
          reason === 'focusArea'
            ? reason
            : 'invalid',
      };
    case 'permission-denied':
    case 'unauthenticated':
      return { kind: 'forbidden' };
    case 'not-found':
      return {
        kind: reason === 'request-not-found' ? 'missingRequest' : 'missing',
      };
    case 'resource-exhausted':
      return { kind: 'full' };
    case 'failed-precondition':
      return { kind: reason === 'not-public' ? 'notPublic' : 'unavailable' };
    default:
      return { kind: 'unavailable' };
  }
}
