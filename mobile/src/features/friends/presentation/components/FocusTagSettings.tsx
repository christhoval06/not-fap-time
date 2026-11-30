import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import {
  AppButton,
  PillTabs,
  SectionHeader,
  SkeletonGroup,
  SkeletonListItem,
  SurfaceCard,
} from '@core/ui';
import { FOCUS_TAGS } from '@features/leaderboard/domain/entities/FocusTag';
import { useFocusTag } from '../hooks/useFocusTag';

const OPTIONS = ['none', ...FOCUS_TAGS] as const;

export function FocusTagSettings() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const focus = useFocusTag();

  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title={t('leaderboard.focus.title')}
        description={t('leaderboard.focus.description')}
      />
      {focus.loading ? (
        <SkeletonGroup accessibilityLabel={t('leaderboard.focus.loading')}>
          <SkeletonListItem />
        </SkeletonGroup>
      ) : null}
      {!focus.loading && focus.error !== 'load' ? (
        <PillTabs
          layout="wrap"
          value={focus.tag ?? 'none'}
          options={OPTIONS.map(value => ({
            value,
            label: t(
              value === 'none'
                ? 'leaderboard.focus.none'
                : `leaderboard.focus.tags.${value}`,
            ),
          }))}
          disabled={focus.saving}
          onChange={value => void focus.select(value === 'none' ? null : value)}
        />
      ) : null}
      {focus.error ? (
        <>
          <Text
            accessibilityLiveRegion="polite"
            style={[theme.typography.caption, { color: theme.colors.reset }]}
          >
            {t(`leaderboard.focus.errors.${focus.error}`)}
          </Text>
          {focus.error === 'load' ? (
            <AppButton
              variant="secondary"
              label={t('leaderboard.retry')}
              onPress={() => void focus.reload()}
            />
          ) : null}
        </>
      ) : null}
    </SurfaceCard>
  );
}
