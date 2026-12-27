import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { headline } from './ranking';
import { formatScore } from './score';
import type { Exercise } from './store';

export function ExerciseRow({ exercise }: { exercise: Exercise }) {
  const best = headline(exercise.entries, exercise.ranking);

  return (
    // VoiceOver reads the name and the score as one button.
    <Pressable
      accessibilityRole="button"
      testID="exercise-row"
      // `navigate`, not `push`: a double tap must not open the screen twice.
      onPress={() =>
        router.navigate({ pathname: '/exercise/[id]', params: { id: String(exercise.id) } })
      }
      style={styles.row}
    >
      <Text numberOfLines={2} style={styles.name}>
        {exercise.name}
      </Text>
      {best && <Text style={styles.score}>{formatScore(best, exercise.ranking.measure)}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    // minHeight, so a two-line name or large accessibility text makes the row grow.
    minHeight: sizes.prRow.minHeight,
    borderRadius: sizes.prRow.borderRadius,
    paddingHorizontal: sizes.prRow.paddingHorizontal,
    paddingVertical: sizes.prRow.paddingVertical,
    gap: sizes.prRow.nameScoreGap,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  // The name takes what the score leaves, so a long one can't push the score off.
  name: { ...sizes.prRow.name, flex: 1, minWidth: sizes.prRow.nameMinWidth, color: colors.text },
  // With very large accessibility text the score wraps, so the name keeps its minimum width.
  score: { ...sizes.prRow.score, flexShrink: 1, textAlign: 'right', color: colors.text },
});
