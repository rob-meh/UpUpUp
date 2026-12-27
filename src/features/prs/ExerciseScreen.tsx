import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openAppDatabase } from '../../db/database';
import { LinkButton } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { colors, sizes } from '../../ui/theme';
import { BestCards } from './BestCards';
import { HistoryRow } from './HistoryRow';
import { bestsByGroup } from './ranking';
import { loadExercise } from './store';

export function ExerciseScreen() {
  // The `[id]` in the route's file name.
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const load = useCallback(() => loadExercise(openAppDatabase(), Number(id)), [id]);
  const [exercise, setExercise] = useState(load);

  // Loads again each time the screen comes back into view.
  useFocusEffect(
    useCallback(() => {
      const loaded = load();
      setExercise(loaded);
      if (!loaded) router.dismissTo('/');
    }, [load]),
  );

  if (!exercise) return null;
  const { measure } = exercise.ranking;

  return (
    <Screen
      title={exercise.name}
      above={
        // `dismissTo` also works if there is no screen behind this one.
        <LinkButton
          label="‹ PRs"
          accessibilityLabel="Back to PRs"
          onPress={() => router.dismissTo('/')}
        />
      }
    >
      <FlatList
        data={exercise.entries}
        keyExtractor={(entry) => String(entry.id)}
        renderItem={({ item }) => <HistoryRow entry={item} measure={measure} />}
        ListHeaderComponent={
          <View>
            <BestCards bests={bestsByGroup(exercise.entries, exercise.ranking)} measure={measure} />
            <Text accessibilityRole="header" style={styles.history}>
              History
            </Text>
          </View>
        }
        // No tab bar here, so the list keeps itself clear of the home indicator.
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 20 }]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: sizes.historyRow.rowGap, paddingTop: 16 },
  history: { ...sizes.sectionTitle, color: colors.text, marginTop: 24, marginBottom: 4 },
});
