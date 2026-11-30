import type { FeedAuthor, FeedSquad } from '../../domain/entities/FeedEntry';
import type { FeedCursor } from '../../domain/repository/FeedRepository';

export interface EncryptedFeedWrite {
  authorId: string;
  ciphertext: string;
  keyVersion: number;
}

export interface FeedSnapshot extends EncryptedFeedWrite {
  id: string;
  createdAt: Date;
  sortNanos: number;
  reactionCount?: number;
  commentCount?: number;
}

export interface FeedDataSource {
  group(
    groupId: string,
    fromServer?: boolean,
  ): Promise<(FeedSquad & { keyVersion: number }) | null>;
  posts(
    groupId: string,
    cursor?: FeedCursor,
  ): Promise<{ rows: FeedSnapshot[]; next?: FeedCursor }>;
  post(groupId: string, postId: string): Promise<FeedSnapshot | null>;
  comments(groupId: string, postId: string): Promise<FeedSnapshot[]>;
  author(uid: string): Promise<FeedAuthor | undefined>;
  create(
    groupId: string,
    fields: EncryptedFeedWrite,
    postId?: string,
  ): Promise<void>;
  remove(groupId: string, postId: string, commentId?: string): Promise<void>;
  hasReaction(
    groupId: string,
    postId: string,
    uid: string,
    fromServer?: boolean,
  ): Promise<boolean>;
  writeReaction(
    groupId: string,
    postId: string,
    uid: string,
    reacted: boolean,
  ): Promise<void>;
}
