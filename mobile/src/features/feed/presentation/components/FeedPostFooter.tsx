import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Hand, MessageCircle, Share2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { IconButton } from '@core/ui';
import type { FeedPost } from '../../domain/entities/FeedEntry';

function CountAction({
  icon,
  count,
  label,
  onPress,
  active,
  disabled,
}: {
  icon: React.ReactNode;
  count: number;
  label: string;
  onPress?: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  const { theme } = useTheme();
  const color = active ? theme.colors.streak : theme.colors.textSecondary;
  const style = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.sm,
  } as const;
  const content = (
    <>
      {icon}
      <Text style={[theme.typography.bodyStrong, { color }]}>{count}</Text>
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole={active === undefined ? 'button' : 'togglebutton'}
      accessibilityLabel={label}
      accessibilityState={{ checked: active, disabled }}
      disabled={disabled}
      style={style}
      onPress={onPress}
    >
      {content}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={label} style={style}>
      {content}
    </View>
  );
}

export function FeedPostFooter({
  post,
  disabled,
  onReact,
  onComments,
  onShare,
}: {
  post: FeedPost;
  disabled: boolean;
  onReact: () => void;
  onComments?: () => void;
  onShare?: () => void;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: theme.spacing.sm,
      }}
    >
      <CountAction
        icon={
          <Hand
            color={
              post.reacted ? theme.colors.streak : theme.colors.textSecondary
            }
            size={theme.spacing.lg}
          />
        }
        count={post.reactionCount}
        label={t(post.reacted ? 'feed.unreact' : 'feed.react', {
          count: post.reactionCount,
        })}
        onPress={onReact}
        active={post.reacted}
        disabled={disabled}
      />
      <CountAction
        icon={
          <MessageCircle
            color={theme.colors.textSecondary}
            size={theme.spacing.lg}
          />
        }
        count={post.commentCount}
        label={t('feed.commentsCount', { count: post.commentCount })}
        onPress={onComments}
      />
      {onShare ? (
        <IconButton
          accessibilityLabel={t('feed.share')}
          icon={
            <Share2
              color={theme.colors.textSecondary}
              size={theme.spacing.lg}
            />
          }
          onPress={onShare}
          bordered={false}
        />
      ) : null}
    </View>
  );
}
