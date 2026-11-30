import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Circle, ListChecks } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { MIN_TOUCH_TARGET, SurfaceCard } from '@core/ui';
import { useDailyAnchors } from '../hooks/useDailyAnchors';

export function DailyAnchorsCard(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { anchorIds, completed, loading, error, toggle } = useDailyAnchors();

  const doneCount = completed.size;

  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <View style={[styles.header, { gap: theme.spacing.sm }]}>
        <ListChecks color={theme.colors.streak} size={18} />
        <View style={[styles.text, { gap: theme.spacing.xs }]}>
          <Text
            accessibilityRole="header"
            style={[theme.typography.h3, { color: theme.colors.textPrimary }]}
          >
            {t('anchors.title')}
          </Text>
          <Text
            style={[
              theme.typography.caption,
              styles.tabular,
              { color: theme.colors.streak },
            ]}
          >
            {t('anchors.doneCount', {
              done: doneCount,
              total: anchorIds.length,
            })}
          </Text>
        </View>
      </View>

      {anchorIds.map(id => {
        const isDone = completed.has(id);
        const label = t(`anchors.${id}`);
        return (
          <Pressable
            key={id}
            disabled={loading}
            onPress={() => toggle(id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isDone, disabled: loading }}
            accessibilityLabel={label}
            style={[
              styles.row,
              {
                backgroundColor: theme.colors.surfaceElevated,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.md,
                padding: theme.spacing.sm,
                gap: theme.spacing.sm,
              },
            ]}
          >
            {isDone ? (
              <CheckCircle2 color={theme.colors.streak} size={20} />
            ) : (
              <Circle color={theme.colors.textMuted} size={20} />
            )}
            <Text
              style={[
                theme.typography.body,
                styles.text,
                isDone ? styles.strike : undefined,
                {
                  color: isDone
                    ? theme.colors.textMuted
                    : theme.colors.textPrimary,
                },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}

      {error ? (
        <Text style={[theme.typography.micro, { color: theme.colors.reset }]}>
          {t('anchors.saveError')}
        </Text>
      ) : null}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  text: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: MIN_TOUCH_TARGET,
  },
  strike: { textDecorationLine: 'line-through' },
  tabular: { fontVariant: ['tabular-nums'] },
});
