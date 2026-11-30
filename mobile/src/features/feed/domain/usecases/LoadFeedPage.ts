import {
  FEED_PAGE_SIZE,
  type FeedPost,
  type FeedSquad,
} from '../entities/FeedEntry';
import {
  type FeedCursor,
  type FeedPostRepository,
} from '../repository/FeedRepository';

interface SquadStream {
  squad: FeedSquad;
  buffered: FeedPost[];
  cursor?: FeedCursor;
  exhausted: boolean;
}

export interface FeedPage {
  posts: FeedPost[];
  streams: SquadStream[];
  hasMore: boolean;
}

function newestFirst(a: FeedPost, b: FeedPost): number {
  return (
    b.createdAt.getTime() - a.createdAt.getTime() ||
    (b.sortNanos ?? 0) - (a.sortNanos ?? 0) ||
    a.squad.id.localeCompare(b.squad.id)
  );
}

export async function loadFeedPage(
  repo: Pick<FeedPostRepository, 'listPosts'>,
  squads: FeedSquad[],
  previous?: FeedPage['streams'],
  pageSize = FEED_PAGE_SIZE,
): Promise<FeedPage> {
  const streams: SquadStream[] = squads.map(squad => {
    const stream = previous?.find(item => item.squad.id === squad.id);
    return {
      squad,
      buffered: stream?.buffered.map(post => ({ ...post, squad })) ?? [],
      cursor: stream?.cursor,
      exhausted: stream?.exhausted ?? false,
    };
  });
  const posts: FeedPost[] = [];

  while (posts.length < pageSize) {
    await Promise.all(
      streams
        .filter(stream => !stream.buffered.length && !stream.exhausted)
        .map(async stream => {
          const batch = await repo.listPosts(stream.squad, stream.cursor);
          stream.buffered = batch.posts;
          stream.cursor = batch.next;
          stream.exhausted = !batch.next;
        }),
    );

    // The global next post must be the head of one of the descending squad streams.
    const next = streams
      .filter(stream => stream.buffered.length)
      .sort((a, b) => newestFirst(a.buffered[0], b.buffered[0]))[0];
    if (!next) break;
    posts.push(next.buffered[0]);
    next.buffered = next.buffered.slice(1);
  }
  return {
    posts,
    streams,
    hasMore: streams.some(
      stream => !stream.exhausted || stream.buffered.length > 0,
    ),
  };
}
