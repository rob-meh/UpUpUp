import { router } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openAppDatabase } from '../../db/database';
import { LinkButton, MainButton } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { Screen } from '../../ui/Screen';
import { TextField } from '../../ui/TextField';
import { colors } from '../../ui/theme';
import { DateField } from './DateField';
import { parseLocalDate } from './dates';
import {
  entryDate,
  MEASURES,
  measuresOn,
  repsText,
  toggleMeasure,
  toSave,
  typeTime,
} from './newPrForm';
import type { Measure } from './ranking';
import { findExercise, saveEntry } from './store';
import { useToday } from './useToday';
import { formatTimeDigits, type DistanceUnit } from './values';

const LABELS: Record<Measure, string> = {
  weight: 'Weight',
  reps: 'Reps',
  time: 'Time',
  calories: 'Calories',
  distance: 'Distance',
};
const UNITS: readonly DistanceUnit[] = ['m', 'km', 'mi'];
// What VoiceOver reads for a unit chip.
const UNIT_NAMES: Record<DistanceUnit, string> = { m: 'meters', km: 'kilometers', mi: 'miles' };

/** The ranking of the exercise with this name, or null if the name is new. */
const rankingOf = (name: string) => findExercise(openAppDatabase(), name)?.ranking ?? null;

export function NewPrScreen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState<Measure[]>(['weight']);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState<string | null>(null);
  const [time, setTime] = useState('');
  const [calories, setCalories] = useState('');
  const [distance, setDistance] = useState('');
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>('m');
  const [date, setDate] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const notesFocused = useRef(false);
  const repsInput = useRef<ComponentRef<typeof TextInput>>(null);
  // A second tap, on Save or Cancel, can land before the screen has closed.
  const closed = useRef(false);

  const fields = {
    name,
    chosen,
    weight,
    reps,
    time,
    calories,
    distance,
    distanceUnit,
    date,
    notes,
  };
  // A known exercise's ranked measure is locked on for as long as its name is typed.
  const known = useMemo(() => rankingOf(name), [name]);
  const on = measuresOn(chosen, known?.measure ?? null);
  const shownReps = repsText(reps, on);
  const shownTime = formatTimeDigits(time);
  const today = useToday();
  // The day on screen, not the clock's, so what is saved is always what was shown.
  const now = parseLocalDate(today);

  // The calendar and Notes are the last things in the form, so the end shows either.
  function scrollToEnd() {
    scroll.current?.scrollToEnd();
  }

  function toggle(measure: Measure) {
    setChosen((before) => toggleMeasure(before, measure));
    // A Reps field left blank is as good as untouched, so Weight fills it in again. Its blur
    // may not have happened: a chip tap leaves the keyboard open.
    setReps((typed) => typed || null);
  }

  // Typing in a locked field makes its measure the user's own choice, so the field and what was
  // typed stay if the name changes and the lock goes.
  function keep(measure: Measure) {
    if (measure !== known?.measure) return;
    setChosen((before) => (before.includes(measure) ? before : [...before, measure]));
  }

  // So that typing replaces the number. `selectTextOnFocus` doesn't work for a tap on iOS, and
  // waiting a frame lets the tap place its cursor first.
  function selectReps() {
    requestAnimationFrame(() => repsInput.current?.setSelection(0, shownReps.length));
  }

  function save() {
    // Built again here, so the ranking is read from the database as Save is tapped.
    const toStore = toSave(fields, rankingOf(name), now);
    if (!toStore || closed.current) return;
    saveEntry(openAppDatabase(), toStore);
    closed.current = true;
    router.back();
  }

  function cancel() {
    if (closed.current) return;
    closed.current = true;
    router.back();
  }

  return (
    // Shrinks the screen by the keyboard's height, so Save stays above it.
    <KeyboardAvoidingView behavior="padding" style={styles.keyboard}>
      <Screen title="New PR" above={<LinkButton label="Cancel" onPress={cancel} />}>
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
          <TextField
            label="Exercise"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
          />
          <View style={styles.chips}>
            {MEASURES.map((measure) => (
              <Chip
                key={measure}
                label={LABELS[measure]}
                selected={on.includes(measure)}
                disabled={
                  measure === known?.measure || (measure === 'reps' && on.includes('weight'))
                }
                onPress={() => toggle(measure)}
              />
            ))}
          </View>
          <View style={styles.row}>
            {on.includes('weight') && (
              <View style={styles.column}>
                <TextField
                  label="Weight (lb)"
                  value={weight}
                  onChangeText={(text) => {
                    setWeight(text);
                    keep('weight');
                  }}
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
                  onChangeText={(text) => {
                    setReps(text);
                    keep('reps');
                  }}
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
                  onChangeText={(text) => {
                    setTime(typeTime(time, text));
                    keep('time');
                  }}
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
                  onChangeText={(text) => {
                    setCalories(text);
                    keep('calories');
                  }}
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
                  onChangeText={(text) => {
                    setDistance(text);
                    keep('distance');
                  }}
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
            value={entryDate(date, today)}
            today={today}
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
        </ScrollView>
        {/* The bottom padding keeps Save clear of the home indicator. */}
        <View style={{ paddingTop: 8, paddingBottom: insets.bottom + 8 }}>
          <MainButton label="Save" onPress={save} disabled={!toSave(fields, known, now)} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboard: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  fields: { gap: 16, paddingTop: 16, paddingBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  // Two to a row; a field alone on its row takes all of it.
  column: { flexBasis: '45%', flexGrow: 1 },
  wide: { flexBasis: '100%', gap: 8 },
});
