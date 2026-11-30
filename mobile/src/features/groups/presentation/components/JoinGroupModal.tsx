import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SurfaceCard } from '@core/ui';

interface JoinGroupModalProps {
  visible: boolean;
  joining: boolean;
  failed: boolean;
  onSubmit: (code: string) => void;
  onClose: () => void;
}

export function JoinGroupModal({
  visible,
  joining,
  failed,
  onSubmit,
  onClose,
}: JoinGroupModalProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [code, setCode] = useState('');

  const close = () => {
    setCode('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View
        style={[
          styles.backdrop,
          { backgroundColor: `${theme.colors.background}E6`, padding: theme.spacing.lg },
        ]}
      >
        <SurfaceCard elevated style={{ gap: theme.spacing.md }}>
          <Text style={[theme.typography.h2, { color: theme.colors.textPrimary }]}>
            {t('groups.joinTitle')}
          </Text>
          <TextInput
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={9}
            placeholder={t('groups.joinPlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            style={[
              theme.typography.body,
              styles.input,
              {
                color: theme.colors.textPrimary,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.md,
                padding: theme.spacing.sm,
              },
            ]}
          />
          {failed ? (
            <Text style={[theme.typography.caption, { color: theme.colors.reset }]}>
              {t('groups.joinError')}
            </Text>
          ) : null}
          <View style={[styles.actions, { gap: theme.spacing.sm }]}>
            <View style={styles.flexOne}>
              <AppButton label={t('streak.cancel')} variant="secondary" onPress={close} />
            </View>
            <View style={styles.flexOne}>
              <AppButton
                label={t('groups.joinConfirm')}
                disabled={joining || !code.trim()}
                onPress={() => onSubmit(code)}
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
  input: { borderWidth: 1, minHeight: 44 },
  actions: { flexDirection: 'row' },
  flexOne: { flex: 1 },
});
