import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppTextField, PillTabs, SectionHeader } from '@core/ui';
import type { useCommunityScreen } from '../hooks/useCommunityScreen';
import { SquadDirectoryCard } from './SquadDirectoryCard';
import { SquadStateCard } from './SquadStateCard';

export function CommunityDiscovery({
  page,
}: {
  page: ReturnType<typeof useCommunityScreen>;
}) {
  const { t } = useTranslation();
  const { groups, membership, directory, pending, listings } = page;
  const placeholder = t('squads.search');
  return (
    <>
      <AppTextField
        value={directory.query}
        onChangeText={directory.setQuery}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
      />
      <PillTabs
        options={[
          ...groups.groups.map(group => ({
            value: group.id,
            label: group.name,
          })),
          { value: '', label: t('squads.discover') },
        ]}
        value={page.showingDirectory ? '' : page.selectedId ?? undefined}
        onChange={page.changeSelection}
        layout="scroll"
      />
      {page.showingDirectory ? (
        <>
          {membership.pendingError ? (
            <SquadStateCard
              error={membership.pendingError}
              onRetry={page.refresh}
            />
          ) : null}
          {pending.length ||
          page.pendingListings.loading ||
          page.pendingListings.error ? (
            <>
              <SectionHeader title={t('squads.requests.mine')} />
              {pending.map(squad => (
                <SquadDirectoryCard
                  key={squad.id}
                  squad={squad}
                  membership={membership}
                  openRoom={page.openRoom}
                />
              ))}
              {page.pendingListings.loading || page.pendingListings.error ? (
                <SquadStateCard
                  loading={page.pendingListings.loading}
                  error={page.pendingListings.error}
                  onRetry={page.refresh}
                />
              ) : null}
            </>
          ) : null}
          {listings.length || !pending.length ? (
            <SectionHeader title={t('squads.discover')} />
          ) : null}
          {listings.length ? (
            listings.map(squad => (
              <SquadDirectoryCard
                key={squad.id}
                squad={squad}
                membership={membership}
                openRoom={page.openRoom}
              />
            ))
          ) : !pending.length ? (
            <SquadStateCard
              loading={directory.loading}
              error={directory.error}
              empty={t(
                directory.query.trim()
                  ? 'squads.noResults'
                  : 'squads.emptyDirectory',
              )}
              onRetry={page.refresh}
            />
          ) : null}
        </>
      ) : null}
    </>
  );
}
