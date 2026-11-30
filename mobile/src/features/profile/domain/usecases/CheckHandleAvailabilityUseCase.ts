import { ok, Result } from '@core/errors/AppError';
import { findHandleProblem, HandleCheck } from '../entities/Handle';
import { HandleRepository } from '../repository/HandleRepository';

export class CheckHandleAvailabilityUseCase {
  constructor(private readonly repository: HandleRepository) {}

  async execute(rawHandle: string): Promise<Result<HandleCheck>> {
    const handle = rawHandle.trim();
    const problem = findHandleProblem(handle);
    if (problem) {
      return ok({ kind: 'invalid', problem });
    }

    const [owner, me] = await Promise.all([
      this.repository.getHandleOwner(handle),
      this.repository.getMyUid(),
    ]);
    if (!owner.ok) {
      return owner;
    }
    if (!me.ok) {
      return me;
    }
    if (owner.data === null) {
      return ok({ kind: 'available' });
    }
    return ok(owner.data === me.data ? { kind: 'current' } : { kind: 'taken' });
  }
}
