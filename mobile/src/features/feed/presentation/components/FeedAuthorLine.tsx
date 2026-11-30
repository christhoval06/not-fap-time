import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { PresetAvatarView, StatusBadge } from '@core/ui';
import { DEFAULT_AVATAR } from '@features/profile/domain/entities/Avatar';
import type { FeedAuthor } from '../../domain/entities/FeedEntry';

function relativeTime(date: Date) {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 60_000),
  );
  if (minutes < 1) return { key: 'feed.time.now' } as const;
  if (minutes < 60)
    return { key: 'feed.time.minutes', count: minutes } as const;
  if (minutes < 1440)
    return { key: 'feed.time.hours', count: Math.floor(minutes / 60) } as const;
  return { key: 'feed.time.days', count: Math.floor(minutes / 1440) } as const;
}

export function FeedAuthorLine({
  author,
  authorId,
  createdAt,
  squad,
  streakDay,
  trailing,
}: {
  author?: FeedAuthor;
  authorId: string;
  createdAt: Date;
  squad?: string;
  streakDay?: number;
  trailing?: React.ReactNode;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const handle =
    author?.handle ??
    (authorId
      ? t('feed.anonymous', { code: authorId.slice(0, 4).toUpperCase() })
      : t('feed.unknownAuthor'));
  const { key, ...values } = relativeTime(createdAt);
  const time = t(key, values);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
      }}
    >
      <PresetAvatarView
        avatar={author?.avatar ?? DEFAULT_AVATAR}
        size={theme.spacing.xl}
      />
      <View style={{ flex: 1, gap: theme.spacing.xs }}>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: theme.spacing.xs,
          }}
        >
          <Text
            style={[
              theme.typography.bodyStrong,
              { color: theme.colors.textPrimary, flexShrink: 1 },
            ]}
          >
            {handle}
          </Text>
          {streakDay !== undefined ? (
            <StatusBadge
              tone="streak"
              label={t('feed.day', { count: streakDay })}
            />
          ) : null}
        </View>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary },
          ]}
        >
          {squad ? t('feed.postMeta', { time, squad }) : time}
        </Text>
      </View>
      {trailing}
    </View>
  );
}
