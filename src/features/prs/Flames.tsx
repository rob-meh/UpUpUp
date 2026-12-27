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
import { BLEED, FLAMES, FLAMES_MS, flameKeyframes, LAYERS, placeFlame, REST } from './flames';

// One white flame. `tintColor` gives it each layer's color.
const picture = require('./flame.png') as ImageSourcePropType;
const layerNames = ['flameOuter', 'flameInner', 'flameCore'] as const;

/**
 * Flames that shoot up from the bottom and flicker (SPEC.md 4.5). One clock moves all of them. The
 * native driver runs it outside JavaScript, so it stays smooth while the next screen loads.
 */
export function Flames({ reduceMotion }: { reduceMotion: boolean }) {
  const screen = useWindowDimensions();
  // Milliseconds since the start.
  const [clock] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduceMotion) return;
    const animation = Animated.timing(clock, {
      toValue: FLAMES_MS,
      duration: FLAMES_MS,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [reduceMotion, clock]);

  return (
    <View
      testID="flames"
      pointerEvents="none"
      accessibilityElementsHidden
      style={StyleSheet.absoluteFill}
    >
      {/* Layer by layer, not flame by flame, so the flames melt into one fire. */}
      {layerNames.map((name) =>
        FLAMES.map((flame) => {
          const layer = LAYERS[name];
          const place = placeFlame(flame, layer, screen);
          const shared = {
            testID: 'flame',
            source: picture,
            resizeMode: 'stretch',
          } as const;
          const look = [styles.flame, place, { tintColor: colors[name] }];
          const scaleX = flame.mirrored ? -1 : 1;
          const key = `${name} ${flame.x}`;

          if (reduceMotion) {
            const transform = [{ translateY: REST.down }, { scaleX }, { scaleY: REST.stretch }];
            return <Image key={key} {...shared} style={[look, { transform }]} />;
          }
          const { times, down, stretch, lean } = flameKeyframes(flame, layer, place.height);
          const follow = <T extends number | string>(outputRange: T[]) =>
            clock.interpolate({ inputRange: times, outputRange, extrapolate: 'clamp' });
          const transform = [
            { translateY: follow(down) },
            { rotate: follow(lean.map((degrees) => `${degrees}deg`)) },
            { scaleX },
            { scaleY: follow(stretch) },
          ];
          return <Animated.Image key={key} {...shared} style={[look, { transform }]} />;
        }),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // It stretches and leans from its base, which stays below the edge of the screen.
  flame: { position: 'absolute', bottom: -BLEED, transformOrigin: 'bottom' },
});
