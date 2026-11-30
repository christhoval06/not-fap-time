import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Phone, Users, Wind } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { MIN_TOUCH_TARGET, SectionHeader } from '@core/ui';

interface QuickHelpCardProps {
  onBreathe: () => void;
  onCallCrisisLine: () => void;
  onOpenBuddy: () => void;
}

interface HelpAction {
  key: string;
  label: string;
  hint: string;
  icon: React.ReactNode;
  onPress: () => void;
}

/** One-tap help, placed near the top so it is never more than a glance away. */
export function QuickHelpCard({
  onBreathe,
  onCallCrisisLine,
  onOpenBuddy,
}: QuickHelpCardProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const iconColor = theme.colors.textPrimary;

  const actions: HelpAction[] = [
    {
      key: 'breathe',
      label: t('profile.help.breathe'),
      hint: t('profile.help.breatheHint'),
      icon: <Wind color={iconColor} size={18} />,
      onPress: onBreathe,
    },
    {
      key: 'crisis',
      label: t('profile.help.crisis'),
      hint: t('profile.help.crisisHint', {
        phone: t('profile.help.crisisPhone'),
      }),
      icon: <Phone color={iconColor} size={18} />,
      onPress: onCallCrisisLine,
    },
    {
      key: 'buddy',
      label: t('profile.help.buddy'),
      hint: t('profile.help.buddyHint'),
      icon: <Users color={iconColor} size={18} />,
      onPress: onOpenBuddy,
    },
  ];

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader title={t('profile.help.title')} />
      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        {actions.map(action => (
          <Pressable
            key={action.key}
            onPress={action.onPress}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityHint={action.hint}
            style={({ pressed }) => [
              styles.action,
              {
                backgroundColor: pressed
                  ? theme.colors.surfaceElevated
                  : theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.md,
                paddingHorizontal: theme.spacing.sm,
                paddingVertical: theme.spacing.sm,
                gap: theme.spacing.xs,
              },
            ]}
          >
            {action.icon}
            <Text
              style={[
                theme.typography.caption,
                styles.label,
                { color: theme.colors.textPrimary },
              ]}
            >
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  action: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 96,
    minHeight: MIN_TOUCH_TARGET + 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { textAlign: 'center' },
});
