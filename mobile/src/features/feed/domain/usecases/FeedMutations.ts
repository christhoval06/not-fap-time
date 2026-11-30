import { AppError } from '@core/errors/AppError';
import {
  optimisticReaction,
  type FeedPost,
  type FeedComment,
} from '../entities/FeedEntry';
import type {
  FeedCommentRepository,
  FeedPostRepository,
  FeedReactionRepository,
} from '../repository/FeedRepository';

export async function toggleFeedReaction(
  repo: FeedReactionRepository,
  post: FeedPost,
  update: (post: FeedPost) => void,
): Promise<void> {
  const optimistic = optimisticReaction(post);
  update(optimistic);
  try {
    await repo.setReaction(post.squad.id, post.id, optimistic.reacted);
  } catch (error) {
    update(post);
    throw error;
  }
}

function assertCanDelete(entry: { canDelete: boolean }) {
  if (!entry.canDelete)
    throw new AppError('UNAUTHORIZED', 'Cannot delete feed entry');
}

export async function removeFeedEntry(
  repo: Pick<FeedPostRepository, 'deletePost'>,
  post: FeedPost,
): Promise<void> {
  assertCanDelete(post);
  await repo.deletePost(post.squad.id, post.id);
}

export async function removeFeedComment(
  repo: Pick<FeedCommentRepository, 'deleteComment'>,
  post: FeedPost,
  comment: FeedComment,
): Promise<void> {
  assertCanDelete(comment);
  await repo.deleteComment(post.squad.id, post.id, comment.id);
}
