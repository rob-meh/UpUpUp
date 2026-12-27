import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

type Impact = keyof typeof Haptics.ImpactFeedbackStyle;

export type Feedback = {
  /** Vibration as the finger lands. */
  down?: Impact;
  /** Vibration as the finger lifts and the tap counts. */
  up?: Impact;
  /** How the button comes back up: a spring, or a plain slide of so many ms. */
  rise: { stiffness: number; damping: number; mass: number } | number;
};

// Long enough to read as movement, short enough to land with the vibration.
const DOWN_MS = 40;

function vibrate(impact: Impact | undefined) {
  // Not awaited, so nothing waits for the vibration.
  if (impact) Haptics.impactAsync(Haptics.ImpactFeedbackStyle[impact]).catch(() => {});
}

export function useReduceMotion() {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);
  return reduceMotion;
}

/**
 * `pressed` goes from 0 (up) to 1 (down). The native driver runs it on the UI thread, so it stays
 * smooth while React redraws the count.
 */
export function usePressFeedback({ down, up, rise }: Feedback, onPress: () => void) {
  const [pressed] = useState(() => new Animated.Value(0));
  // When the finger landed. Null while the button is up.
  const landedAt = useRef<number | null>(null);

  function press() {
    landedAt.current = Date.now();
    vibrate(down);
    Animated.timing(pressed, {
      toValue: 1,
      duration: DOWN_MS,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }

  function release() {
    if (landedAt.current === null) return;
    // A tap quicker than the way down still shows the button all the way down.
    if (Date.now() - landedAt.current < DOWN_MS) pressed.setValue(1);
    landedAt.current = null;
    const animation =
      typeof rise === 'number'
        ? Animated.timing(pressed, { toValue: 0, duration: rise, useNativeDriver: true })
        : Animated.spring(pressed, { toValue: 0, ...rise, useNativeDriver: true });
    animation.start();
  }

  return {
    pressed,
    handlers: {
      onPressIn: press,
      onPress: () => {
        // VoiceOver's double tap sends only onPress, so it gets the press-in vibration here.
        if (landedAt.current === null) vibrate(down);
        vibrate(up);
        release();
        onPress();
      },
      // For a finger that slides off. A normal tap has already released in onPress: React Native
      // holds onPressOut back until 130 ms after the touch began, and drops it if the next tap
      // comes first, so on its own it would leave the button stuck down during fast tapping.
      onPressOut: release,
    },
  };
}
