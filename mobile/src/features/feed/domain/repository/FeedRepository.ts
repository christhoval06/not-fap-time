import type { FeedComment, FeedPost, FeedSquad } from '../entities/FeedEntry';
import type { PostPayload } from '../entities/FeedPayload';

export interface FeedCursor {
  readonly token: unknown;
}

export interface FeedPostBatch {
  posts: FeedPost[];
  next?: FeedCursor;
}

export interface FeedPostRepository {
  listPosts(squad: FeedSquad, cursor?: FeedCursor): Promise<FeedPostBatch>;
  getPost(groupId: string, postId: string): Promise<FeedPost | null>;
  createPost(groupId: string, payload: Omit<PostPayload, 'v'>): Promise<void>;
  deletePost(groupId: string, postId: string): Promise<void>;
}

export interface FeedCommentRepository {
  listComments(squad: FeedSquad, postId: string): Promise<FeedComment[]>;
  createComment(groupId: string, postId: string, text: string): Promise<void>;
  deleteComment(
    groupId: string,
    postId: string,
    commentId: string,
  ): Promise<void>;
}

export interface FeedReactionRepository {
  setReaction(groupId: string, postId: string, reacted: boolean): Promise<void>;
}
