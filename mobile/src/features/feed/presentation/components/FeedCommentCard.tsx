import React from 'react';
import { Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { IconButton, SurfaceCard } from '@core/ui';
import type { FeedComment } from '../../domain/entities/FeedEntry';
import { FeedAuthorLine } from './FeedAuthorLine';
import { FeedContentText } from './FeedContentText';

export function FeedCommentCard({
  comment,
  onDelete,
  retryKey,
}: {
  comment: FeedComment;
  onDelete: () => void;
  retryKey: () => void;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <FeedAuthorLine
        authorId={comment.authorId}
        author={comment.author}
        createdAt={comment.createdAt}
        trailing={
          comment.canDelete ? (
            <IconButton
              icon={
                <Trash2
                  size={theme.spacing.md}
                  color={theme.colors.textSecondary}
                />
              }
              accessibilityLabel={t('feed.deleteComment')}
              bordered={false}
              onPress={onDelete}
            />
          ) : undefined
        }
      />
      <FeedContentText
        content={comment.content}
        isComment
        retryKey={retryKey}
      />
    </SurfaceCard>
  );
}
