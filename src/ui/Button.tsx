import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, sizes } from './theme';

type Props = { label: string; onPress: () => void; disabled?: boolean };

// `big` is for a button that fills much of the screen, like Tally's +N.
export function MainButton({ label, onPress, disabled = false, big }: Props & { big?: boolean }) {
  function handlePress() {
    // Not awaited: the tap must not wait for the vibration, and a phone that
    // can't vibrate is not an error worth showing.
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress();
  }

  return <Button label={label} onPress={handlePress} disabled={disabled} big={big} main />;
}

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
  heavy,
  minHeight,
}: Props & { heavy?: boolean; minHeight?: number }) {
  return (
    <Button
      label={label}
      onPress={onPress}
      disabled={disabled}
      heavy={heavy}
      minHeight={minHeight}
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

type ButtonProps = Props & {
  main?: boolean;
  big?: boolean;
  heavy?: boolean;
  minHeight?: number;
};

function Button({ label, onPress, disabled, main, big, heavy, minHeight }: ButtonProps) {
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
        main ? styles.main : styles.secondary,
        big && styles.big,
        minHeight !== undefined && { minHeight },
        disabled && styles.disabled,
      ]}
    >
      <Text
        // A big label is large already; scaled up further it wouldn't fit.
        allowFontScaling={!big}
        style={[
          styles.label,
          main ? styles.mainLabel : styles.secondaryLabel,
          big && styles.bigLabel,
          heavy && styles.heavyLabel,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    // minHeight, so large accessibility text makes the button grow, not clip.
    minHeight: sizes.mainButton.height,
    borderRadius: sizes.mainButton.borderRadius,
    paddingHorizontal: sizes.mainButton.paddingHorizontal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  big: { minHeight: sizes.bigButton.height },
  bigLabel: { fontSize: sizes.bigButton.fontSize, fontWeight: sizes.bigButton.fontWeight },
  heavyLabel: { fontWeight: sizes.mainButton.heavyFontWeight },
  main: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.surface },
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
