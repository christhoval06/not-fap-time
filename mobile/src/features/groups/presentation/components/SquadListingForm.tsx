import React from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import {
  AppButton,
  AppTextField,
  PillTabs,
  SectionHeader,
  SurfaceCard,
  ToggleRow,
} from '@core/ui';
import {
  SQUAD_DESCRIPTION_LIMIT,
  SQUAD_FOCUS_AREAS,
  SQUAD_TAG_LIMIT,
  SQUAD_TAGS,
} from '../../domain/entities/Squad';
import type { useManageSquad } from '../hooks/useManageSquad';

export function SquadListingForm({
  page,
}: {
  page: ReturnType<typeof useManageSquad>;
}) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { busy, listingDraft } = page;
  const { profile, listed, setPublicDraft, editProfile, toggleTag } =
    listingDraft;
  const published = Boolean(page.details.data?.listing);
  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <ToggleRow
        title={t('squads.listing.public')}
        subtitle={t('squads.listing.hint')}
        value={listed}
        disabled={busy}
        onValueChange={setPublicDraft}
      />
      {listed ? (
        <>
          <SectionHeader
            title={t('squads.listing.description')}
            trailingLabel={t('squads.counter', {
              count: profile.description.length,
              limit: SQUAD_DESCRIPTION_LIMIT,
            })}
          />
          <AppTextField
            accessibilityLabel={t('squads.listing.description')}
            multiline
            editable={!busy}
            placeholder={t('squads.listing.description')}
            maxLength={SQUAD_DESCRIPTION_LIMIT}
            value={profile.description}
            onChangeText={description => editProfile({ description })}
          />
          <SectionHeader
            title={t('squads.listing.tags')}
            trailingLabel={t('squads.counter', {
              count: profile.tags.length,
              limit: SQUAD_TAG_LIMIT,
            })}
          />
          <PillTabs
            options={SQUAD_TAGS.map(value => ({
              value,
              label: t(`squads.tags.${value}`),
              disabled:
                profile.tags.length === SQUAD_TAG_LIMIT &&
                !profile.tags.includes(value),
            }))}
            layout="wrap"
            disabled={busy}
            selectedValues={profile.tags}
            onChange={toggleTag}
          />
          <SectionHeader title={t('squads.listing.focus')} />
          <PillTabs
            options={SQUAD_FOCUS_AREAS.map(value => ({
              value,
              label: t(`squads.focus.${value}`),
            }))}
            layout="wrap"
            value={profile.focusArea}
            disabled={busy}
            onChange={focusArea => editProfile({ focusArea })}
          />
        </>
      ) : null}
      {listed || published ? (
        <AppButton
          label={t(listed ? 'squads.listing.save' : 'squads.listing.unpublish')}
          variant={listed ? 'primary' : 'resetOutline'}
          onPress={() => void page.save()}
          disabled={busy}
        />
      ) : null}
    </SurfaceCard>
  );
}
