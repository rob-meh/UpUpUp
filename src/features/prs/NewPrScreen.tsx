import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openAppDatabase } from '../../db/database';
import { LinkButton, MainButton } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { TextField } from '../../ui/TextField';
import { colors } from '../../ui/theme';
import { toSave } from './newPrForm';
import { saveEntry } from './store';

export function NewPrScreen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('1');
  const repsInput = useRef<ComponentRef<typeof TextInput>>(null);
  // A second tap can land before the screen has closed.
  const saved = useRef(false);

  const fields = { name, weight, reps };

  // So that typing replaces the number. `selectTextOnFocus` doesn't work for a tap on iOS, and
  // waiting a frame lets the tap place its cursor first.
  function selectReps() {
    requestAnimationFrame(() => repsInput.current?.setSelection(0, reps.length));
  }

  function save() {
    // Built again here, so the date is the day Save is tapped.
    const toStore = toSave(fields, new Date());
    if (!toStore || saved.current) return;
    saveEntry(openAppDatabase(), toStore);
    saved.current = true;
    router.back();
  }

  return (
    // Shrinks the screen by the keyboard's height, so Save stays above it.
    <KeyboardAvoidingView behavior="padding" style={styles.keyboard}>
      <Screen title="New PR" above={<LinkButton label="Cancel" onPress={() => router.back()} />}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.fields}
          // Otherwise the first tap on Save would only close the keyboard.
          keyboardShouldPersistTaps="handled"
          // The number pads have no Done key.
          keyboardDismissMode="on-drag"
        >
          <TextField
            label="Exercise"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
          />
          <View style={styles.row}>
            <View style={styles.column}>
              <TextField
                label="Weight (lb)"
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
                maxLength={6}
              />
            </View>
            <View style={styles.column}>
              <TextField
                label="Reps"
                ref={repsInput}
                value={reps}
                onChangeText={setReps}
                onFocus={selectReps}
                // Reps are never blank while there is a weight (SPEC.md 4.3).
                onBlur={() => setReps((typed) => typed || '1')}
                keyboardType="number-pad"
                maxLength={4}
              />
            </View>
          </View>
        </ScrollView>
        {/* The bottom padding keeps Save clear of the home indicator. */}
        <View style={{ paddingTop: 8, paddingBottom: insets.bottom + 8 }}>
          <MainButton label="Save" onPress={save} disabled={!toSave(fields, new Date())} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboard: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  fields: { gap: 16, paddingTop: 16, paddingBottom: 8 },
  row: { flexDirection: 'row', gap: 12 },
  column: { flex: 1 },
});
