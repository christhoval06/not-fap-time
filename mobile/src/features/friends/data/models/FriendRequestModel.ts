import { FriendRequest } from '../../domain/entities/Friend';

export const FriendRequestModel = {
  fromRaw(id: string, data: Record<string, unknown>): FriendRequest | null {
    const { from, to, fromHandle } = data;
    return typeof from === 'string' &&
      typeof to === 'string' &&
      typeof fromHandle === 'string'
      ? { id, from, to, fromHandle }
      : null;
  },
  toDto(from: string, to: string, fromHandle: string) {
    return { from, to, fromHandle };
  },
};
