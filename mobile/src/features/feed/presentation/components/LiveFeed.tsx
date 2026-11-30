import React from 'react';
import { View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, IconButton, SectionHeader, StatusBadge } from '@core/ui';
import { feedPostKey, type FeedSquad } from '../../domain/entities/FeedEntry';
import { useFeedPostActions } from '../hooks/useFeedPostActions';
import type { useFeedTimeline } from '../hooks/useFeedTimeline';
import { FeedNotice, FeedSkeleton } from './FeedNotice';
import { FeedPostCard } from './FeedPostCard';
import { FeedSquadPicker } from './FeedSquadPicker';

export function LiveFeed({
  squads,
  squadsLoading,
  feed,
}: {
  squads: FeedSquad[];
  squadsLoading: boolean;
  feed: ReturnType<typeof useFeedTimeline>;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const actions = useFeedPostActions(feed.patchPost, post =>
    feed.patchPost(post, true),
  );
  const failure = actions.failure;
  const loading = squadsLoading || (feed.loading && !feed.posts.length);

  return (
    <View style={{ gap: theme.spacing.md }}>
      <FeedSquadPicker
        squads={squads}
        selected={feed.filter}
        onSelect={feed.setFilter}
        filter
        heading={
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              flexWrap: 'wrap',
              flexShrink: 1,
              gap: theme.spacing.sm,
            }}
          >
            <SectionHeader title={t('feed.title')} />
            <StatusBadge label={t('feed.live')} tone="streak" />
            {squads.length ? (
              <IconButton
                accessibilityLabel={t('feed.compose')}
                icon={
                  <Plus size={theme.spacing.lg} color={theme.colors.primary} />
                }
                onPress={feed.compose}
              />
            ) : null}
          </View>
        }
      />
      {squads.length ? (
        <AppButton label={t('feed.compose')} onPress={feed.compose} />
      ) : null}
      {failure ? (
        <FeedNotice
          message={t(`feed.${failure.label}`)}
          onRetry={failure.retry}
        />
      ) : null}
      {feed.error ? (
        <FeedNotice message={t('feed.loadError')} onRetry={feed.retry} />
      ) : null}
      {loading ? <FeedSkeleton /> : null}
      {!loading && !feed.error && !feed.posts.length ? (
        <FeedNotice
          message={t(squads.length ? 'feed.empty' : 'feed.noSquads')}
        />
      ) : null}
      {feed.posts.map(post => (
        <FeedPostCard
          key={feedPostKey(post)}
          post={post}
          actions={actions}
          onComments={() => feed.openPost(post)}
          retryKey={() => void feed.retryKey(post.squad.id)}
        />
      ))}
      {feed.hasMore ? (
        <AppButton
          variant="secondary"
          label={t('feed.loadMore')}
          busy={feed.loadingMore}
          disabled={feed.loadingMore || feed.refreshing || feed.loading}
          onPress={feed.loadMore}
        />
      ) : null}
    </View>
  );
}
