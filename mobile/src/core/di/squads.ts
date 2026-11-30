import type { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { FirebaseSquadActionsDataSource } from '@features/groups/data/datasources/FirebaseSquadActionsDataSource';
import { FirestoreSquadDirectoryDataSource } from '@features/groups/data/datasources/FirestoreSquadDirectoryDataSource';
import { FirestoreSquadRequestsDataSource } from '@features/groups/data/datasources/FirestoreSquadRequestsDataSource';
import { FirebaseSquadDirectoryRepository } from '@features/groups/data/repository/FirebaseSquadDirectoryRepository';
import { FirebaseSquadManagementRepository } from '@features/groups/data/repository/FirebaseSquadManagementRepository';
import { FirebaseSquadRequestsRepository } from '@features/groups/data/repository/FirebaseSquadRequestsRepository';
import {
  BrowseSquads,
  GetSquadAvatars,
  GetSquadListing,
  GetSquadStats,
  RankSquads,
} from '@features/groups/domain/usecases/SquadDirectoryUseCases';
import {
  PublishSquad,
  SetSquadSprint,
  UnpublishSquad,
} from '@features/groups/domain/usecases/SquadManagementUseCases';
import {
  ApproveSquadRequest,
  CancelSquadRequest,
  DeclineSquadRequest,
  ListIncomingSquadRequests,
  ListPendingSquadRequests,
  RequestSquadJoin,
} from '@features/groups/domain/usecases/SquadRequestUseCases';
import type { PublicHandleProvider } from '@features/leaderboard/domain/repository/PublicHandleProvider';

export function buildSquadDependencies(
  auth: AuthRepository,
  handles: PublicHandleProvider,
) {
  const directory = new FirebaseSquadDirectoryRepository(
    new FirestoreSquadDirectoryDataSource(),
  );
  const actions = new FirebaseSquadActionsDataSource();
  const requests = new FirebaseSquadRequestsRepository(
    auth,
    handles,
    new FirestoreSquadRequestsDataSource(),
    actions,
  );
  const management = new FirebaseSquadManagementRepository(actions);
  return {
    browse: new BrowseSquads(directory),
    rank: new RankSquads(directory),
    listing: new GetSquadListing(directory),
    stats: new GetSquadStats(directory),
    avatars: new GetSquadAvatars(directory),
    pending: new ListPendingSquadRequests(requests),
    incoming: new ListIncomingSquadRequests(requests),
    request: new RequestSquadJoin(requests),
    cancel: new CancelSquadRequest(requests),
    approve: new ApproveSquadRequest(requests),
    decline: new DeclineSquadRequest(requests),
    publish: new PublishSquad(management),
    unpublish: new UnpublishSquad(management),
    setSprint: new SetSquadSprint(management),
  };
}
