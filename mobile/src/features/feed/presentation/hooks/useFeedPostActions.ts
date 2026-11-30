import { useRef, useState } from 'react';
import { Alert, Linking, Share } from 'react-native';
import { useTranslation } from 'react-i18next';
import { container } from '@core/di/container';
import { feedPostKey, type FeedPost } from '../../domain/entities/FeedEntry';
import { publicHttpsHost } from '../../domain/entities/PreviewUrl';

export function useFeedPostActions(
  updatePost: (post: FeedPost) => void,
  onDeleted: (post: FeedPost) => void,
) {
  const { t } = useTranslation();
  const locked = useRef(new Set<string>());
  const [pending, setPending] = useState(new Set<string>());
  const [reactions, setReactions] = useState(
    new Map<string, Pick<FeedPost, 'reacted' | 'reactionCount'>>(),
  );
  const [failure, setFailure] = useState<{
    label: 'reactionError' | 'deleteError' | 'openError' | 'shareError';
    retry: () => void;
  }>();

  async function run(
    key: string,
    label: NonNullable<typeof failure>['label'],
    action: () => Promise<unknown>,
  ) {
    if (locked.current.has(key)) return;
    locked.current.add(key);
    setPending(new Set(locked.current));
    setFailure(undefined);
    try {
      await action();
    } catch {
      setFailure({ label, retry: () => void run(key, label, action) });
    } finally {
      locked.current.delete(key);
      setPending(new Set(locked.current));
    }
  }

  function react(post: FeedPost) {
    const key = feedPostKey(post);
    void run(key, 'reactionError', async () => {
      let result = post;
      try {
        await container.feed.toggleReaction(post, updated => {
          result = updated;
          setReactions(current =>
            new Map(current).set(key, {
              reacted: updated.reacted,
              reactionCount: updated.reactionCount,
            }),
          );
        });
        updatePost(result);
      } finally {
        setReactions(current => {
          const remaining = new Map(current);
          remaining.delete(key);
          return remaining;
        });
      }
    });
  }

  function confirmDelete(post: FeedPost) {
    if (!post.canDelete) return;
    Alert.alert(t('feed.deletePost'), t('feed.confirmDeletePost'), [
      { text: t('feed.cancel'), style: 'cancel' },
      {
        text: t('feed.delete'),
        style: 'destructive',
        onPress: () =>
          void run(feedPostKey(post), 'deleteError', async () => {
            await container.feed.deletePost(post);
            onDeleted(post);
          }),
      },
    ]);
  }

  function menu(post: FeedPost) {
    if (!post.canDelete) return;
    Alert.alert(t('feed.postActions'), undefined, [
      { text: t('feed.cancel'), style: 'cancel' },
      {
        text: t('feed.delete'),
        style: 'destructive',
        onPress: () => confirmDelete(post),
      },
    ]);
  }

  function open(url: string) {
    const domain = publicHttpsHost(url);
    if (!domain) return;
    Alert.alert(t('feed.openLink'), t('feed.confirmOpenLink', { domain }), [
      { text: t('feed.cancel'), style: 'cancel' },
      {
        text: t('feed.open'),
        onPress: () =>
          void run('link', 'openError', () => Linking.openURL(url)),
      },
    ]);
  }

  function share(url: string) {
    if (!publicHttpsHost(url)) return;
    void run('share', 'shareError', () => Share.share({ message: url }));
  }

  return { react, menu, open, share, pending, reactions, failure };
}
