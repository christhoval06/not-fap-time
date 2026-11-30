import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import {
  AppButton,
  AppTextField,
  SectionHeader,
  SurfaceCard,
  ToggleRow,
} from '@core/ui';
import { POST_TEXT_LIMIT } from '../../domain/entities/FeedPayload';
import type { useFeedComposer } from '../hooks/useFeedComposer';
import { DraftLinkPreview } from './FeedLinkCard';
import { FeedNotice, FeedSkeleton } from './FeedNotice';
import { FeedSquadPicker } from './FeedSquadPicker';

export function FeedComposerForm({
  page,
}: {
  page: ReturnType<typeof useFeedComposer>;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  if (page.groupError)
    return (
      <FeedNotice
        message={t('feed.squadsError')}
        onRetry={() => void page.fetchGroups()}
      />
    );
  if (!page.groups) return <FeedSkeleton />;
  if (!page.groups.length) return <FeedNotice message={t('feed.noSquads')} />;
  const caption = [
    theme.typography.caption,
    { color: theme.colors.textSecondary },
  ];
  return (
    <>
      <SectionHeader title={t('feed.squad')} />
      <FeedSquadPicker
        squads={page.groups}
        selected={page.squad?.id}
        onSelect={page.selectSquad}
        disabled={page.busy}
      />
      <AppTextField
        accessibilityLabel={t('feed.postText')}
        placeholder={t('feed.postPlaceholder')}
        multiline
        maxLength={POST_TEXT_LIMIT}
        value={page.text}
        onChangeText={page.changeText}
        editable={!page.busy}
      />
      <Text style={[caption, { alignSelf: 'flex-end' }]}>
        {t('feed.counter', {
          current: page.text.length,
          limit: POST_TEXT_LIMIT,
        })}
      </Text>
      <Text style={caption}>{t('feed.previewHint')}</Text>
      <DraftLinkPreview
        link={page.preview.preview}
        loading={page.preview.loading}
        onRemove={page.busy ? undefined : page.preview.remove}
      />
      <SurfaceCard>
        <ToggleRow
          title={t('feed.includeStreak')}
          subtitle={
            page.streak
              ? t('feed.day', { count: page.streak.days })
              : page.streakError
              ? undefined
              : t('streak.loading')
          }
          value={page.includeStreak}
          onValueChange={page.setIncludeStreak}
          disabled={page.busy}
        />
        {page.milestone ? (
          <ToggleRow
            title={t('feed.includeMilestone')}
            subtitle={t(`feed.milestones.${page.milestone}`)}
            value={page.includeMilestone}
            onValueChange={page.setIncludeMilestone}
            disabled={page.busy}
          />
        ) : null}
      </SurfaceCard>
      {page.streakError ? (
        <FeedNotice
          message={t('feed.streakError')}
          onRetry={() => void page.fetchStreak()}
        />
      ) : null}
      {page.error ? (
        <FeedNotice
          message={t(`feed.${page.error}`)}
          onRetry={() => void page.submit()}
        />
      ) : null}
      <AppButton
        label={t('feed.publish')}
        disabled={!page.canSubmit}
        busy={page.busy}
        onPress={() => void page.submit()}
      />
    </>
  );
}
