import { memo } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { type Feedback, usePressFeedback, useReduceMotion } from './usePressFeedback';

export type Look = 'flat' | 'raised' | 'rubber' | 'clicker' | 'pad';

const feedback: Record<Look, Feedback> = {
  // Today's button: a light vibration on release.
  flat: { up: 'Light', rise: 0 },
  // Sinks onto its base, and springs back with a slight overshoot.
  raised: { down: 'Medium', rise: { stiffness: 900, damping: 32, mass: 0.6 } },
  // Loose spring, so it wobbles.
  rubber: { down: 'Soft', rise: { stiffness: 500, damping: 11, mass: 0.6 } },
  // Two clicks, like a mouse button, and no bounce.
  clicker: { down: 'Rigid', up: 'Light', rise: 50 },
  // Doesn't move: the light fades out.
  pad: { down: 'Heavy', rise: 220 },
};

type Props = { look: Look; name: string; onPress: () => void };

export function TactileButton({ look, name, onPress }: Props) {
  const { pressed, handlers } = usePressFeedback(feedback[look], onPress);
  const reduceMotion = useReduceMotion();

  return (
    // The Pressable itself never moves, so the tap area stays the same. Only what is inside moves.
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, add 1`}
      {...handlers}
      style={[styles.button, look === 'clicker' && styles.housing]}
    >
      <Visual look={look} pressed={pressed} reduceMotion={reduceMotion} />
    </Pressable>
  );
}

type VisualProps = { look: Look; pressed: Animated.Value; reduceMotion: boolean };

// `memo`: a tap redraws the count but not this, so nothing disturbs an animation that is running.
const Visual = memo(function Visual({ look, pressed, reduceMotion }: VisualProps) {
  const slide = (to: number) => pressed.interpolate({ inputRange: [0, 1], outputRange: [0, to] });
  const travel = look === 'raised' ? RAISED_TRAVEL : look === 'clicker' ? CLICKER_TRAVEL : 0;
  // With Reduce Motion the button stays put and only gets darker, or lights up.
  const movement = reduceMotion
    ? undefined
    : look === 'rubber'
      ? {
          transform: [
            { scale: pressed.interpolate({ inputRange: [0, 1], outputRange: [1, 0.93] }) },
          ],
        }
      : { transform: [{ translateY: slide(travel) }] };

  return (
    <>
      {look === 'pad' && <Animated.View style={[styles.glow, { opacity: pressed }]} />}
      <View style={styles.well}>
        {travel > 0 && (
          <View style={[styles.base, { top: travel }]}>
            <View style={styles.baseShade} />
          </View>
        )}
        <Animated.View
          style={[styles.face, { marginBottom: travel }, travel > 0 && styles.lit, movement]}
        >
          {look !== 'flat' && (
            <Animated.View
              style={[
                styles.shade,
                look === 'pad' && styles.dent,
                { opacity: look === 'pad' ? pressed : slide(reduceMotion ? 0.3 : 0.14) },
              ]}
            />
          )}
          <Text allowFontScaling={false} style={styles.label}>
            +1
          </Text>
        </Animated.View>
      </View>
    </>
  );
});

// How far the face moves down, in pt.
const RAISED_TRAVEL = 10;
const CLICKER_TRAVEL = 4;

const radius = sizes.mainButton.borderRadius;
// A theme color with some transparency, as #RRGGBBAA.
const faded = (color: string, alpha: string) => `${color}${alpha}`;

const styles = StyleSheet.create({
  button: { flex: 1, minHeight: sizes.minTouch, borderRadius: radius },
  // The clicker sits in a dark frame.
  housing: {
    padding: 6,
    borderRadius: radius + 6,
    backgroundColor: colors.tabBarBorder,
    boxShadow: `inset 0 2px 5px ${colors.background}`,
  },
  well: { flex: 1 },
  // The side of the key: the accent color, darkened.
  base: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius,
    overflow: 'hidden',
    backgroundColor: colors.accent,
  },
  baseShade: { flex: 1, backgroundColor: colors.background, opacity: 0.45 },
  face: {
    flex: 1,
    borderRadius: radius,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Light catching the top edge.
  lit: { boxShadow: `inset 0 2px 0 ${faded(colors.text, '66')}` },
  shade: { ...StyleSheet.absoluteFill, borderRadius: radius, backgroundColor: colors.background },
  // A shadow inside the top edge makes the pad look pushed in.
  dent: {
    backgroundColor: faded(colors.background, '26'),
    boxShadow: `inset 0 8px 16px ${faded(colors.background, 'B3')}`,
  },
  glow: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius,
    boxShadow: `0 0 18px 3px ${colors.accent}`,
  },
  label: {
    color: colors.onAccent,
    fontSize: 44,
    fontWeight: sizes.bigButton.fontWeight,
  },
});
