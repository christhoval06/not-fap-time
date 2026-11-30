import React from 'react';
import { Ellipsis } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { IconButton, SurfaceCard } from '@core/ui';
import { feedPostKey, type FeedPost } from '../../domain/entities/FeedEntry';
import type { useFeedPostActions } from '../hooks/useFeedPostActions';
import { FeedAuthorLine } from './FeedAuthorLine';
import { FeedContentText } from './FeedContentText';
import { FeedLinkCard } from './FeedLinkCard';
import { FeedMilestoneCard } from './FeedMilestoneCard';
import { FeedPostFooter } from './FeedPostFooter';

export function FeedPostCard({
  post,
  actions,
  onComments,
  retryKey,
}: {
  post: FeedPost;
  actions: ReturnType<typeof useFeedPostActions>;
  onComments?: () => void;
  retryKey: () => void;
}) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const payload =
    post.content.status === 'ready' ? post.content.payload : undefined;
  const link = payload?.link;
  const key = feedPostKey(post);
  const displayedPost = { ...post, ...actions.reactions.get(key) };
  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <FeedAuthorLine
        author={post.author}
        authorId={post.authorId}
        createdAt={post.createdAt}
        squad={post.squad.name}
        streakDay={payload?.streakDay}
        trailing={
          post.canDelete ? (
            <IconButton
              accessibilityLabel={t('feed.postActions')}
              icon={
                <Ellipsis
                  size={theme.spacing.lg}
                  color={theme.colors.textSecondary}
                />
              }
              onPress={() => actions.menu(post)}
              bordered={false}
            />
          ) : undefined
        }
      />
      <FeedContentText content={post.content} retryKey={retryKey} />
      {link ? <FeedLinkCard link={link} onOpen={actions.open} /> : null}
      {payload?.milestone ? (
        <FeedMilestoneCard day={payload.milestone.days} />
      ) : null}
      <FeedPostFooter
        post={displayedPost}
        disabled={actions.pending.has(key)}
        onReact={() => actions.react(displayedPost)}
        onComments={onComments}
        onShare={link ? () => actions.share(link.url) : undefined}
      />
    </SurfaceCard>
  );
}
