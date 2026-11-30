import { AppError, err, ok, Result } from '@core/errors/AppError';
import {
  FriendRequestsRepository,
  FriendshipsRepository,
} from '../repository/FriendsRepository';

export interface SendFriendRequestOutcome {
  status: 'sent' | 'accepted' | 'pending';
  uid: string;
}

export class SendFriendRequestUseCase {
  constructor(
    private readonly requests: FriendRequestsRepository,
    private readonly friendships: Pick<FriendshipsRepository, 'getFriendIds'>,
  ) {}

  async execute(username: string): Promise<Result<SendFriendRequestOutcome>> {
    const key = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(key)) {
      return err(new AppError('VALIDATION_ERROR', 'Invalid username'));
    }
    const me = await this.requests.getMyUid();
    if (!me.ok) {
      return me;
    }
    const target = await this.requests.findUid(key);
    if (!target.ok) {
      return target;
    }
    if (!target.data) {
      return err(new AppError('NOT_FOUND', 'Username not found'));
    }
    const uid = target.data;
    if (uid === me.data) {
      return err(new AppError('VALIDATION_ERROR', 'Cannot add yourself'));
    }
    const [incoming, outgoing, friends] = await Promise.all([
      this.requests.getIncoming(),
      this.requests.getOutgoing(),
      this.friendships.getFriendIds(),
    ]);
    if (!incoming.ok) return incoming;
    if (!outgoing.ok) return outgoing;
    if (!friends.ok) return friends;

    if (friends.data.includes(uid)) {
      return err(new AppError('CONFLICT', 'Already friends'));
    }
    if (incoming.data.some(request => request.from === uid)) {
      const accepted = await this.requests.accept(uid);
      return accepted.ok ? ok({ status: 'accepted', uid }) : accepted;
    }
    if (outgoing.data.some(request => request.to === uid)) {
      return ok({ status: 'pending', uid });
    }
    const sent = await this.requests.send(uid);
    return sent.ok ? ok({ status: 'sent', uid }) : sent;
  }
}
