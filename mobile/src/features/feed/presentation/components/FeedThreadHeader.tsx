import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { SectionHeader } from '@core/ui';
import type { useFeedPostActions } from '../hooks/useFeedPostActions';
import type { useFeedThread } from '../hooks/useFeedThread';
import { FeedNotice, FeedSkeleton } from './FeedNotice';
import { FeedPostCard } from './FeedPostCard';

export function FeedThreadHeader({
  page,
  actions,
}: {
  page: ReturnType<typeof useFeedThread>;
  actions: ReturnType<typeof useFeedPostActions>;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const post = page.thread?.post;

  return (
    <View style={{ gap: theme.spacing.md }}>
      {actions.failure ? (
        <FeedNotice
          message={t(`feed.${actions.failure.label}`)}
          onRetry={actions.failure.retry}
        />
      ) : null}
      {page.error ? (
        <FeedNotice
          message={t('feed.threadError')}
          onRetry={() => void page.refresh()}
        />
      ) : null}
      {page.deleteError ? (
        <FeedNotice
          message={t('feed.deleteError')}
          onRetry={() => {
            if (page.deleteError) void page.deleteComment(page.deleteError);
          }}
        />
      ) : null}
      {!post && page.loading ? <FeedSkeleton /> : null}
      {!post && !page.loading && !page.error ? (
        <FeedNotice message={t('feed.postMissing')} />
      ) : null}
      {post ? (
        <>
          <FeedPostCard
            post={post}
            actions={actions}
            retryKey={() => void page.retryKey()}
          />
          <SectionHeader title={t('feed.comments')} />
          {!page.thread?.comments.length ? (
            <FeedNotice message={t('feed.commentsEmpty')} />
          ) : null}
        </>
      ) : null}
    </View>
  );
}
