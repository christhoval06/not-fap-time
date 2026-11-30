import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, Check, ImagePlus, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import {
  AppButton,
  AvatarIcon,
  MIN_TOUCH_TARGET,
  SectionHeader,
  SurfaceCard,
  useAvatarToneColor,
} from '@core/ui';
import {
  AVATAR_ICON_IDS,
  AVATAR_TONE_IDS,
} from '@features/profile/domain/entities/Avatar';
import { UseAvatarState } from '../hooks/useAvatar';
import { AvatarView } from './AvatarView';

type AvatarPickerModalProps = Pick<
  UseAvatarState,
  | 'draft'
  | 'draftPreset'
  | 'editing'
  | 'photosEnabled'
  | 'busy'
  | 'error'
  | 'closeEditor'
  | 'selectIcon'
  | 'selectTone'
  | 'pickPhoto'
  | 'removePhoto'
  | 'save'
>;

export function AvatarPickerModal({
  draft,
  draftPreset,
  editing,
  photosEnabled,
  busy,
  error,
  closeEditor,
  selectIcon,
  selectTone,
  pickPhoto,
  removePhoto,
  save,
}: AvatarPickerModalProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const toneColor = useAvatarToneColor();
  const usingPhoto = draft.kind === 'photo';
  const presetColor = toneColor(draftPreset.toneId);

  return (
    <Modal
      visible={editing}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={closeEditor}
    >
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[styles.flex, { backgroundColor: theme.colors.background }]}
      >
        <ScrollView
          contentContainerStyle={{
            padding: theme.spacing.md,
            gap: theme.spacing.lg,
          }}
        >
          <View style={[styles.center, { gap: theme.spacing.sm }]}>
            <Text
              accessibilityRole="header"
              style={[theme.typography.h2, { color: theme.colors.textPrimary }]}
            >
              {t('profile.avatar.title')}
            </Text>
            <AvatarView
              avatar={draft}
              size={112}
              accessibilityLabel={t('profile.avatar.preview')}
            />
          </View>

          {photosEnabled ? (
            <SurfaceCard style={{ gap: theme.spacing.sm }}>
              <AppButton
                label={t('profile.avatar.choosePhoto')}
                variant="secondary"
                onPress={() => void pickPhoto('library')}
                disabled={busy}
                leading={<ImagePlus color={theme.colors.streak} size={18} />}
              />
              <AppButton
                label={t('profile.avatar.takePhoto')}
                variant="secondary"
                onPress={() => void pickPhoto('camera')}
                disabled={busy}
                leading={<Camera color={theme.colors.streak} size={18} />}
              />
              {usingPhoto ? (
                <AppButton
                  label={t('profile.avatar.removePhoto')}
                  variant="secondary"
                  onPress={removePhoto}
                  disabled={busy}
                  leading={<Trash2 color={theme.colors.streak} size={18} />}
                />
              ) : null}
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t('profile.avatar.photoNote')}
              </Text>
            </SurfaceCard>
          ) : null}

          <View style={{ gap: theme.spacing.sm }}>
            <SectionHeader title={t('profile.avatar.iconTitle')} />
            <View style={[styles.grid, { gap: theme.spacing.sm }]}>
              {AVATAR_ICON_IDS.map(id => {
                const selected = !usingPhoto && draftPreset.iconId === id;
                return (
                  <Pressable
                    key={id}
                    onPress={() => selectIcon(id)}
                    accessibilityRole="radio"
                    accessibilityLabel={t(`profile.avatar.icons.${id}`)}
                    accessibilityState={{ selected }}
                    style={[
                      styles.iconCell,
                      {
                        borderRadius: theme.radii.md,
                        backgroundColor: selected
                          ? `${presetColor}1F`
                          : theme.colors.surface,
                        borderColor: selected
                          ? presetColor
                          : theme.colors.border,
                      },
                    ]}
                  >
                    <AvatarIcon
                      id={id}
                      size={24}
                      color={
                        selected ? presetColor : theme.colors.textSecondary
                      }
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: theme.spacing.sm }}>
            <SectionHeader title={t('profile.avatar.colorTitle')} />
            <View style={[styles.row, { gap: theme.spacing.md }]}>
              {AVATAR_TONE_IDS.map(tone => {
                const selected = !usingPhoto && draftPreset.toneId === tone;
                const color = toneColor(tone);
                return (
                  <Pressable
                    key={tone}
                    onPress={() => selectTone(tone)}
                    accessibilityRole="radio"
                    accessibilityLabel={t(`profile.avatar.tones.${tone}`)}
                    accessibilityState={{ selected }}
                    style={[
                      styles.toneHit,
                      {
                        borderRadius: theme.radii.pill,
                        borderColor: selected ? color : 'transparent',
                      },
                    ]}
                  >
                    <View style={[styles.toneDot, { backgroundColor: color }]}>
                      {selected ? (
                        <Check color={theme.colors.background} size={16} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {error ? (
            <Text
              accessibilityRole="alert"
              style={[theme.typography.caption, { color: theme.colors.reset }]}
            >
              {t(
                error === 'pick'
                  ? 'profile.avatar.pickError'
                  : 'profile.avatar.saveError',
              )}
            </Text>
          ) : null}

          <View style={[styles.row, { gap: theme.spacing.sm }]}>
            <View style={styles.flex}>
              <AppButton
                label={t('profile.avatar.cancel')}
                variant="secondary"
                onPress={closeEditor}
              />
            </View>
            <View style={styles.flex}>
              <AppButton
                label={t('profile.avatar.save')}
                onPress={() => void save()}
                busy={busy}
                disabled={busy}
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  iconCell: {
    width: 56,
    height: 56,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toneHit: {
    width: MIN_TOUCH_TARGET + 4,
    height: MIN_TOUCH_TARGET + 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toneDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
