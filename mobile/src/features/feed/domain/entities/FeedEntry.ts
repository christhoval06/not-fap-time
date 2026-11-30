import type { CommentPayload, PostPayload } from './FeedPayload';

export const FEED_PAGE_SIZE = 20;

export interface FeedSquad {
  id: string;
  name: string;
  createdBy?: string | null;
}

export interface FeedAuthor {
  handle?: string;
  avatar?: {
    iconId:
      | 'shield'
      | 'flame'
      | 'mountain'
      | 'moon'
      | 'zap'
      | 'tree'
      | 'compass'
      | 'anchor'
      | 'bird'
      | 'target';
    toneId: 'streak' | 'primary' | 'milestone' | 'reset' | 'neutral';
  };
}

export type FeedContent<T> =
  | { status: 'ready'; payload: T }
  | { status: 'waitingForKey' | 'unreadable' };

interface FeedEntry {
  id: string;
  authorId: string;
  author?: FeedAuthor;
  createdAt: Date;
  sortNanos?: number;
  canDelete: boolean;
}

export interface FeedPost extends FeedEntry {
  squad: FeedSquad;
  content: FeedContent<PostPayload>;
  reactionCount: number;
  reacted: boolean;
  commentCount: number;
}

export interface FeedComment extends FeedEntry {
  content: FeedContent<CommentPayload>;
}

export function canDeleteFeedEntry(
  uid: string,
  authorId: string,
  ownerId?: string | null,
): boolean {
  return !!uid && (uid === authorId || uid === ownerId);
}

export function optimisticReaction(post: FeedPost): FeedPost {
  return {
    ...post,
    reacted: !post.reacted,
    reactionCount: Math.max(0, post.reactionCount + (post.reacted ? -1 : 1)),
  };
}

export function feedPostKey(post: FeedPost): string {
  return post.squad.id + '/' + post.id;
}
