import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

/** How long the fire waits for its picture. After this it starts anyway. */
const LOAD_WAIT_MS = 300;

const picture = require('./fire.webp') as ImageSourcePropType;

/** Fire that blasts up from the bottom and burns (SPEC.md 4.5). */
export function Flames({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <View
      testID="flames"
      // Out of the way of taps and VoiceOver.
      pointerEvents="none"
      accessibilityElementsHidden
      style={StyleSheet.absoluteFill}
    >
      {reduceMotion ? <StillFire /> : <Burning />}
    </View>
  );
}

function StillFire() {
  const { fire, sheet } = fireSize(useWindowDimensions());
  const { x, y } = frameOffset(STILL_FRAME, fire);
  return (
    <View style={[styles.window, fire]}>
      <Image
        testID="fire"
        source={picture}
        resizeMode="stretch"
        style={[sheet, { transform: [{ translateX: x }, { translateY: y }] }]}
      />
    </View>
  );
}

/**
 * A window as big as one frame shows part of the sheet, which jumps to the next frame 30 times a
 * second. The native driver moves it outside JavaScript, so it stays smooth while the next screen
 * loads.
 */
function Burning() {
  const { width, height } = useWindowDimensions();
  // Milliseconds since the start.
  const [clock] = useState(() => new Animated.Value(0));
  const animation = useRef<Animated.CompositeAnimation | null>(null);

  // Doesn't redraw anything, so the running animation keeps the views it is attached to.
  const start = useCallback(() => {
    if (animation.current) return;
    animation.current = Animated.timing(clock, {
      toValue: FIRE_MS,
      duration: FIRE_MS,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animation.current.start();
  }, [clock]);

  useEffect(() => {
    // `onLoad` starts it, so the blast isn't over by the time the picture shows. The timer is for
    // when `onLoad` is late or never comes.
    const timer = setTimeout(start, LOAD_WAIT_MS);
    return () => {
      clearTimeout(timer);
      animation.current?.stop();
      animation.current = null;
    };
  }, [start]);

  const { fire, sheet, moves, embers } = useMemo(() => {
    const follow = (inputRange: number[], outputRange: number[]) =>
      clock.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
    const size = fireSize({ width, height });
    const { times, x, y } = fireKeyframes(size.fire);
    return {
      ...size,
      moves: [{ translateX: follow(times, x) }, { translateY: follow(times, y) }],
      embers: EMBERS.map((ember) => {
        const flight = emberKeyframes(ember, { width, height });
        return {
          left: ember.x * width,
          width: ember.size,
          height: ember.size,
          borderRadius: ember.size / 2,
          opacity: follow(flight.times, flight.opacity),
          transform: [
            { translateX: follow(flight.times, flight.x) },
            { translateY: follow(flight.times, flight.y) },
          ],
        };
      }),
    };
  }, [clock, width, height]);

  return (
    <>
      <View style={[styles.window, fire]}>
        <Animated.Image
          testID="fire"
          source={picture}
          resizeMode="stretch"
          onLoad={start}
          style={[sheet, { transform: moves }]}
        />
      </View>
      {embers.map((ember, i) => (
        <Animated.View key={i} testID="ember" style={[styles.ember, ember]} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  window: { position: 'absolute', bottom: 0, left: 0, overflow: 'hidden' },
  ember: { position: 'absolute', bottom: 0, backgroundColor: colors.ember },
});
