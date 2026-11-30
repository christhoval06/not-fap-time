import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SurfaceCard } from '@core/ui';
import {
  HANDLE_CHANGE_COOLDOWN_DAYS,
  MAX_HANDLE_CHANGES,
} from '@features/profile/domain/entities/HandleChangePolicy';
import type { UsernameEditor } from '../hooks/useUsernameEditor';
import { UsernameField } from './UsernameField';

interface UsernameModalProps {
  editor: UsernameEditor;
}

export function UsernameModal({
  editor,
}: UsernameModalProps): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;
  const { saving } = editor;

  return (
    <Modal
      visible={editor.visible}
      transparent
      animationType="fade"
      onRequestClose={editor.close}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, backgroundColor: `${colors.background}E6` }}
      >
        <ScrollView
          accessibilityViewIsModal
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            padding: spacing.lg,
          }}
        >
          <SurfaceCard elevated style={{ gap: spacing.sm }}>
            <Text
              accessibilityRole="header"
              style={[typography.h2, { color: colors.textPrimary }]}
            >
              {t('profile.username.editorTitle')}
            </Text>
            <UsernameField {...editor} />
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {t('profile.username.limit.warning', {
                max: MAX_HANDLE_CHANGES,
                days: HANDLE_CHANGE_COOLDOWN_DAYS,
              })}
            </Text>
            {editor.saveError && (
              <Text
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                style={[typography.caption, { color: colors.reset }]}
              >
                {t(editor.saveError)}
              </Text>
            )}
            <AppButton
              label={t(
                saving ? 'profile.username.saving' : 'profile.username.save',
              )}
              onPress={() => void editor.save()}
              disabled={!editor.canSave}
              leading={
                saving ? (
                  <ActivityIndicator color={colors.onPrimary} />
                ) : undefined
              }
            />
            <AppButton
              label={t('profile.username.cancel')}
              variant="secondary"
              onPress={editor.close}
              disabled={saving}
            />
          </SurfaceCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
