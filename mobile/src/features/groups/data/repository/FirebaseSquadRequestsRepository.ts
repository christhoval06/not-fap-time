import { err } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { buildAnonymousHandle } from '@features/leaderboard/domain/entities/AnonymousHandle';
import { PublicHandleProvider } from '@features/leaderboard/domain/repository/PublicHandleProvider';
import {
  SquadRequestsRepository,
  SquadResult,
} from '../../domain/repository/SquadRepositories';
import {
  SquadActionsDataSource,
  SquadDocument,
  SquadRequestsDataSource,
} from '../datasources/SquadDataSource';
import { SquadJoinRequestModel } from '../models/SquadModels';
import { squadResult } from './squadResult';

const parse = (docs: SquadDocument[]) =>
  docs
    .map(doc => SquadJoinRequestModel.toEntity(doc.data))
    .filter(item => item !== null);

export class FirebaseSquadRequestsRepository
  implements SquadRequestsRepository
{
  constructor(
    private readonly auth: AuthRepository,
    private readonly handles: PublicHandleProvider,
    private readonly source: SquadRequestsDataSource,
    private readonly actions: Pick<SquadActionsDataSource, 'approve'>,
  ) {}

  private async signedIn<T>(
    operation: (uid: string) => Promise<T>,
  ): Promise<SquadResult<T>> {
    const auth = await this.auth.ensureSignedIn();
    if (!auth.ok)
      return err({
        kind: auth.error.code === 'UNAUTHORIZED' ? 'forbidden' : 'unavailable',
      });
    return squadResult(() => operation(auth.data));
  }

  pending() {
    return this.signedIn(async uid => parse(await this.source.pending(uid)));
  }

  incoming(groupId: string) {
    return this.signedIn(async uid =>
      parse(await this.source.incoming(uid)).filter(
        request => request.groupId === groupId,
      ),
    );
  }

  async request(groupId: string, ownerUid: string) {
    return this.signedIn(async uid => {
      const handle = await this.handles.getMyHandle();
      if (!handle.ok) throw handle.error;
      await this.source.request({
        groupId,
        uid,
        ownerUid,
        handle: handle.data ?? buildAnonymousHandle(uid),
      });
    });
  }

  cancel(groupId: string) {
    return this.signedIn(uid => this.source.remove(groupId, uid));
  }

  decline(groupId: string, uid: string) {
    return squadResult(() => this.source.remove(groupId, uid));
  }

  approve(groupId: string, uid: string) {
    return squadResult(() => this.actions.approve(groupId, uid));
  }
}
