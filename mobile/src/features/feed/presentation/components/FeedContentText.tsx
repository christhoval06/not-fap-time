import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton } from '@core/ui';
import type { FeedContent } from '../../domain/entities/FeedEntry';
import type { CommentPayload } from '../../domain/entities/FeedPayload';

export function FeedContentText({
  content,
  isComment,
  retryKey,
}: {
  content: FeedContent<CommentPayload>;
  isComment?: boolean;
  retryKey: () => void;
}) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  if (content.status === 'ready') {
    return (
      <Text
        style={[theme.typography.body, { color: theme.colors.textPrimary }]}
      >
        {content.payload.text}
      </Text>
    );
  }
  const waiting = content.status === 'waitingForKey';
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text
        style={[theme.typography.body, { color: theme.colors.textSecondary }]}
      >
        {t(
          waiting
            ? 'feed.keyUnavailable'
            : isComment
            ? 'feed.unreadableComment'
            : 'feed.unreadablePost',
        )}
      </Text>
      {waiting ? (
        <AppButton
          variant="secondary"
          label={t('feed.retryKey')}
          onPress={retryKey}
        />
      ) : null}
    </View>
  );
}
