import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

// Short enough to feel like a click, long enough to be seen.
const DOWN_MS = 40;
const UP_MS = 50;

function vibrate() {
  // Not awaited: the tap must not wait for the vibration, and a phone that
  // can't vibrate is not an error worth showing.
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
}

/** Whether Reduce Motion is on in the iPhone's settings. Follows changes to it. */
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
 * The handlers for a key that vibrates and drops on touch-down. `pressed` goes from 0 (up) to 1
 * (down). The native driver runs it outside JavaScript, so it stays smooth while React redraws.
 */
export function usePressFeedback(onPress: () => void) {
  const [pressed] = useState(() => new Animated.Value(0));
  // When the finger landed. Null while the key is up.
  const landedAt = useRef<number | null>(null);
  // Whether this press already vibrated on touch-down. Only `onPress` clears it: React Native can
  // call `onPressOut` first, so `landedAt` can't tell.
  const feltPressIn = useRef(false);

  function slide(toValue: number, duration: number) {
    Animated.timing(pressed, {
      toValue,
      duration,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }

  function release() {
    if (landedAt.current === null) return;
    // A tap quicker than the way down still shows the key all the way down.
    if (Date.now() - landedAt.current < DOWN_MS) pressed.setValue(1);
    landedAt.current = null;
    slide(0, UP_MS);
  }

  return {
    pressed,
    handlers: {
      onPressIn: () => {
        feltPressIn.current = true;
        landedAt.current = Date.now();
        vibrate();
        slide(1, DOWN_MS);
      },
      onPress: () => {
        // VoiceOver's double tap sends only `onPress`, so it gets the vibration here.
        if (!feltPressIn.current) vibrate();
        feltPressIn.current = false;
        release();
        onPress();
      },
      // For a finger that slides off. A tap has to raise the key in `onPress` too: React Native
      // holds `onPressOut` back until 130 ms after touch-down, and drops it if the next tap comes
      // first, so on its own it would leave the key stuck down during fast tapping.
      onPressOut: release,
    },
  };
}
