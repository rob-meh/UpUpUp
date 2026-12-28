import { memo } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, sizes } from './theme';
import { usePressFeedback } from './usePressFeedback';

type Props = { label: string; onPress: () => void; disabled?: boolean };

/**
 * The orange button, drawn as a key in a frame that drops as the finger lands (SPEC.md section 3).
 * `big` is for a button that fills much of the screen, like Tally's +N. `compact` is for one in a
 * row of keys, like Grid's Next: a fixed, lower height, and a label that doesn't scale.
 */
export function MainButton({
  label,
  onPress,
  disabled = false,
  big,
  compact,
}: Props & { big?: boolean; compact?: boolean }) {
  const { pressed, handlers } = usePressFeedback(onPress);

  return (
    // The Pressable is the frame. It never moves, so the tap area stays the same.
    <Pressable
      accessibilityRole="button"
      // VoiceOver reads a disabled button as "dimmed".
      accessibilityState={{ disabled }}
      disabled={disabled}
      {...handlers}
      style={[
        styles.frame,
        big && styles.big,
        compact && styles.compact,
        disabled && styles.disabled,
      ]}
    >
      <Key label={label} big={big} compact={compact} pressed={pressed} />
    </Pressable>
  );
}

type KeyProps = { label: string; big?: boolean; compact?: boolean; pressed: Animated.Value };

// `memo`: a tap that redraws the screen leaves this alone, so nothing disturbs the animation.
const Key = memo(function Key({ label, big, compact, pressed }: KeyProps) {
  const slide = (to: number) => pressed.interpolate({ inputRange: [0, 1], outputRange: [0, to] });

  return (
    <View style={styles.well}>
      <View style={styles.base}>
        <View style={styles.baseShade} />
      </View>
      <Animated.View
        testID="key-face"
        style={[
          styles.face,
          compact && styles.compactFace,
          { transform: [{ translateY: slide(travel) }] },
        ]}
      >
        <Animated.View testID="key-shade" style={[styles.shade, { opacity: slide(0.14) }]} />
        <Text
          // A big label is large already; scaled up further it wouldn't fit.
          allowFontScaling={!big && !compact}
          style={[
            styles.label,
            styles.mainLabel,
            big && styles.bigLabel,
            compact && styles.compactLabel,
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </View>
  );
});

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
  heavy,
  minHeight,
  compact,
}: Props & { heavy?: boolean; minHeight?: number; compact?: boolean }) {
  return (
    <Button
      label={label}
      onPress={onPress}
      disabled={disabled}
      heavy={heavy}
      minHeight={minHeight}
      compact={compact}
    />
  );
}

/** A text link, such as Cancel. */
export function LinkButton({
  label,
  accessibilityLabel,
  onPress,
}: {
  label: string;
  /** What VoiceOver reads, if not the label. */
  accessibilityLabel?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={styles.link}
    >
      <Text style={styles.linkLabel}>{label}</Text>
    </Pressable>
  );
}

type ButtonProps = Props & { heavy?: boolean; minHeight?: number; compact?: boolean };

function Button({ label, onPress, disabled, heavy, minHeight, compact }: ButtonProps) {
  return (
    // Pressable is React Native's bare touchable: it has no look of its own.
    <Pressable
      accessibilityRole="button"
      // VoiceOver reads a disabled button as "dimmed".
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        minHeight !== undefined && { minHeight },
        compact && [styles.compact, styles.compactSecondary],
        disabled && styles.disabled,
      ]}
    >
      <Text
        // A compact button keeps its height, so its label wraps to two lines and shrinks if it must.
        allowFontScaling={!compact}
        numberOfLines={compact ? 2 : undefined}
        adjustsFontSizeToFit={compact}
        style={[
          styles.label,
          styles.secondaryLabel,
          heavy && styles.heavyLabel,
          compact && styles.compactSecondaryLabel,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const { borderRadius, framePadding, travel } = sizes.mainButton;
// A theme color with some transparency, as #RRGGBBAA.
const faded = (color: string, alpha: string) => `${color}${alpha}`;

const styles = StyleSheet.create({
  button: {
    // minHeight, so large accessibility text makes the button grow, not clip.
    minHeight: sizes.mainButton.height,
    borderRadius,
    paddingHorizontal: sizes.mainButton.paddingHorizontal,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  // The main button's dark frame.
  frame: {
    minHeight: sizes.mainButton.height,
    padding: framePadding,
    borderRadius: borderRadius + framePadding,
    backgroundColor: colors.tabBarBorder,
    boxShadow: `inset 0 2px 5px ${colors.background}`,
  },
  // `flexGrow`, not `flex: 1`, so large accessibility text makes the key grow.
  well: { flexGrow: 1 },
  // The side of the key: the accent color, darkened. The face covers all but its bottom edge.
  base: {
    position: 'absolute',
    top: travel,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius,
    overflow: 'hidden',
    backgroundColor: colors.accent,
  },
  baseShade: { flex: 1, backgroundColor: colors.background, opacity: 0.45 },
  face: {
    flexGrow: 1,
    marginBottom: travel,
    paddingHorizontal: sizes.mainButton.paddingHorizontal,
    paddingVertical: sizes.mainButton.facePaddingVertical,
    borderRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    // Light catching the top edge.
    boxShadow: `inset 0 2px 0 ${faded(colors.text, '66')}`,
  },
  shade: { ...StyleSheet.absoluteFill, borderRadius, backgroundColor: colors.background },
  big: { minHeight: sizes.bigButton.height },
  bigLabel: { fontSize: sizes.bigButton.fontSize, fontWeight: sizes.bigButton.fontWeight },
  compact: { height: sizes.compactButton.height, minHeight: sizes.compactButton.height },
  compactFace: { paddingVertical: 0 },
  compactLabel: {
    fontSize: sizes.compactButton.fontSize,
    fontWeight: sizes.compactButton.fontWeight,
  },
  compactSecondary: { paddingHorizontal: sizes.compactButton.secondary.paddingHorizontal },
  compactSecondaryLabel: { fontSize: sizes.compactButton.secondary.fontSize },
  heavyLabel: { fontWeight: sizes.mainButton.heavyFontWeight },
  disabled: { opacity: sizes.disabledOpacity },
  label: {
    fontSize: sizes.mainButton.fontSize,
    fontWeight: sizes.mainButton.fontWeight,
    // Centers each line of a label that wraps.
    textAlign: 'center',
  },
  mainLabel: { color: colors.onAccent },
  secondaryLabel: { color: colors.text },
  link: {
    minHeight: sizes.link.height,
    minWidth: sizes.minTouch,
    // Only the text's width is tappable, not the whole line.
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  linkLabel: { fontSize: sizes.link.fontSize, color: colors.accent },
});
