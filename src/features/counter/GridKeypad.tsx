import { type Dispatch, type SetStateAction } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MainButton } from '../../ui/Button';
import { ResetButton } from '../../ui/ResetButton';
import { colors, sizes } from '../../ui/theme';
import {
  addToCell,
  backspace,
  type Digit,
  type Grid,
  next,
  resetGrid,
  typeDigit,
} from './gridLogic';

export function GridKeypad({ setGrid }: { setGrid: Dispatch<SetStateAction<Grid>> }) {
  // Every key updates from the latest grid, not the one last drawn, so no fast tap is lost.
  const digit = (value: Digit) => (
    <Key label={String(value)} onPress={() => setGrid((grid) => typeDigit(grid, value))} />
  );
  const add = (amount: 1 | 5) => (
    <Key label={`+${amount}`} onPress={() => setGrid((grid) => addToCell(grid, amount))} />
  );

  return (
    <View style={styles.keypad}>
      <View style={styles.row}>
        {digit(1)}
        {digit(2)}
        {digit(3)}
        {add(1)}
      </View>
      <View style={styles.row}>
        {digit(4)}
        {digit(5)}
        {digit(6)}
        {add(5)}
      </View>
      <View style={styles.row}>
        {digit(7)}
        {digit(8)}
        {digit(9)}
        <Key label="⌫" accessibilityLabel="Backspace" onPress={() => setGrid(backspace)} />
      </View>
      {/* Two halves, so that Next is exactly two keys and the gap between them. */}
      <View style={styles.row}>
        <View style={[styles.half, styles.row]}>
          <ResetButton compact onReset={() => setGrid(resetGrid)} />
          {digit(0)}
        </View>
        <View style={styles.half}>
          <MainButton label="Next" onPress={() => setGrid(next)} compact />
        </View>
      </View>
    </View>
  );
}

function Key(props: { label: string; accessibilityLabel?: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      style={styles.key}
    >
      <Text allowFontScaling={false} style={styles.label}>
        {props.label}
      </Text>
    </Pressable>
  );
}

const { key } = sizes.grid;

const styles = StyleSheet.create({
  keypad: { gap: key.gap },
  row: { flexDirection: 'row', gap: key.gap },
  half: { flex: 1 },
  key: {
    flex: 1,
    height: key.height,
    borderRadius: key.borderRadius,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: key.fontSize, fontWeight: key.fontWeight, color: colors.text },
});
