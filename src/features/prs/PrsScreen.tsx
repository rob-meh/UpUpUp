import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { openAppDatabase } from '../../db/database';
import { MainButton } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { colors, sizes } from '../../ui/theme';
import { ExerciseRow } from './ExerciseRow';
import { loadExercises } from './store';

const load = () => loadExercises(openAppDatabase());

export function PrsScreen() {
  const [exercises, setExercises] = useState(load);
  // A screen stays mounted when you leave it, so load again each time it comes back into view.
  useFocusEffect(useCallback(() => setExercises(load()), []));

  return (
    <Screen title="PRs">
      <View style={styles.newPr}>
        {/* `navigate`, not `push`: a double tap must not open two forms. */}
        <MainButton label="+ New PR" onPress={() => router.navigate('/new-pr')} />
      </View>
      {/* React Native's scrolling list: it only draws the rows near the screen. */}
      <FlatList
        data={exercises}
        keyExtractor={(exercise) => String(exercise.id)}
        renderItem={({ item }) => <ExerciseRow exercise={item} />}
        ListEmptyComponent={<Text style={styles.empty}>No PRs yet</Text>}
        contentContainerStyle={styles.list}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  newPr: { marginTop: 20, marginBottom: 16 },
  list: { gap: sizes.prRow.rowGap, paddingBottom: 20 },
  empty: { color: colors.mutedText, fontSize: 18, textAlign: 'center' },
});
