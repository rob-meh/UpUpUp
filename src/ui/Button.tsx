import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, sizes } from './theme';

type Props = { label: string; onPress: () => void; disabled?: boolean };

export function MainButton({ label, onPress, disabled = false }: Props) {
  function handlePress() {
    // Not awaited: the tap must not wait for the vibration, and a phone that
    // can't vibrate is not an error worth showing.
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress();
  }

  return <Button label={label} onPress={handlePress} disabled={disabled} main />;
}

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
  minHeight,
}: Props & { minHeight?: number }) {
  return <Button label={label} onPress={onPress} disabled={disabled} minHeight={minHeight} />;
}

/** A text link, such as Cancel. */
export function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <Text style={styles.linkLabel}>{label}</Text>
    </Pressable>
  );
}

type ButtonProps = Props & { main?: boolean; minHeight?: number };

function Button({ label, onPress, disabled, main, minHeight }: ButtonProps) {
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
        minHeight !== undefined && { minHeight },
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.label, main ? styles.mainLabel : styles.secondaryLabel]}>{label}</Text>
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
