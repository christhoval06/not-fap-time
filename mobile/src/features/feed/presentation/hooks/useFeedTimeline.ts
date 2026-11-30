import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { container } from '@core/di/container';
import type { GroupsStackParamList } from '@core/navigation/GroupsStack';
import {
  feedPostKey,
  FEED_PAGE_SIZE,
  type FeedPost,
  type FeedSquad,
} from '../../domain/entities/FeedEntry';
import type { FeedPage } from '../../domain/usecases/LoadFeedPage';

type LoadingState = 'initial' | 'refresh' | 'more';
type PostChange = Pick<FeedPost, 'reacted' | 'reactionCount'> | null;

function applyChanges(posts: FeedPost[], changes: Map<string, PostChange>) {
  return posts.flatMap(post => {
    const change = changes.get(feedPostKey(post));
    return change === null ? [] : [{ ...post, ...change }];
  });
}

export function useFeedTimeline(squads: FeedSquad[]) {
  const navigation =
    useNavigation<NativeStackNavigationProp<GroupsStackParamList>>();
  const [filtered, setFilter] = useState<string>();
  const filter = squads.some(squad => squad.id === filtered)
    ? filtered
    : undefined;
  const scope = JSON.stringify(
    squads
      .filter(squad => !filter || squad.id === filter)
      .map(({ id, name, createdBy }) => ({ id, name, createdBy })),
  );
  const selected: FeedSquad[] = useMemo(() => JSON.parse(scope), [scope]);

  const [state, setState] = useState<{
    scope: string;
    page?: FeedPage;
    loading?: LoadingState;
    error?: LoadingState;
  }>();
  const request = useRef(0);
  const loadingMore = useRef(false);
  const changes = useRef<Map<string, PostChange> | null>(null);
  const loaded = useRef<{ scope: string; count: number } | undefined>(
    undefined,
  );
  const visible = state?.scope === scope ? state : undefined;

  const load = useCallback(
    async (mode: LoadingState, previous?: FeedPage, syncGroupId?: string) => {
      const version = ++request.current;
      const duringLoad = new Map<string, PostChange>();
      changes.current = duringLoad;
      if (mode === 'more') loadingMore.current = true;
      setState(current => ({
        scope,
        loading: mode,
        page: current?.scope === scope ? current.page : undefined,
      }));

      try {
        if (syncGroupId) {
          await container.groups.syncKeys
            .execute(syncGroupId)
            .catch(() => undefined);
          if (request.current !== version) return;
        }
        const alreadyLoaded =
          loaded.current?.scope === scope ? loaded.current.count : 0;
        const limit =
          mode === 'more'
            ? FEED_PAGE_SIZE
            : Math.max(FEED_PAGE_SIZE, alreadyLoaded);
        const page = await container.feed.loadPage(
          selected,
          previous?.streams,
          limit,
        );
        if (request.current !== version) return;
        loaded.current = {
          scope,
          count: (previous ? alreadyLoaded : 0) + page.posts.length,
        };
        setState(current => ({
          scope,
          page: {
            ...page,
            posts: applyChanges(
              previous
                ? [...(current?.page?.posts ?? []), ...page.posts]
                : page.posts,
              duringLoad,
            ),
          },
        }));
      } catch {
        if (request.current !== version) return;
        setState(current => ({ scope, page: current?.page, error: mode }));
      } finally {
        if (request.current === version) {
          loadingMore.current = false;
          changes.current = null;
        }
      }
    },
    [scope, selected],
  );

  useFocusEffect(
    useCallback(() => {
      void load('initial');
      return () => {
        request.current++;
        loadingMore.current = false;
      };
    }, [load]),
  );

  function loadMore() {
    if (!visible?.page?.hasMore || visible.loading || loadingMore.current)
      return;
    void load('more', visible.page);
  }

  function patchPost(post: FeedPost, remove = false) {
    const change = remove
      ? null
      : { reacted: post.reacted, reactionCount: post.reactionCount };
    const patch = new Map([[feedPostKey(post), change]]);
    changes.current?.set(feedPostKey(post), change);
    setState(current => {
      if (!current?.page) return current;
      return {
        ...current,
        page: {
          ...current.page,
          posts: applyChanges(current.page.posts, patch),
        },
      };
    });
  }

  return {
    filter,
    setFilter,
    posts: visible?.page?.posts ?? [],
    hasMore: visible?.page?.hasMore ?? false,
    loading: visible?.loading === 'initial' || (!visible && squads.length > 0),
    refreshing: visible?.loading === 'refresh',
    loadingMore: visible?.loading === 'more',
    error: !!visible?.error,
    refresh: () => load('refresh'),
    retry: () =>
      visible?.error === 'more' ? loadMore() : void load('refresh'),
    loadMore,
    retryKey: (groupId: string) => load('refresh', undefined, groupId),
    patchPost,
    openPost: (post: FeedPost) =>
      navigation.navigate('FeedPost', {
        groupId: post.squad.id,
        postId: post.id,
      }),
    compose: () => navigation.navigate('FeedComposer', { groupId: filter }),
  };
}
