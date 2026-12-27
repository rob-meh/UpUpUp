import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { SecondaryButton } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { colors, sizes } from '../../ui/theme';
import { Barbell } from './Barbell';
import { loadBar, saveBar } from './barChoice';
import { BarPicker } from './BarPicker';
import { PlateRow } from './PlateRow';
import { countOf, totalWeight, type Bar, type Plate } from './plateMath';
import { add, changeBar, EMPTY, remove, typeTarget } from './plateState';

// Two cards to a row.
const ROWS: readonly (readonly [Plate, Plate])[] = [
  [55, 45],
  [35, 25],
  [15, 10],
  [5, 2.5],
];

/** How long typing must pause before VoiceOver reads the message. */
const ANNOUNCE_DELAY_MS = 1000;

export function PlatesScreen() {
  const [{ target, perSide, message }, setState] = useState(EMPTY);

  // Passing the function, not its result, reads storage only on the first render.
  const [bar, setBar] = useState<Bar>(loadBar);

  // VoiceOver stays on the target box while typing, so the message has to be read out.
  // Each keystroke changes the target, which starts the wait again.
  const navigation = useNavigation();
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      // Tabs stay mounted: say nothing if another one is showing by now.
      if (!navigation.isFocused()) return;
      // Queued, so that it doesn't cut off VoiceOver reading the key just typed.
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
    }, ANNOUNCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [message, target, navigation]);

  function chooseBar(choice: Bar) {
    setBar(choice);
    saveBar(choice);
    setState((current) => changeBar(current, choice));
  }

  return (
    <Screen title="Plates">
      {/* Scrolls on small phones and with large text. */}
      {/* The decimal keypad has no Return key: a tap on empty space or a drag closes it.
          "handled" also lets the buttons work on the first tap while it is open. */}
      <ScrollView
        testID="plates-scroll"
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.top}>
          <TextInput
            accessibilityLabel="Target weight in pounds"
            value={target}
            onChangeText={(text) => setState((current) => typeTarget(current, text, bar))}
            placeholder="Target lb"
            placeholderTextColor={colors.mutedText}
            keyboardType="decimal-pad"
            keyboardAppearance="dark"
            // Tapping a filled box selects the number, so typing replaces it.
            selectTextOnFocus
            style={styles.target}
          />
          <BarPicker bar={bar} onChange={chooseBar} />
        </View>
        <Text testID="total" style={styles.total}>
          {totalWeight(bar, perSide)}
          <Text style={styles.unit}> lb</Text>
        </Text>
        {/* Always there, so the cards don't jump when a message appears. */}
        <Text testID="message" style={styles.message}>
          {message}
        </Text>
        <Barbell perSide={perSide} />
        {ROWS.map((row) => (
          <View key={row[0]} style={styles.row}>
            {row.map((plate) => (
              <PlateRow
                key={plate}
                plate={plate}
                count={countOf(perSide, plate)}
                // The function form sees the latest plates, even after very fast taps.
                onAdd={() => setState((current) => add(current, plate))}
                onRemove={() => setState((current) => remove(current, plate))}
              />
            ))}
          </View>
        ))}
        <SecondaryButton
          label="Clear"
          minHeight={sizes.plates.clearHeight}
          onPress={() => setState(EMPTY)}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: 12, gap: sizes.plates.gap },
  top: { flexDirection: 'row', flexWrap: 'wrap', gap: sizes.plates.gap },
  target: {
    flexGrow: 1,
    // A fixed starting width, so wrapping doesn't depend on what is in the box.
    flexBasis: sizes.plates.targetMinWidth,
    // Narrower than this and the bar buttons move to their own line (large text).
    minWidth: sizes.plates.targetMinWidth,
    minHeight: sizes.plates.bar.height,
    paddingHorizontal: sizes.input.paddingHorizontal,
    borderRadius: sizes.input.borderRadius,
    borderWidth: sizes.input.borderWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: sizes.input.fontSize,
  },
  message: { ...sizes.plates.message, color: colors.mutedText, textAlign: 'center' },
  total: { ...sizes.plates.total, color: colors.text, textAlign: 'center' },
  unit: { ...sizes.plates.unit, color: colors.mutedText },
  row: { flexDirection: 'row', gap: sizes.plates.gap },
});
