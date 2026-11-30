import type { FeedComment, FeedPost } from '../entities/FeedEntry';
import type {
  FeedCommentRepository,
  FeedPostRepository,
} from '../repository/FeedRepository';

export interface PostThread {
  post: FeedPost | null;
  comments: FeedComment[];
}

export async function loadPostThread(
  repo: Pick<FeedPostRepository, 'getPost'> &
    Pick<FeedCommentRepository, 'listComments'>,
  groupId: string,
  postId: string,
): Promise<PostThread> {
  const post = await repo.getPost(groupId, postId);
  const comments = post ? await repo.listComments(post.squad, postId) : [];
  return { post, comments };
}
