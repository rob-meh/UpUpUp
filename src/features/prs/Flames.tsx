import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  type ImageSourcePropType,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { colors } from '../../ui/theme';
import {
  EMBERS,
  emberKeyframes,
  FIRE_MS,
  fireKeyframes,
  fireSize,
  frameOffset,
  STILL_FRAME,
} from './flames';

const picture = require('./fire.webp') as ImageSourcePropType;

/**
 * Fire that blasts up from the bottom and burns (SPEC.md 4.5). A window as big as one frame shows
 * part of the sheet, which jumps to the next frame 30 times a second. The native driver moves it
 * outside JavaScript, so it stays smooth while the next screen loads.
 */
export function Flames({ reduceMotion }: { reduceMotion: boolean }) {
  const screen = useWindowDimensions();
  // Milliseconds since the start.
  const [clock] = useState(() => new Animated.Value(0));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // Not before the picture is there, or the blast would be over by the time it shows.
    if (reduceMotion || !loaded) return;
    const animation = Animated.timing(clock, {
      toValue: FIRE_MS,
      duration: FIRE_MS,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [reduceMotion, loaded, clock]);

  const { fire, sheet } = fireSize(screen);
  const shared = { testID: 'fire', source: picture, resizeMode: 'stretch' } as const;

  if (reduceMotion) {
    const { x, y } = frameOffset(STILL_FRAME, fire);
    return (
      <Backdrop>
        <View style={[styles.window, fire]}>
          <Image
            {...shared}
            style={[sheet, { transform: [{ translateX: x }, { translateY: y }] }]}
          />
        </View>
      </Backdrop>
    );
  }

  const follow = (inputRange: number[], outputRange: number[]) =>
    clock.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  const { times, x, y } = fireKeyframes(fire);
  return (
    <Backdrop>
      <View style={[styles.window, fire]}>
        <Animated.Image
          {...shared}
          onLoad={() => setLoaded(true)}
          style={[
            sheet,
            { transform: [{ translateX: follow(times, x) }, { translateY: follow(times, y) }] },
          ]}
        />
      </View>
      {EMBERS.map((ember) => {
        const flight = emberKeyframes(ember, screen);
        return (
          <Animated.View
            key={ember.delayMs}
            testID="ember"
            style={[
              styles.ember,
              {
                left: ember.x * screen.width,
                width: ember.size,
                height: ember.size,
                borderRadius: ember.size / 2,
                opacity: follow(flight.times, flight.opacity),
                transform: [
                  { translateX: follow(flight.times, flight.x) },
                  { translateY: follow(flight.times, flight.y) },
                ],
              },
            ]}
          />
        );
      })}
    </Backdrop>
  );
}

/** Behind the text, and out of the way of taps and VoiceOver. */
function Backdrop({ children }: { children: React.ReactNode }) {
  return (
    <View
      testID="flames"
      pointerEvents="none"
      accessibilityElementsHidden
      style={StyleSheet.absoluteFill}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  window: { position: 'absolute', bottom: 0, left: 0, overflow: 'hidden' },
  ember: { position: 'absolute', bottom: 0, backgroundColor: colors.ember },
});
