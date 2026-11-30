import type { PostPayload } from '../entities/FeedPayload';
import type {
  FeedCommentRepository,
  FeedPostRepository,
} from '../repository/FeedRepository';

export function publishFeedPost(
  repo: Pick<FeedPostRepository, 'createPost'>,
  groupId: string,
  payload: Omit<PostPayload, 'v'>,
) {
  return repo.createPost(groupId, payload);
}

export function publishFeedComment(
  repo: Pick<FeedCommentRepository, 'createComment'>,
  groupId: string,
  postId: string,
  text: string,
) {
  return repo.createComment(groupId, postId, text);
}
