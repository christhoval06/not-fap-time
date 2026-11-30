import React, { useEffect, useState } from 'react';
import { Animated, StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import { useTheme } from '@core/theme';
import { useTypewriter } from '../hooks/useTypewriter';

interface TypewriterTextProps {
  text: string;
  active: boolean;
  reducedMotion: boolean;
  style?: StyleProp<TextStyle>;
}

const CARET_BLINK_MS = 450;

/**
 * Types `text` out character by character. The full text is laid out
 * invisibly underneath so the block never changes height while typing, and
 * screen readers always get the complete sentence.
 */
export function TypewriterText({
  text,
  active,
  reducedMotion,
  style,
}: TypewriterTextProps): React.JSX.Element {
  const { theme } = useTheme();
  const { visible, done } = useTypewriter(text, active, reducedMotion);
  const [caret] = useState(() => new Animated.Value(1));
  const showCaret = active && !done && !reducedMotion;

  useEffect(() => {
    if (!showCaret) {
      return;
    }
    const blink = Animated.loop(
      Animated.sequence([
        Animated.timing(caret, { toValue: 0, duration: CARET_BLINK_MS, useNativeDriver: true }),
        Animated.timing(caret, { toValue: 1, duration: CARET_BLINK_MS, useNativeDriver: true }),
      ]),
    );
    blink.start();
    return () => blink.stop();
  }, [caret, showCaret]);

  return (
    <View accessible accessibilityRole="text" accessibilityLabel={text}>
      <Text style={[style, styles.hidden]} importantForAccessibility="no">
        {text}
      </Text>
      <View style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants">
        <Text style={style}>
          {visible}
          {showCaret ? (
            <Animated.View
              style={[
                styles.caret,
                { backgroundColor: theme.colors.streak, opacity: caret },
              ]}
            />
          ) : null}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  caret: { width: 2, height: 16, marginStart: 2 },
});
