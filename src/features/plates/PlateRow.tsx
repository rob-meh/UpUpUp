import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { MAX_PER_SIDE, type Plate } from './plateMath';

type Props = { plate: Plate; count: number; onAdd: () => void; onRemove: () => void };

export function PlateRow({ plate, count, onAdd, onRemove }: Props) {
  return (
    <View testID={`plate-${plate}`} style={styles.row}>
      <Step sign="−" label={`Remove ${plate} lb plate`} disabled={count <= 0} onPress={onRemove} />
      {/* VoiceOver reads the name and count as one. Not the whole card: that would hide − and +. */}
      <View
        accessible
        accessibilityLabel={`${plate} lb plate, ${count} per side`}
        style={styles.middle}
      >
        <Text style={styles.name}>{plate}</Text>
        <Text style={styles.count}>{count} per side</Text>
      </View>
      <Step
        sign="+"
        label={`Add ${plate} lb plate`}
        disabled={count >= MAX_PER_SIDE}
        onPress={onAdd}
        filled
      />
    </View>
  );
}

type StepProps = {
  sign: string;
  label: string;
  disabled: boolean;
  onPress: () => void;
  filled?: boolean;
};

// Not faded when disabled: the mockup shows − at 0 looking like the others.
function Step({ sign, label, disabled, onPress, filled }: StepProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.step, filled ? styles.filled : styles.outlined]}
    >
      {/* The button can't grow, so large accessibility text must not scale the sign. */}
      <Text allowFontScaling={false} style={[styles.sign, filled && styles.filledSign]}>
        {sign}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: sizes.plates.rowHeight,
    padding: sizes.plates.rowPadding,
    borderRadius: sizes.plates.rowRadius,
    backgroundColor: colors.surface,
  },
  middle: { flex: 1, alignItems: 'center' },
  name: { ...sizes.plates.name, color: colors.text },
  count: { ...sizes.plates.count, color: colors.mutedText, textAlign: 'center' },
  step: {
    width: sizes.minTouch,
    height: sizes.minTouch,
    borderRadius: sizes.plates.stepRadius,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlined: { borderWidth: 1, borderColor: colors.border },
  filled: { backgroundColor: colors.accent },
  sign: { ...sizes.plates.step, color: colors.text },
  filledSign: { color: colors.onAccent },
});
