import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { container } from '@core/di/container';
import type { FeedComment, FeedPost } from '../../domain/entities/FeedEntry';
import type { PostThread } from '../../domain/usecases/LoadPostThread';

interface ThreadRead {
  reaction?: Pick<FeedPost, 'reacted' | 'reactionCount'>;
}

export function useFeedThread(groupId: string, postId: string) {
  const { t } = useTranslation();
  const [thread, setThread] = useState<PostThread>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<
    'commentError' | 'keyUnavailable'
  >();
  const [deleteError, setDeleteError] = useState<FeedComment>();
  const sendingRef = useRef(false);
  const deletions = useRef(new Set<string>());
  const sequence = useRef(0);
  const currentRead = useRef<ThreadRead | null>(null);

  const refresh = useCallback(async () => {
    const request = ++sequence.current;
    const duringRead: ThreadRead = {};
    currentRead.current = duringRead;
    setLoading(true);
    setError(false);
    try {
      const result = await container.feed.loadThread(groupId, postId);
      if (request === sequence.current) {
        const post = result.post && {
          ...result.post,
          ...duringRead.reaction,
        };
        setThread({ ...result, post });
      }
    } catch {
      if (request === sequence.current) setError(true);
    } finally {
      if (request === sequence.current) {
        currentRead.current = null;
        setLoading(false);
      }
    }
  }, [groupId, postId]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      return () => {
        sequence.current++;
        currentRead.current = null;
      };
    }, [refresh]),
  );

  async function syncKeys() {
    try {
      await container.groups.syncKeys.execute(groupId);
    } catch {
      // The next read or write still reports whether the key is available.
    }
  }

  async function retryKey() {
    await syncKeys();
    await refresh();
  }

  async function submit() {
    if (!thread?.post || !text.trim() || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setSendError(undefined);
    try {
      if (sendError === 'keyUnavailable') await syncKeys();
      await container.feed.publishComment(groupId, postId, text);
      setText('');
      await refresh();
    } catch (failure) {
      const code = (failure as { code?: string } | null)?.code;
      setSendError(
        code === 'ENCRYPTION_ERROR' ? 'keyUnavailable' : 'commentError',
      );
    } finally {
      setSending(false);
      sendingRef.current = false;
    }
  }

  async function deleteComment(comment: FeedComment) {
    if (!thread?.post || deletions.current.has(comment.id)) return;
    deletions.current.add(comment.id);
    setDeleteError(undefined);
    try {
      await container.feed.deleteComment(thread.post, comment);
      setThread(
        current =>
          current && {
            ...current,
            comments: current.comments.filter(item => item.id !== comment.id),
          },
      );
      await refresh();
    } catch {
      setDeleteError(comment);
    } finally {
      deletions.current.delete(comment.id);
    }
  }

  function confirmDeleteComment(comment: FeedComment) {
    Alert.alert(t('feed.deleteComment'), t('feed.confirmDeleteComment'), [
      { text: t('feed.cancel'), style: 'cancel' },
      {
        text: t('feed.delete'),
        style: 'destructive',
        onPress: () => void deleteComment(comment),
      },
    ]);
  }

  function patchPost(post: FeedPost) {
    if (currentRead.current) {
      currentRead.current.reaction = {
        reacted: post.reacted,
        reactionCount: post.reactionCount,
      };
    }
    setThread(current =>
      current?.post
        ? {
            ...current,
            post: {
              ...current.post,
              reacted: post.reacted,
              reactionCount: post.reactionCount,
            },
          }
        : current,
    );
  }

  return {
    thread,
    loading,
    error,
    text,
    setText,
    sending,
    sendError,
    deleteError,
    refresh,
    retryKey,
    submit,
    confirmDeleteComment,
    deleteComment,
    patchPost,
  };
}
