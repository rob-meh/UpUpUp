import { StyleSheet, Text, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import type { Best, Entry, Measure } from './ranking';
import { formatGroup, formatValue } from './score';

const PER_ROW = 3;

/** The best of each group, three to a row, in the order given. */
export function BestCards({ bests, measure }: { bests: Best<Entry>[]; measure: Measure }) {
  const rows = [];
  for (let start = 0; start < bests.length; start += PER_ROW) {
    rows.push(bests.slice(start, start + PER_ROW));
  }

  return (
    <View style={styles.cards}>
      {rows.map((row, index) => (
        <View key={index} testID="best-row" style={styles.row}>
          {/* Always three cells, so a card stays one third wide in a row that isn't full. */}
          {Array.from({ length: PER_ROW }, (_, column) => {
            const best = row[column];
            return (
              <View key={column} testID="best-cell" style={styles.cell}>
                {best && (
                  // `accessible` makes VoiceOver read the label and the value as one item.
                  <View accessible testID="best-card" style={styles.card}>
                    {/* A third of the screen is narrow, so long text shrinks to fit. */}
                    <Text numberOfLines={1} adjustsFontSizeToFit style={styles.label}>
                      {formatGroup(best.group)}
                    </Text>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
                      {formatValue(best.entry, measure)}
                    </Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cards: { gap: sizes.bestCard.gap },
  row: { flexDirection: 'row', gap: sizes.bestCard.gap },
  cell: { flex: 1 },
  card: {
    // Cards in a row are as high as the tallest, with their values in line.
    flex: 1,
    justifyContent: 'space-between',
    gap: 4,
    padding: sizes.bestCard.padding,
    borderRadius: sizes.bestCard.borderRadius,
    backgroundColor: colors.surface,
  },
  label: { ...sizes.bestCard.label, color: colors.mutedText },
  value: { ...sizes.bestCard.value, color: colors.text },
});
