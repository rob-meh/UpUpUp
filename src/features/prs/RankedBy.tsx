import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { rankingText } from './newPrForm';
import type { Ranking } from './ranking';

type Props = {
  ranking: Ranking;
  options: readonly Ranking[];
  onPick: (ranking: Ranking) => void;
};

/** The "Ranked by" line. A tap lists the other rankings under it. */
export function RankedBy({ ranking, options, onPick }: Props) {
  // Lives here so that the list is closed again after the line has been away.
  const [open, setOpen] = useState(false);
  const current = rankingText(ranking);

  // Tapping the marked row only closes the list: the default stays unpicked.
  function choose(option: Ranking) {
    if (rankingText(option) !== current) onPick(option);
    setOpen(false);
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.line}
      >
        <Text style={styles.lineText}>
          Ranked by: <Text style={styles.current}>{current}</Text>
        </Text>
      </Pressable>
      {open && (
        <View testID="rankings" style={styles.list}>
          {options.map((option) => {
            const text = rankingText(option);
            return (
              <Pressable
                key={text}
                accessibilityRole="button"
                accessibilityState={{ selected: text === current }}
                onPress={() => choose(option)}
                style={styles.option}
              >
                <Text style={[styles.optionText, text === current && styles.selected]}>{text}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { minHeight: sizes.minTouch, justifyContent: 'center' },
  lineText: { fontSize: sizes.fieldLabel.fontSize, color: colors.mutedText },
  current: { color: colors.accent },
  list: { borderRadius: sizes.input.borderRadius, backgroundColor: colors.surface },
  option: {
    minHeight: sizes.minTouch,
    justifyContent: 'center',
    paddingHorizontal: sizes.input.paddingHorizontal,
    paddingVertical: 8,
  },
  optionText: { fontSize: sizes.input.fontSize, color: colors.text },
  selected: { color: colors.accent, fontWeight: sizes.chip.fontWeight },
});
