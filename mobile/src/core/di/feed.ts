import { AppError } from '@core/errors/AppError';
import type { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { FetchLinkPreview } from '@features/feed/data/datasources/FetchLinkPreview';
import { FirestoreFeedDataSource } from '@features/feed/data/datasources/FirestoreFeedDataSource';
import { FirebaseFeedRepository } from '@features/feed/data/repository/FirebaseFeedRepository';
import type { FeedCrypto } from '@features/feed/domain/repository/FeedCrypto';
import {
  removeFeedComment,
  removeFeedEntry,
  toggleFeedReaction,
} from '@features/feed/domain/usecases/FeedMutations';
import { loadFeedPage } from '@features/feed/domain/usecases/LoadFeedPage';
import { loadPostThread } from '@features/feed/domain/usecases/LoadPostThread';
import {
  publishFeedComment,
  publishFeedPost,
} from '@features/feed/domain/usecases/PublishFeedEntry';

export function buildFeedDependencies(
  auth: AuthRepository,
  crypto: FeedCrypto,
) {
  const repository = new FirebaseFeedRepository(
    new FirestoreFeedDataSource(),
    async () => {
      const user = await auth.ensureSignedIn();
      if (!user.ok)
        throw new AppError('UNAUTHORIZED', 'Feed authentication unavailable');
      return user.data;
    },
    crypto,
  );
  const previews = new FetchLinkPreview();

  return {
    loadPage: loadFeedPage.bind(undefined, repository),
    loadThread: loadPostThread.bind(undefined, repository),
    publishPost: publishFeedPost.bind(undefined, repository),
    publishComment: publishFeedComment.bind(undefined, repository),
    toggleReaction: toggleFeedReaction.bind(undefined, repository),
    deletePost: removeFeedEntry.bind(undefined, repository),
    deleteComment: removeFeedComment.bind(undefined, repository),
    preview: previews.fetchPreview.bind(previews),
  };
}
