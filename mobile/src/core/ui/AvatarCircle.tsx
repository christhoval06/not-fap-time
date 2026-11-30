import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from '@core/theme';

interface AvatarCircleProps {
  size: number;
  /** Photo to show; takes precedence over `icon`. */
  imageUri?: string;
  icon?: React.ReactNode;
  /** Accent used for the icon background tint and ring. */
  tint?: string;
  accessibilityLabel?: string;
}

export function AvatarCircle({
  size,
  imageUri,
  icon,
  tint,
  accessibilityLabel,
}: AvatarCircleProps): React.JSX.Element {
  const { theme } = useTheme();
  const accent = tint ?? theme.colors.streak;

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: imageUri
            ? theme.colors.surfaceElevated
            : `${accent}1F`,
          borderColor: imageUri ? theme.colors.border : `${accent}55`,
        },
      ]}
    >
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={{ width: size, height: size }}
          resizeMode="cover"
        />
      ) : (
        icon
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
