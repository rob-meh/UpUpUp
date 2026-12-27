import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { SecondaryButton } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { colors, sizes } from '../../ui/theme';
import { loadBar, saveBar } from './barChoice';
import { BarPicker } from './BarPicker';
import { PlateRow } from './PlateRow';
import { addPlate, countOf, removePlate, totalWeight, type Bar, type Plate } from './plateMath';

// Two cards to a row.
const ROWS: readonly (readonly [Plate, Plate])[] = [
  [55, 45],
  [35, 25],
  [15, 10],
  [5, 2.5],
];

export function PlatesScreen() {
  // One side of the bar, heaviest first.
  const [perSide, setPerSide] = useState<Plate[]>([]);

  // Passing the function, not its result, reads storage only on the first render.
  const [bar, setBar] = useState<Bar>(loadBar);

  function chooseBar(choice: Bar) {
    setBar(choice);
    saveBar(choice);
  }

  return (
    <Screen title="Plates">
      {/* Scrolls on small phones and with large text. */}
      <ScrollView contentContainerStyle={styles.content}>
        <BarPicker bar={bar} onChange={chooseBar} />
        <Text testID="total" style={styles.total}>
          {totalWeight(bar, perSide)}
          <Text style={styles.unit}> lb</Text>
        </Text>
        {ROWS.map((row) => (
          <View key={row[0]} style={styles.row}>
            {row.map((plate) => (
              <PlateRow
                key={plate}
                plate={plate}
                count={countOf(perSide, plate)}
                // The function form sees the latest plates, even after very fast taps.
                onAdd={() => setPerSide((current) => addPlate(current, plate))}
                onRemove={() => setPerSide((current) => removePlate(current, plate))}
              />
            ))}
          </View>
        ))}
        <SecondaryButton
          label="Clear"
          minHeight={sizes.plates.clearHeight}
          onPress={() => setPerSide([])}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: 12, gap: sizes.plates.gap },
  total: { ...sizes.plates.total, color: colors.text, textAlign: 'center' },
  unit: { ...sizes.plates.unit, color: colors.mutedText },
  row: { flexDirection: 'row', gap: sizes.plates.gap },
});
