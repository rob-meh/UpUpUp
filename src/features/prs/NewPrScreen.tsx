import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openAppDatabase } from '../../db/database';
import { LinkButton, MainButton, SecondaryButton } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { Screen } from '../../ui/Screen';
import { TextField } from '../../ui/TextField';
import { colors, sizes } from '../../ui/theme';
import { useReduceMotion } from '../../ui/usePressFeedback';
import { DateField } from './DateField';
import { parseLocalDate } from './dates';
import { HellYea } from './HellYea';
import { nameKey, suggestNames } from './names';
import {
  defaultRanking,
  entryDate,
  fieldsFromEntry,
  keepTyped,
  MEASURE_LABELS,
  measuresOn,
  rankingOptions,
  rememberedMeasures,
  repsText,
  toggleMeasure,
  toSave,
  typeTime,
} from './newPrForm';
import { RankedBy } from './RankedBy';
import { isNewBest, type Measure, MEASURES, type Ranking } from './ranking';
import { Suggestions } from './Suggestions';
import { deleteEntry, loadExercises, saveEntry, updateEntry } from './store';
import { useToday } from './useToday';
import { formatTimeDigits, type DistanceUnit } from './values';

const UNITS: readonly DistanceUnit[] = ['m', 'km', 'mi'];
// What VoiceOver reads for a unit chip.
const UNIT_NAMES: Record<DistanceUnit, string> = { m: 'meters', km: 'kilometers', mi: 'miles' };

export function NewPrScreen() {
  const insets = useSafeAreaInsets();
  // Read once: nothing else saves while the form is open.
  const [exercises] = useState(() => loadExercises(openAppDatabase()));
  // Set when the form is opened from an exercise's screen: the form starts filled in with it.
  // With an entry too, the form edits it.
  const params = useLocalSearchParams<{ exercise?: string; entry?: string }>();
  const [start] = useState(() =>
    exercises.find((exercise) => String(exercise.id) === params.exercise),
  );
  const [editing] = useState(() =>
    start?.entries.find((entry) => String(entry.id) === params.entry),
  );
  // Asked to edit an entry that isn't there: that must not turn into a New PR. Read once, like
  // `editing`: a second `navigate` can change the params of a form that is already open.
  const [missing] = useState(() => params.entry !== undefined && !editing);
  const [initial] = useState(() =>
    start && editing ? fieldsFromEntry(start.name, editing) : null,
  );
  const [name, setName] = useState(() => start?.name ?? '');
  const [nameFocused, setNameFocused] = useState(false);
  // The chips tapped on for a new name, and for the known exercise that is named.
  const [chosen, setChosen] = useState<Measure[]>(['weight']);
  const [knownChosen, setKnownChosen] = useState<Measure[]>(() =>
    initial ? [...initial.chosen] : start ? rememberedMeasures(start.lastMeasures) : [],
  );
  // The ranking picked for a new name, or null to follow the default. It is kept while the name
  // is a known exercise's.
  const [picked, setPicked] = useState<Ranking | null>(null);
  const [weight, setWeight] = useState(initial?.weight ?? '');
  const [reps, setReps] = useState<string | null>(initial?.reps ?? null);
  const [time, setTime] = useState(initial?.time ?? '');
  const [calories, setCalories] = useState(initial?.calories ?? '');
  const [distance, setDistance] = useState(initial?.distance ?? '');
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>(initial?.distanceUnit ?? 'm');
  const [date, setDate] = useState<string | null>(initial?.date ?? null);
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const notesFocused = useRef(false);
  const repsInput = useRef<ComponentRef<typeof TextInput>>(null);
  // The exercise a new best was just saved to, while "HELL YEA!" shows.
  const [celebrating, setCelebrating] = useState<number | null>(null);
  // Asked for here, so the answer is in before "HELL YEA!" shows.
  const reduceMotion = useReduceMotion();
  // A second tap, on Save, Cancel or Delete, can land before the screen has closed.
  const closed = useRef(false);

  /** The exercise with this name, ignoring case and extra spaces, or undefined if it is new. */
  const exerciseNamed = (typed: string) =>
    exercises.find((exercise) => nameKey(exercise.name) === nameKey(typed));

  const known = exerciseNamed(name);
  const active = known ? knownChosen : chosen;
  const fields = {
    name,
    chosen: active,
    weight,
    reps,
    time,
    calories,
    distance,
    distanceUnit,
    date,
    notes,
  };
  // A known exercise's ranking, or the one picked for a new one. Its measure is locked on.
  const fixed = known?.ranking ?? picked;
  const on = measuresOn(active, fixed?.measure ?? null);
  const newRanking = known ? null : (picked ?? defaultRanking(on));
  const shownReps = repsText(reps, on);
  const shownTime = formatTimeDigits(time);
  const today = useToday();
  // The day on screen, not the clock's, so what is saved is always what was shown.
  const now = parseLocalDate(today);
  // An entry can be dated after today if the phone has since moved west. Editing keeps its day.
  const latest = editing && editing.date > today ? editing.date : today;
  const toStore = toSave(fields, fixed, now, latest);

  useFocusEffect(
    useCallback(() => {
      if (missing) router.dismissTo('/');
    }, [missing]),
  );

  // The calendar and Notes are at the end of the form, or just above Delete when editing, so
  // scrolling there shows either.
  function scrollToEnd() {
    scroll.current?.scrollToEnd();
  }

  // Typed and tapped names both come through here.
  function changeName(next: string) {
    setName(next);
    const match = exerciseNamed(next);
    if (match?.id === known?.id) return;
    // One that is off although it has a value was turned off on purpose.
    const base = (match ? rememberedMeasures(match.lastMeasures) : chosen).filter(
      (measure) => on.includes(measure) || !fields[measure]?.trim(),
    );
    // Not the Reps that Weight adds: the user's taps, and a locked measure.
    const own = fixed ? [...active, fixed.measure] : active;
    // Weight would bring turned-off reps back, number and all. Reps that rank the next name
    // keep theirs (SPEC.md 4.3).
    const ranked = match?.ranking ?? picked;
    if (!on.includes('reps') && ranked?.measure !== 'reps') setReps(null);
    (match ? setKnownChosen : setChosen)(keepTyped(base, own, on, fields));
  }

  function pick(suggestion: string) {
    changeName(suggestion);
    Keyboard.dismiss();
  }

  function pickRanking(next: Ranking) {
    // The old pick's measure may be on only because it was locked. A typed value keeps it on.
    if (picked) setChosen(keepTyped(chosen, [picked.measure], on, fields));
    setPicked(next);
  }

  function toggle(measure: Measure) {
    const setActive = known ? setKnownChosen : setChosen;
    setActive((before) => toggleMeasure(before, measure));
    // A Reps field left blank is as good as untouched, so Weight fills it in again. Its blur
    // may not have happened: a chip tap leaves the keyboard open.
    setReps((typed) => typed || null);
  }

  // So that typing replaces the number. `selectTextOnFocus` doesn't work for a tap on iOS, and
  // waiting a frame lets the tap place its cursor first.
  function selectReps() {
    requestAnimationFrame(() => repsInput.current?.setSelection(0, shownReps.length));
  }

  /** Closes the form, landing on the screen of the exercise. */
  function land(exerciseId: number) {
    // Goes back to an exercise screen that is already open, and otherwise replaces the form.
    // Either way, only the list is behind it.
    router.dismissTo({ pathname: '/exercise/[id]', params: { id: String(exerciseId) } });
  }

  function save() {
    if (!toStore || closed.current) return;
    if (start && editing) {
      updateEntry(openAppDatabase(), start.id, editing.id, toStore.entry);
      closed.current = true;
      router.back();
      return;
    }
    // `known.entries` are from before this save. A new entry's `savedAt` isn't compared.
    const newBest =
      known !== undefined &&
      isNewBest({ ...toStore.entry, savedAt: 0 }, known.entries, known.ranking);
    const { exerciseId } = saveEntry(openAppDatabase(), toStore);
    closed.current = true;
    if (!newBest) return land(exerciseId);
    Keyboard.dismiss();
    setCelebrating(exerciseId);
  }

  function cancel() {
    if (closed.current) return;
    closed.current = true;
    router.back();
  }

  function confirmDelete() {
    if (!start || !editing || closed.current) return;
    const last = start.entries.length === 1;
    Keyboard.dismiss();
    Alert.alert(
      last ? 'Delete the last entry?' : 'Delete this entry?',
      last
        ? `This is the only entry for ${start.name}, so the exercise will be removed too. This can't be undone.`
        : "This can't be undone.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (closed.current) return;
            deleteEntry(openAppDatabase(), start.id, editing.id);
            closed.current = true;
            // With the exercise gone, so is its screen: close that too.
            if (last) router.dismissTo('/');
            else router.back();
          },
        },
      ],
    );
  }

  if (missing) return null;

  return (
    <View style={styles.root}>
      {/* Shrinks the screen by the keyboard's height, so Save stays above it. */}
      <KeyboardAvoidingView behavior="padding" style={styles.keyboard}>
        <Screen
          title={editing ? 'Edit PR' : 'New PR'}
          above={<LinkButton label="Cancel" onPress={cancel} />}
        >
          <ScrollView
            testID="form"
            ref={scroll}
            style={styles.scroll}
            // The keyboard shrinks the scroll view after Notes gets focus.
            onLayout={() => {
              if (notesFocused.current) scrollToEnd();
            }}
            contentContainerStyle={styles.fields}
            // The number pads have no Done key.
            keyboardDismissMode="on-drag"
            // Otherwise a tap on a chip only closes the keyboard.
            keyboardShouldPersistTaps="handled"
          >
            {editing ? (
              // Not an input: the exercise of an entry can't be changed.
              <View accessible>
                <Text style={styles.label}>Exercise</Text>
                <Text style={styles.name}>{name}</Text>
              </View>
            ) : (
              <View>
                <TextField
                  label="Exercise"
                  value={name}
                  onChangeText={changeName}
                  onFocus={() => setNameFocused(true)}
                  onBlur={() => setNameFocused(false)}
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType="done"
                />
                {nameFocused && (
                  <Suggestions
                    names={suggestNames(
                      exercises.map((exercise) => exercise.name),
                      name,
                    )}
                    onPick={pick}
                  />
                )}
              </View>
            )}
            <View style={styles.measures}>
              <View style={styles.chips}>
                {MEASURES.map((measure) => (
                  <Chip
                    key={measure}
                    label={MEASURE_LABELS[measure]}
                    selected={on.includes(measure)}
                    disabled={
                      measure === fixed?.measure || (measure === 'reps' && on.includes('weight'))
                    }
                    onPress={() => toggle(measure)}
                  />
                ))}
              </View>
              {newRanking && (
                <RankedBy ranking={newRanking} options={rankingOptions(on)} onPick={pickRanking} />
              )}
            </View>
            <View style={styles.row}>
              {on.includes('weight') && (
                <View style={styles.column}>
                  <TextField
                    label="Weight (lb)"
                    value={weight}
                    onChangeText={setWeight}
                    keyboardType="decimal-pad"
                    maxLength={6}
                  />
                </View>
              )}
              {on.includes('reps') && (
                <View style={styles.column}>
                  <TextField
                    label="Reps"
                    ref={repsInput}
                    value={shownReps}
                    onChangeText={setReps}
                    onFocus={selectReps}
                    // Reps are never blank while Weight is on (SPEC.md 4.3).
                    onBlur={() => setReps((typed) => typed || null)}
                    keyboardType="number-pad"
                    maxLength={4}
                  />
                </View>
              )}
              {on.includes('time') && (
                <View style={styles.column}>
                  <TextField
                    label="Time"
                    value={shownTime}
                    onChangeText={(text) => setTime(typeTime(time, text))}
                    // Digits fill in from the right, so the cursor stays at the end.
                    selection={{ start: shownTime.length, end: shownTime.length }}
                    keyboardType="number-pad"
                  />
                </View>
              )}
              {on.includes('calories') && (
                <View style={styles.column}>
                  <TextField
                    label="Calories"
                    value={calories}
                    onChangeText={setCalories}
                    keyboardType="number-pad"
                    maxLength={5}
                  />
                </View>
              )}
              {on.includes('distance') && (
                <View style={styles.wide}>
                  <TextField
                    label="Distance"
                    value={distance}
                    onChangeText={setDistance}
                    keyboardType="decimal-pad"
                    maxLength={8}
                  />
                  <View style={styles.chips}>
                    {UNITS.map((unit) => (
                      <Chip
                        key={unit}
                        label={unit}
                        accessibilityLabel={UNIT_NAMES[unit]}
                        selected={unit === distanceUnit}
                        onPress={() => setDistanceUnit(unit)}
                      />
                    ))}
                  </View>
                </View>
              )}
            </View>
            <DateField
              value={entryDate(date, latest)}
              today={today}
              latest={latest}
              onPick={setDate}
              onCalendarLayout={scrollToEnd}
            />
            <TextField
              label="Notes (optional)"
              placeholder="How did it feel?"
              value={notes}
              onChangeText={setNotes}
              onFocus={() => {
                notesFocused.current = true;
                // With the keyboard already open, nothing changes size.
                scrollToEnd();
              }}
              onBlur={() => {
                notesFocused.current = false;
              }}
              returnKeyType="done"
            />
            {/* Not an orange key: it isn't the form's main action. */}
            {editing && <SecondaryButton label="Delete" onPress={confirmDelete} />}
          </ScrollView>
          {/* The bottom padding keeps Save clear of the home indicator. */}
          <View style={{ paddingTop: 8, paddingBottom: insets.bottom + 8 }}>
            <MainButton label="Save" onPress={save} disabled={!toStore} />
          </View>
        </Screen>
      </KeyboardAvoidingView>
      {celebrating !== null && (
        <HellYea reduceMotion={reduceMotion} onDone={() => land(celebrating)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  keyboard: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  fields: { gap: 16, paddingTop: 16, paddingBottom: 8 },
  label: { ...sizes.fieldLabel, color: colors.mutedText },
  name: { fontSize: sizes.input.fontSize, color: colors.text },
  measures: { gap: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  // Two to a row; a field alone on its row takes all of it.
  column: { flexBasis: '45%', flexGrow: 1 },
  wide: { flexBasis: '100%', gap: 8 },
});
