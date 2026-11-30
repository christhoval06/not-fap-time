import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { ChevronDown, ListFilter } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SurfaceCard } from '@core/ui';
import type { FeedSquad } from '../../domain/entities/FeedEntry';

export function FeedSquadPicker({
  squads,
  selected,
  onSelect,
  filter = false,
  disabled = false,
  heading,
}: {
  squads: FeedSquad[];
  selected?: string;
  onSelect: (id?: string) => void;
  filter?: boolean;
  disabled?: boolean;
  heading?: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const { theme } = useTheme();
  const { t } = useTranslation();
  const Icon = filter ? ListFilter : ChevronDown;
  const current = squads.find(squad => squad.id === selected);
  const pick = (id?: string) => {
    onSelect(id);
    setExpanded(false);
  };
  const button = (
    <AppButton
      variant="secondary"
      label={filter ? t('feed.filter') : current?.name ?? t('feed.chooseSquad')}
      disabled={disabled || squads.length === 0}
      onPress={() => setExpanded(value => !value)}
      leading={<Icon size={theme.spacing.md} color={theme.colors.streak} />}
      accessibilityLabel={t(
        filter ? 'feed.filterLabel' : 'feed.chooseSquadLabel',
        {
          name:
            current?.name ?? t(filter ? 'feed.allSquads' : 'feed.chooseSquad'),
        },
      )}
    />
  );
  return (
    <View style={{ gap: theme.spacing.sm }}>
      {heading ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: theme.spacing.sm,
          }}
        >
          {heading}
          {button}
        </View>
      ) : (
        button
      )}
      {filter && current ? (
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary },
          ]}
        >
          {current.name}
        </Text>
      ) : null}
      {expanded ? (
        <SurfaceCard elevated style={{ gap: theme.spacing.sm }}>
          {filter ? (
            <AppButton
              variant={selected ? 'secondary' : 'primary'}
              label={t('feed.allSquads')}
              onPress={() => pick()}
            />
          ) : null}
          {squads.map(squad => (
            <AppButton
              key={squad.id}
              disabled={disabled}
              variant={squad.id === selected ? 'primary' : 'secondary'}
              label={squad.name}
              onPress={() => pick(squad.id)}
            />
          ))}
        </SurfaceCard>
      ) : null}
    </View>
  );
}
