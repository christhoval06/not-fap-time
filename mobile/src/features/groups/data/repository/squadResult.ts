import { err, ok } from '@core/errors/AppError';
import { SquadResult } from '../../domain/repository/SquadRepositories';
import { mapSquadError } from './mapSquadError';

export async function squadResult<T>(
  operation: () => Promise<T>,
): Promise<SquadResult<T>> {
  try {
    return ok(await operation());
  } catch (error) {
    return err(mapSquadError(error));
  }
}
