import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, AppTextField } from '@core/ui';
import { COMMENT_TEXT_LIMIT } from '../../domain/entities/FeedPayload';
import type { useFeedThread } from '../hooks/useFeedThread';
import { FeedNotice } from './FeedNotice';

export function FeedCommentForm({
  page,
}: {
  page: ReturnType<typeof useFeedThread>;
}) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  return (
    <View
      style={{
        gap: theme.spacing.sm,
        paddingHorizontal: theme.spacing.md,
        paddingBottom: theme.spacing.sm,
      }}
    >
      {page.sendError ? (
        <FeedNotice
          message={t(`feed.${page.sendError}`)}
          onRetry={() => void page.submit()}
        />
      ) : null}
      <AppTextField
        multiline
        maxLength={COMMENT_TEXT_LIMIT}
        accessibilityLabel={t('feed.commentText')}
        placeholder={t('feed.commentPlaceholder')}
        value={page.text}
        onChangeText={page.setText}
        editable={!page.sending}
      />
      <Text
        style={[
          theme.typography.caption,
          { color: theme.colors.textSecondary, alignSelf: 'flex-end' },
        ]}
      >
        {t('feed.counter', {
          current: page.text.length,
          limit: COMMENT_TEXT_LIMIT,
        })}
      </Text>
      <AppButton
        label={t('feed.sendComment')}
        onPress={() => void page.submit()}
        busy={page.sending}
        disabled={page.sending || !page.text.trim()}
      />
    </View>
  );
}
