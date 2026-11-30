import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SurfaceCard } from '@core/ui';

interface SlipConfirmModalProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SlipConfirmModal({
  visible,
  onCancel,
  onConfirm,
}: SlipConfirmModalProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View
        style={[
          styles.backdrop,
          {
            backgroundColor: `${theme.colors.background}E6`,
            padding: theme.spacing.lg,
          },
        ]}
      >
        <SurfaceCard elevated style={{ gap: theme.spacing.md }}>
          <Text
            accessibilityRole="header"
            style={[theme.typography.h2, { color: theme.colors.textPrimary }]}
          >
            {t('profile.slip.confirmTitle')}
          </Text>
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textSecondary },
            ]}
          >
            {t('profile.slip.confirmBody')}
          </Text>
          <View style={[styles.actions, { gap: theme.spacing.sm }]}>
            <View style={styles.flex}>
              <AppButton
                label={t('profile.slip.cancel')}
                variant="secondary"
                onPress={onCancel}
              />
            </View>
            <View style={styles.flex}>
              <AppButton
                label={t('profile.slip.confirm')}
                onPress={onConfirm}
              />
            </View>
          </View>
        </SurfaceCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap' },
  flex: { flexGrow: 1, flexBasis: 120 },
});
