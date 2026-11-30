import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import {
  HANDLE_MAX_LENGTH,
  HANDLE_MIN_LENGTH,
} from '@features/profile/domain/entities/Handle';
import type { UsernameEditor } from '../hooks/useUsernameEditor';

type UsernameFieldProps = Pick<
  UsernameEditor,
  'value' | 'setValue' | 'check' | 'checking' | 'saving'
>;

export function UsernameField({
  value,
  setValue,
  check,
  checking,
  saving,
}: UsernameFieldProps): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, typography, radii } = theme;
  const hint = t('profile.username.inputHint', {
    min: HANDLE_MIN_LENGTH,
    max: HANDLE_MAX_LENGTH,
  });
  const statusKey = checking
    ? 'profile.username.check.checking'
    : check?.kind === 'invalid'
    ? `profile.username.check.invalid.${check.problem}`
    : check && `profile.username.check.${check.kind}`;
  const statusColor =
    check?.kind === 'available' ? colors.streak : colors.textSecondary;

  return (
    <View style={{ gap: spacing.sm }}>
      <TextInput
        accessibilityLabel={t('profile.username.inputLabel')}
        accessibilityHint={hint}
        accessibilityState={{ disabled: saving }}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        maxLength={HANDLE_MAX_LENGTH}
        value={value}
        onChangeText={setValue}
        editable={!saving}
        selectionColor={colors.primary}
        style={[
          typography.body,
          {
            color: colors.textPrimary,
            backgroundColor: colors.background,
            borderRadius: radii.md,
            padding: spacing.md,
          },
        ]}
      />
      <Text style={[typography.caption, { color: colors.textSecondary }]}>
        {hint}
      </Text>
      {statusKey && (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.caption, { color: statusColor }]}
        >
          {t(statusKey, {
            min: HANDLE_MIN_LENGTH,
            max: HANDLE_MAX_LENGTH,
          })}
        </Text>
      )}
    </View>
  );
}
