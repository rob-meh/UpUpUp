import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openAppDatabase } from '../../db/database';
import { LinkButton, MainButton } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { colors, sizes } from '../../ui/theme';
import { BestCards } from './BestCards';
import { HistoryRow } from './HistoryRow';
import { rankingOptions } from './newPrForm';
import { RankedBy } from './RankedBy';
import { bestsByGroup, type Ranking, sharedMeasures } from './ranking';
import { changeRanking, loadExercise } from './store';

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

  function pickRanking(ranking: Ranking) {
    changeRanking(openAppDatabase(), Number(id), ranking);
    setExercise(load());
  }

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
        // After a save under another name this screen is given that exercise. The list then starts
        // fresh: at the top, with "Ranked by" closed.
        key={id}
        data={exercise.entries}
        keyExtractor={(entry) => String(entry.id)}
        renderItem={({ item }) => (
          <HistoryRow
            entry={item}
            measure={measure}
            // `navigate`, not `push`: a double tap must not open two forms.
            onPress={() =>
              router.navigate({
                pathname: '/new-pr',
                params: { exercise: String(exercise.id), entry: String(item.id) },
              })
            }
          />
        )}
        ListHeaderComponent={
          <View>
            <BestCards bests={bestsByGroup(exercise.entries, exercise.ranking)} measure={measure} />
            <View style={styles.rankedBy}>
              <RankedBy
                ranking={exercise.ranking}
                options={rankingOptions(sharedMeasures(exercise.entries))}
                onPick={pickRanking}
              />
            </View>
            <Text accessibilityRole="header" style={styles.history}>
              History
            </Text>
          </View>
        }
        contentContainerStyle={styles.list}
      />
      {/* No tab bar here, so the bottom padding keeps the button clear of the home indicator. */}
      <View style={{ paddingTop: 8, paddingBottom: insets.bottom + 8 }}>
        <MainButton
          label="+ New PR"
          // `navigate`, not `push`: a double tap must not open two forms.
          onPress={() =>
            router.navigate({ pathname: '/new-pr', params: { exercise: String(exercise.id) } })
          }
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: sizes.historyRow.rowGap, paddingTop: 16, paddingBottom: 8 },
  rankedBy: { marginTop: 8 },
  history: { ...sizes.sectionTitle, color: colors.text, marginTop: 8, marginBottom: 4 },
});
