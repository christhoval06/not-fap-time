import { SquadListing } from '../entities/Squad';
import { SquadRequestsRepository } from '../repository/SquadRepositories';

export class ListPendingSquadRequests {
  constructor(
    private readonly requests: Pick<SquadRequestsRepository, 'pending'>,
  ) {}
  execute() {
    return this.requests.pending();
  }
}

export class ListIncomingSquadRequests {
  constructor(
    private readonly requests: Pick<SquadRequestsRepository, 'incoming'>,
  ) {}
  execute(groupId: string) {
    return this.requests.incoming(groupId);
  }
}

export class RequestSquadJoin {
  constructor(
    private readonly requests: Pick<SquadRequestsRepository, 'request'>,
  ) {}
  execute(listing: SquadListing) {
    return this.requests.request(listing.id, listing.ownerUid);
  }
}

export class CancelSquadRequest {
  constructor(
    private readonly requests: Pick<SquadRequestsRepository, 'cancel'>,
  ) {}
  execute(groupId: string) {
    return this.requests.cancel(groupId);
  }
}

export class DeclineSquadRequest {
  constructor(
    private readonly requests: Pick<SquadRequestsRepository, 'decline'>,
  ) {}
  execute(groupId: string, uid: string) {
    return this.requests.decline(groupId, uid);
  }
}

export class ApproveSquadRequest {
  constructor(
    private readonly requests: Pick<SquadRequestsRepository, 'approve'>,
  ) {}
  execute(groupId: string, uid: string) {
    return this.requests.approve(groupId, uid);
  }
}
