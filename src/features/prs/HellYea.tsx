import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  type ImageSourcePropType,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  View,
} from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { Flames } from './Flames';

const { showMs, ignoreTapsMs, popMs, popFrom, text, outline, drop } = sizes.hellYea;
const LABEL = 'HELL YEA!';
// One seamless tile, 72 points wide on every iPhone: React Native picks the `@2x` or `@3x` file.
const diamondPlate = require('./diamondPlate.png') as ImageSourcePropType;

// React Native can't outline text on iOS, so dark copies of it stand around it: half a circle above,
// and half a circle lower down, which makes the letters look raised.
const OUTLINE = [
  { from: Math.PI, down: 0 },
  { from: 0, down: drop },
].flatMap(({ from, down }) =>
  Array.from({ length: 7 }, (_, i) => {
    const angle = from + (i / 6) * Math.PI;
    return { left: outline * Math.cos(angle), top: outline * Math.sin(angle) + down };
  }),
);

type Props = {
  reduceMotion: boolean;
  /** Called once, after about 2 seconds or on a tap. Only the first one passed is used. */
  onDone: () => void;
};

/** The full-screen celebration of a new best (SPEC.md 4.5). */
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
      {/* The steel and the fire come first, so they are drawn behind the text. */}
      <Image
        testID="diamond-plate"
        source={diamondPlate}
        resizeMode="repeat"
        style={styles.plate}
      />
      <Flames reduceMotion={reduceMotion} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={LABEL}
        onPress={tap}
        style={styles.fill}
      >
        <Animated.View testID="hell-yea-text" style={[styles.words, { transform: [{ scale }] }]}>
          {OUTLINE.map(({ left, top }, i) => (
            // The same width as the text on top, so they break into lines at the same place.
            <Words key={i} style={[styles.outline, { left, right: -left, top }]} />
          ))}
          <Words style={styles.text} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

function Words({ style }: { style: StyleProp<TextStyle> }) {
  return (
    // Large already; scaled up further it wouldn't fit.
    <Text allowFontScaling={false} style={[styles.letters, style]}>
      {LABEL}
    </Text>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: colors.steel },
  // Its own size is one tile, so the full size has to be spelled out.
  plate: { position: 'absolute', width: '100%', height: '100%' },
  fill: {
    flex: 1,
    justifyContent: 'center',
    padding: sizes.screenPadding,
  },
  words: { alignSelf: 'stretch' },
  letters: { ...text, textAlign: 'center' },
  outline: { position: 'absolute', color: colors.hellYeaOutline },
  text: { color: colors.hellYeaText },
});
