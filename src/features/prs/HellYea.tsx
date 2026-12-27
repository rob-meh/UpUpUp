import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { Flames } from './Flames';

const { showMs, ignoreTapsMs, popMs, popFrom, text } = sizes.hellYea;
const LABEL = 'HELL YEA!';

type Props = {
  reduceMotion: boolean;
  /** Called once, after about 2 seconds or on a tap. Only the first one passed is used. */
  onDone: () => void;
};

/** The full-screen orange celebration of a new best (SPEC.md 4.5). */
export function HellYea({ reduceMotion, onDone }: Props) {
  const [shownAt] = useState(() => Date.now());
  // The timer and a tap share this, so only one of them counts.
  const [finish] = useState(() => {
    let done = false;
    return () => {
      if (done) return;
      done = true;
      onDone();
    };
  });
  const [scale] = useState(() => new Animated.Value(reduceMotion ? 1 : popFrom));

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    // VoiceOver isn't told that the screen changed, so it is given the words to read.
    AccessibilityInfo.announceForAccessibility(LABEL);
    const timer = setTimeout(finish, showMs);
    return () => clearTimeout(timer);
  }, [finish]);

  useEffect(() => {
    if (reduceMotion) return;
    Animated.timing(scale, {
      toValue: 1,
      duration: popMs,
      easing: Easing.out(Easing.back(2)),
      useNativeDriver: true,
    }).start();
  }, [reduceMotion, scale]);

  function tap() {
    // The second tap of a double tap on Save must not skip it.
    if (Date.now() - shownAt >= ignoreTapsMs) finish();
  }

  return (
    // `accessibilityViewIsModal`: VoiceOver leaves the form behind it alone.
    <View testID="hell-yea" accessibilityViewIsModal style={styles.overlay}>
      {/* Dark clock and battery, to read on orange. */}
      <StatusBar style="dark" />
      {/* First, so they are drawn behind the text. */}
      <Flames reduceMotion={reduceMotion} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={LABEL}
        onPress={tap}
        style={styles.fill}
      >
        <Animated.Text
          testID="hell-yea-text"
          // Large already; scaled up further it wouldn't fit.
          allowFontScaling={false}
          style={[styles.text, { transform: [{ scale }] }]}
        >
          {LABEL}
        </Animated.Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: colors.accent },
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: sizes.screenPadding,
  },
  text: { ...text, color: colors.onAccent, textAlign: 'center' },
});
