import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Quote } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { StatusBadge, SurfaceCard } from '@core/ui';
import { pickDailyQuote } from '@features/streak/domain/entities/DailyQuote';

const COLLAPSED_LINES = 2;

/** Today's quote. Shows two lines; a tap reveals the rest. */
export function QuoteBanner(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const quoteId = useMemo(() => pickDailyQuote(), []);

  const text = t(`streak.quotes.${quoteId}.text`);
  const tag = t(`streak.quotes.${quoteId}.tag`);

  return (
    <Pressable
      onPress={() => setExpanded(v => !v)}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityLabel={t('streak.quoteA11y', { quote: text })}
      accessibilityHint={
        expanded ? t('streak.quoteCollapseHint') : t('streak.quoteExpandHint')
      }
    >
      <SurfaceCard style={styles.card}>
        <View style={styles.row}>
          <Quote color={theme.colors.streak} size={16} />
          <Text
            numberOfLines={expanded ? undefined : COLLAPSED_LINES}
            style={[
              theme.typography.caption,
              styles.quoteText,
              { color: theme.colors.textSecondary },
            ]}
          >
            {text}
          </Text>
          <StatusBadge label={tag} tone="streak" />
        </View>
      </SurfaceCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 10, paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  quoteText: { flex: 1, fontStyle: 'italic' },
});
