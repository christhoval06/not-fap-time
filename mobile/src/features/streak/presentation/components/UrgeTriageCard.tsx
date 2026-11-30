import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import {
  Activity,
  Dumbbell,
  Footprints,
  Snowflake,
  Wind,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SurfaceCard } from '@core/ui';

interface UrgeTriageCardProps {
  onPressBreathe: () => void;
}

const suggestions = [
  { label: 'triage.coldWater', Icon: Snowflake, tone: 'primary' },
  { label: 'triage.pushups', Icon: Dumbbell, tone: 'streak' },
  { label: 'triage.walk', Icon: Footprints, tone: 'milestone' },
] as const;

export function UrgeTriageCard({
  onPressBreathe,
}: UrgeTriageCardProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const availableWidth = width - theme.spacing.md * 4;
  const minTileWidth = theme.spacing.xxl * 2 * Math.max(1, fontScale);
  const stackSuggestions =
    availableWidth < minTileWidth * suggestions.length + theme.spacing.sm * 2;

  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <View style={[styles.header, { gap: theme.spacing.sm }]}>
        <Activity color={theme.colors.reset} size={22} />
        <View style={[styles.copy, { gap: theme.spacing.xs }]}>
          <Text
            accessibilityRole="header"
            style={[theme.typography.h3, { color: theme.colors.textPrimary }]}
          >
            {t('triage.title')}
          </Text>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary },
            ]}
          >
            {t('triage.subtitle')}
          </Text>
        </View>
      </View>

      <AppButton
        label={t('triage.breatheCta')}
        variant="resetOutline"
        onPress={onPressBreathe}
        leading={<Wind color={theme.colors.reset} size={18} />}
      />

      <View
        style={{
          flexDirection: stackSuggestions ? 'column' : 'row',
          gap: theme.spacing.sm,
        }}
      >
        {suggestions.map(({ label, Icon, tone }) => (
          <View
            key={label}
            style={[
              styles.suggestion,
              stackSuggestions ? styles.listItem : styles.tile,
              {
                backgroundColor: theme.colors.surfaceElevated,
                borderRadius: theme.radii.md,
                padding: theme.spacing.sm,
                gap: theme.spacing.sm,
              },
            ]}
          >
            <Icon color={theme.colors[tone]} size={18} />
            <Text
              style={[
                theme.typography.caption,
                stackSuggestions ? styles.listLabel : styles.tileLabel,
                { color: theme.colors.textPrimary },
              ]}
            >
              {t(label)}
            </Text>
          </View>
        ))}
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  copy: { flex: 1 },
  suggestion: { alignItems: 'center' },
  listItem: { flexDirection: 'row' },
  listLabel: { flex: 1 },
  tile: { flex: 1 },
  tileLabel: { textAlign: 'center', alignSelf: 'stretch' },
});
