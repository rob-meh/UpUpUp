import * as Haptics from 'expo-haptics';

// A swipe that scrolls within this time doesn't vibrate. A quicker tap still does, on release.
const PRESS_DELAY_MS = 100;
// From the first vibration to the second: 500 ms after the finger lands, iOS's usual long press.
const CLICK_DELAY_MS = 400;

function vibrate(style: Haptics.ImpactFeedbackStyle) {
  // Not awaited, and a phone that can't vibrate is not an error worth showing.
  Haptics.impactAsync(style).catch(() => {});
}

/**
 * The `Pressable` props for something that is removed by holding it: a light vibration as the
 * finger lands, then a heavy one, like a click, as `onRemove` is called. Without `onRemove` there
 * is only the first. A plain function, not a hook, so it can be called for each item of a list.
 */
export function holdToRemove(onRemove?: () => void) {
  return {
    unstable_pressDelay: PRESS_DELAY_MS,
    delayLongPress: CLICK_DELAY_MS,
    onPressIn: () => vibrate(Haptics.ImpactFeedbackStyle.Light),
    // There even with nothing to remove: without it, letting go of a long hold counts as a tap.
    onLongPress: () => {
      if (!onRemove) return;
      vibrate(Haptics.ImpactFeedbackStyle.Heavy);
      onRemove();
    },
  };
}
