import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { formatDay } from './dates';
import type { Measure } from './ranking';
import { formatEntry } from './score';
import type { StoredEntry } from './store';

type Props = { entry: StoredEntry; measure: Measure; onPress: () => void };

export function HistoryRow({ entry, measure, onPress }: Props) {
  return (
    <Pressable accessibilityRole="button" testID="history-row" onPress={onPress} style={styles.row}>
      <View style={styles.details}>
        <Text style={styles.date}>{formatDay(entry.date)}</Text>
        {/* In full: there is nowhere else to read them. */}
        <Text style={styles.notes}>{entry.notes ?? 'No notes'}</Text>
      </View>
      <Text style={styles.score}>{formatEntry(entry, measure)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.historyRow.minHeight,
    borderRadius: sizes.historyRow.borderRadius,
    paddingHorizontal: sizes.historyRow.paddingHorizontal,
    paddingVertical: sizes.historyRow.paddingVertical,
    gap: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  details: { flex: 1, minWidth: sizes.historyRow.detailsMinWidth, gap: 2 },
  date: { ...sizes.historyRow.date, color: colors.text },
  notes: { ...sizes.historyRow.notes, color: colors.mutedText },
  score: { ...sizes.historyRow.score, flexShrink: 1, textAlign: 'right', color: colors.text },
});
