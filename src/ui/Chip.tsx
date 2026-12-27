import { Pressable, type StyleProp, StyleSheet, Text, type ViewStyle } from 'react-native';

import { colors, sizes } from './theme';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  /** Changes the chip's size or how it shares a row. */
  style?: StyleProp<ViewStyle>;
  /** What VoiceOver reads instead of the label. */
  accessibilityLabel?: string;
};

export function Chip({
  label,
  selected,
  onPress,
  disabled = false,
  style,
  accessibilityLabel,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.chip,
        selected && styles.selected,
        // A locked-on chip is not faded: its label has to stay readable.
        disabled && !selected && styles.disabled,
        style,
      ]}
    >
      <Text
        // A narrow chip shrinks its label rather than wrap it.
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.label, selected && styles.selectedLabel]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: sizes.chip.height,
    // A one-character chip would otherwise be too narrow to tap.
    minWidth: sizes.minTouch,
    borderRadius: sizes.chip.borderRadius,
    paddingHorizontal: sizes.chip.paddingHorizontal,
    // The border stays when selected, so the chip doesn't change width.
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  disabled: { opacity: sizes.disabledOpacity },
  label: { fontSize: sizes.chip.fontSize, fontWeight: sizes.chip.fontWeight, color: colors.text },
  selectedLabel: { color: colors.onAccent },
});
