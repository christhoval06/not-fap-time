import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { StatusBadge } from '@core/ui';
import { SquadProfile } from '../../domain/entities/Squad';

export function SquadProfileSummary({
  description,
  focusArea,
  tags,
}: SquadProfile) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  return (
    <View style={{ gap: theme.spacing.sm }}>
      {description ? (
        <Text
          style={[theme.typography.body, { color: theme.colors.textSecondary }]}
        >
          {description}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.xs,
        }}
      >
        <StatusBadge
          label={t(`squads.focus.${focusArea}`)}
          tone="primary"
          outlined
        />
        {tags.map(tag => (
          <StatusBadge key={tag} label={t(`squads.tags.${tag}`)} />
        ))}
      </View>
    </View>
  );
}
