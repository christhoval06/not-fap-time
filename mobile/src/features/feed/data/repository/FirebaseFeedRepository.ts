import { AppError } from '@core/errors/AppError';
import {
  canDeleteFeedEntry,
  type FeedAuthor,
  type FeedContent,
  type FeedSquad,
} from '../../domain/entities/FeedEntry';
import {
  encodePost,
  parsePost,
  encodeComment,
  parseComment,
  type PostPayload,
} from '../../domain/entities/FeedPayload';
import type { FeedCrypto } from '../../domain/repository/FeedCrypto';
import type {
  FeedCommentRepository,
  FeedCursor,
  FeedPostRepository,
  FeedReactionRepository,
} from '../../domain/repository/FeedRepository';
import type {
  FeedDataSource,
  FeedSnapshot,
} from '../datasources/FeedDataSource';

export class FirebaseFeedRepository
  implements FeedPostRepository, FeedCommentRepository, FeedReactionRepository
{
  constructor(
    private readonly source: FeedDataSource,
    private readonly getUid: () => Promise<string>,
    private readonly crypto: FeedCrypto,
  ) {}

  async listPosts(squad: FeedSquad, cursor?: FeedCursor) {
    const uid = await this.getUid();
    const { rows, next } = await this.source.posts(squad.id, cursor);
    const authors = this.authorLookup();
    const posts = await Promise.all(
      rows.map(row => this.mapPost(row, squad, uid, authors)),
    );
    return { posts, next };
  }

  async getPost(groupId: string, postId: string) {
    const uid = await this.getUid();
    const [squad, row] = await Promise.all([
      this.source.group(groupId),
      this.source.post(groupId, postId),
    ]);
    return squad && row
      ? this.mapPost(row, squad, uid, this.authorLookup())
      : null;
  }

  async listComments(squad: FeedSquad, postId: string) {
    const uid = await this.getUid();
    const rows = await this.source.comments(squad.id, postId);
    const authors = this.authorLookup();
    return Promise.all(
      rows.map(async row => ({
        ...this.entryFields(row, squad, uid),
        author: await authors(row.authorId),
        content: await this.readContent(squad.id, row, parseComment),
      })),
    );
  }

  createPost(groupId: string, payload: Omit<PostPayload, 'v'>) {
    return this.write(groupId, encodePost(payload), 204800);
  }

  createComment(groupId: string, postId: string, text: string) {
    return this.write(groupId, encodeComment(text), 8192, postId);
  }

  async deletePost(groupId: string, postId: string) {
    await this.getUid();
    await this.source.remove(groupId, postId);
  }

  async deleteComment(groupId: string, postId: string, commentId: string) {
    await this.getUid();
    await this.source.remove(groupId, postId, commentId);
  }

  async setReaction(groupId: string, postId: string, reacted: boolean) {
    const uid = await this.getUid();
    try {
      await this.source.writeReaction(groupId, postId, uid, reacted);
    } catch {
      // Another device may have already made this change. The rules allow
      // creating a reaction but reject setDoc on an existing one.
      const actual = await this.source
        .hasReaction(groupId, postId, uid, true)
        .catch(() => null);
      if (actual !== reacted)
        throw new AppError('NETWORK_ERROR', 'Unable to change reaction');
    }
  }

  private async write(
    groupId: string,
    plaintext: string,
    limit: number,
    postId?: string,
  ) {
    const uid = await this.getUid();
    const group = await this.source.group(groupId, true);
    const keyVersion = group?.keyVersion ?? -1;
    if (!Number.isSafeInteger(keyVersion) || keyVersion < 1) {
      throw new AppError('ENCRYPTION_ERROR', 'Squad key unavailable');
    }
    const encrypted = await this.crypto.encrypt(groupId, keyVersion, plaintext);
    if (!encrypted.ok)
      throw new AppError('ENCRYPTION_ERROR', 'Squad key unavailable');
    if (!encrypted.data || encrypted.data.length > limit) {
      throw new AppError('VALIDATION_ERROR', 'Invalid ciphertext size');
    }
    await this.source.create(
      groupId,
      { authorId: uid, ciphertext: encrypted.data, keyVersion },
      postId,
    );
  }

  private async readContent<T>(
    groupId: string,
    row: FeedSnapshot,
    parse: (value: string) => T | null,
  ): Promise<FeedContent<T>> {
    if (
      !row.ciphertext ||
      !Number.isSafeInteger(row.keyVersion) ||
      row.keyVersion < 1
    )
      return { status: 'unreadable' };
    const decrypted = await this.crypto.decrypt(
      groupId,
      row.keyVersion,
      row.ciphertext,
    );
    if (!decrypted.ok) return { status: 'waitingForKey' };
    const payload = parse(decrypted.data);
    return payload ? { status: 'ready', payload } : { status: 'unreadable' };
  }

  private authorLookup() {
    const authors = new Map<string, Promise<FeedAuthor | undefined>>();
    return (uid: string) => {
      if (!authors.has(uid) && uid)
        authors.set(
          uid,
          this.source.author(uid).catch(() => undefined),
        );
      return authors.get(uid);
    };
  }

  private entryFields(row: FeedSnapshot, squad: FeedSquad, uid: string) {
    return {
      id: row.id,
      authorId: row.authorId,
      createdAt: row.createdAt,
      sortNanos: row.sortNanos,
      canDelete: canDeleteFeedEntry(uid, row.authorId, squad.createdBy),
    };
  }

  private async mapPost(
    row: FeedSnapshot,
    squad: FeedSquad,
    uid: string,
    author: ReturnType<FirebaseFeedRepository['authorLookup']>,
  ) {
    const [profile, content, reacted] = await Promise.all([
      author(row.authorId),
      this.readContent(squad.id, row, parsePost),
      this.source.hasReaction(squad.id, row.id, uid),
    ]);
    return {
      ...this.entryFields(row, squad, uid),
      squad,
      author: profile,
      content,
      reacted,
      reactionCount: row.reactionCount ?? 0,
      commentCount: row.commentCount ?? 0,
    };
  }
}
