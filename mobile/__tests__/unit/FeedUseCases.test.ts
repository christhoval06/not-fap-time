import {
  canDeleteFeedEntry,
  optimisticReaction,
} from '@features/feed/domain/entities/FeedEntry';
import { publishFeedComment } from '@features/feed/domain/usecases/PublishFeedEntry';
import { loadPostThread } from '@features/feed/domain/usecases/LoadPostThread';
import { loadFeedPage } from '@features/feed/domain/usecases/LoadFeedPage';
import {
  toggleFeedReaction,
  removeFeedEntry,
} from '@features/feed/domain/usecases/FeedMutations';
import { FirebaseFeedRepository } from '@features/feed/data/repository/FirebaseFeedRepository';
import type {
  FeedDataSource,
  EncryptedFeedWrite,
  FeedSnapshot,
} from '@features/feed/data/datasources/FeedDataSource';
import type {
  FeedPost,
  FeedSquad,
} from '@features/feed/domain/entities/FeedEntry';
import type { FeedCursor } from '@features/feed/domain/repository/FeedRepository';
import { err, ok, AppError } from '@core/errors/AppError';

const a = { id: 'alpha', name: 'Alpha', createdBy: 'owner' };
const b = { id: 'beta', name: 'Beta' };
const post = (squad: FeedSquad, time: number): FeedPost => ({
  id: String(time),
  squad,
  createdAt: new Date(time),
  authorId: 'author',
  canDelete: false,
  reactionCount: 3,
  reacted: false,
  commentCount: 0,
  content: { status: 'ready', payload: { v: 1, text: 'Post' } },
});

it('consumes per-squad cursors without skipping interleaved posts or losing buffers', async () => {
  const records = { alpha: [90, 80, 70, 60, 10], beta: [85, 20, 15, 11, 5] };
  const calls: [string, unknown][] = [];
  const repo = {
    async listPosts(squad: FeedSquad, cursor?: FeedCursor) {
      calls.push([squad.id, cursor?.token]);
      const start = Number(cursor?.token ?? 0);
      const batch = records[squad.id as keyof typeof records].slice(
        start,
        start + 2,
      );
      return {
        posts: batch.map(time => post(squad, time)),
        next: batch.length === 2 ? { token: start + 2 } : undefined,
      };
    },
  };
  const first = await loadFeedPage(repo, [a, b], undefined, 4);
  expect(first.posts.map(item => item.id)).toEqual(['90', '85', '80', '70']);
  const second = await loadFeedPage(repo, [a, b], first.streams, 4);
  expect(second.posts.map(item => item.id)).toEqual(['60', '20', '15', '11']);
  const last = await loadFeedPage(repo, [a, b], second.streams, 4);
  expect(last.posts.map(item => item.id)).toEqual(['10', '5']);
  expect(last.hasMore).toBe(false);
  expect(calls).toEqual([
    ['alpha', undefined],
    ['beta', undefined],
    ['alpha', 2],
    ['alpha', 4],
    ['beta', 2],
    ['beta', 4],
  ]);
});

it('checks authors and owners before requesting deletion', async () => {
  expect(canDeleteFeedEntry('author', 'author', 'owner')).toBe(true);
  expect(canDeleteFeedEntry('owner', 'author', 'owner')).toBe(true);
  expect(canDeleteFeedEntry('other', 'author', 'owner')).toBe(false);
  const deleted: string[] = [];
  const actions = {
    async deletePost(group: string, id: string) {
      deleted.push(group + '/' + id);
    },
  };
  await expect(removeFeedEntry(actions, post(a, 1))).rejects.toThrow();
  await removeFeedEntry(actions, { ...post(a, 1), canDelete: true });
  expect(deleted).toEqual(['alpha/1']);
});

it('publishes an optimistic count immediately and rolls it back on failure', async () => {
  const original = post(a, 1);
  const updates: number[] = [];
  const actions = {
    async setReaction() {
      throw new Error('offline');
    },
  };
  await expect(
    toggleFeedReaction(actions, original, item =>
      updates.push(item.reactionCount),
    ),
  ).rejects.toThrow();
  expect(updates).toEqual([4, 3]);
  expect(
    optimisticReaction({ ...original, reacted: true, reactionCount: 0 }),
  ).toMatchObject({ reacted: false, reactionCount: 0 });
});

function dataSource() {
  const entries = new Map<string, EncryptedFeedWrite>();
  const row: FeedSnapshot = {
    id: 'p',
    authorId: 'writer',
    ciphertext: 'encrypted',
    keyVersion: 2,
    createdAt: new Date(1),
    reactionCount: 4,
    sortNanos: 0,
  };
  const source: FeedDataSource = {
    async group() {
      return { ...a, keyVersion: 3 };
    },
    async posts() {
      return { rows: [row] };
    },
    async post() {
      return row;
    },
    async comments() {
      return [row];
    },
    async author() {
      return { handle: 'Pilot' };
    },
    async create(group, fields, parent) {
      entries.set(group + '/' + (parent ?? 'post'), fields);
    },
    async remove() {},
    async hasReaction() {
      return true;
    },
    async writeReaction() {},
  };
  return { source, entries };
}

it('writes trimmed ciphertext using the latest key and decrypts history with the stored version', async () => {
  const { source, entries } = dataSource();
  const repo = new FirebaseFeedRepository(source, async () => 'owner', {
    async encrypt(group, version, text) {
      return ok(`${group}:${version}:${text}`.replace(/\{.*\}/, 'encrypted'));
    },
    async decrypt(_, version) {
      return ok(version === 2 ? '{"v":1,"text":"Earlier"}' : '');
    },
  });
  await repo.createPost(a.id, { text: ' New post ' });
  await repo.createComment(a.id, 'p', ' New comment ');
  expect(entries.get('alpha/post')).toEqual({
    authorId: 'owner',
    ciphertext: 'alpha:3:encrypted',
    keyVersion: 3,
  });
  expect(entries.get('alpha/p')).toEqual(entries.get('alpha/post'));
  expect((await repo.listPosts(a)).posts[0]).toMatchObject({
    author: { handle: 'Pilot' },
    canDelete: true,
    reacted: true,
    reactionCount: 4,
    content: { status: 'ready', payload: { v: 1, text: 'Earlier' } },
  });
});

it('distinguishes missing keys and invalid payloads, and never writes oversized ciphertext', async () => {
  const { source, entries } = dataSource();
  const missing = err(new AppError('UNKNOWN_ERROR', 'Unavailable'));
  const repo = new FirebaseFeedRepository(source, async () => 'writer', {
    async encrypt() {
      return ok('A'.repeat(8193));
    },
    async decrypt() {
      return missing;
    },
  });
  expect((await repo.listPosts(a)).posts[0].content).toEqual({
    status: 'waitingForKey',
  });
  await expect(repo.createComment(a.id, 'p', 'Hi')).rejects.toThrow();
  expect(entries.size).toBe(0);
  const invalid = new FirebaseFeedRepository(source, async () => 'writer', {
    async encrypt() {
      return missing;
    },
    async decrypt() {
      return ok('{"v":2,"text":"Hi"}');
    },
  });
  expect((await invalid.listPosts(a)).posts[0].content).toEqual({
    status: 'unreadable',
  });
});

it('keeps an optimistic reaction when another device has already applied that choice', async () => {
  const { source } = dataSource();
  const repo = new FirebaseFeedRepository(
    {
      ...source,
      async writeReaction() {
        throw new Error('Reaction already exists');
      },
    },
    async () => 'writer',
    {
      async encrypt() {
        return ok('encrypted');
      },
      async decrypt() {
        return ok('{"v":1,"text":"Hi"}');
      },
    },
  );
  const updates: boolean[] = [];
  await toggleFeedReaction(repo, post(a, 1), updated =>
    updates.push(updated.reacted),
  );
  expect(updates).toEqual([true]);
});

it('uses the post squad for comment creation and preserves comment sort order from the repository', async () => {
  const item = post(a, 2);
  const comments: Array<
    Omit<FeedPost, 'squad' | 'reacted' | 'reactionCount' | 'commentCount'>
  > = [];
  const repo = {
    async getPost(groupId: string, postId: string) {
      return groupId === a.id && postId === item.id ? item : null;
    },
    async createComment(groupId: string, postId: string, value: string) {
      if (groupId !== a.id || postId !== item.id)
        throw new Error('Thread not found');
      comments.push({
        id: String(comments.length),
        authorId: 'me',
        canDelete: true,
        createdAt: new Date(),
        content: { status: 'ready', payload: { v: 1, text: value } },
      });
    },
    async listComments(group: FeedSquad) {
      return group.id === a.id ? comments : [];
    },
  };
  await publishFeedComment(repo, a.id, item.id, 'First');
  await publishFeedComment(repo, a.id, item.id, 'Second');
  const thread = await loadPostThread(repo, a.id, item.id);
  expect(thread.post).toEqual(item);
  expect(thread.comments.map(comment => comment.content)).toEqual([
    { status: 'ready', payload: { v: 1, text: 'First' } },
    { status: 'ready', payload: { v: 1, text: 'Second' } },
  ]);
});
