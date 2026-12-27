import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import type { Bar } from './plateMath';

const BARS: readonly Bar[] = [45, 35];

type Props = { bar: Bar; onChange: (bar: Bar) => void };

export function BarPicker({ bar, onChange }: Props) {
  return (
    <View style={styles.row}>
      {BARS.map((choice) => {
        const selected = choice === bar;
        return (
          <Pressable
            key={choice}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(choice)}
            style={[styles.button, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{choice} bar</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // At the right, as in the mockup: the target box (#10) goes to the left.
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: sizes.plates.gap },
  button: {
    // minHeight and minWidth, so large accessibility text makes the button grow, not clip.
    minHeight: sizes.plates.bar.height,
    minWidth: sizes.plates.bar.width,
    paddingHorizontal: sizes.plates.bar.paddingHorizontal,
    borderRadius: sizes.plates.bar.borderRadius,
    // The border stays when selected, so the button doesn't change width.
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  label: { ...sizes.plates.bar.label, color: colors.text },
  selectedLabel: { color: colors.onAccent },
});
