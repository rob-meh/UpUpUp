import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { endOfDay, formatDate, localDate, parseLocalDate } from './dates';

type Props = {
  /** `YYYY-MM-DD`, as is `today`. */
  value: string;
  today: string;
  /** The last day that can be picked, if that isn't today. */
  latest?: string;
  onPick: (date: string) => void;
  /** Called once the calendar has a place and size, so the form can scroll to it. */
  onCalendarLayout: () => void;
};

/** A field that opens the iPhone calendar under itself, and closes it when tapped again. */
export function DateField({ value, today, latest = today, onPick, onCalendarLayout }: Props) {
  const [open, setOpen] = useState(false);
  const text = formatDate(value, today);

  function toggle() {
    // The calendar would be hidden behind the keyboard.
    Keyboard.dismiss();
    setOpen((before) => !before);
  }

  return (
    <View>
      <Text style={styles.label}>Date</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Date"
        accessibilityValue={{ text }}
        accessibilityState={{ expanded: open }}
        onPress={toggle}
        style={styles.field}
      >
        <Text style={styles.text}>{text}</Text>
      </Pressable>
      {open && (
        // It stays open on a pick: turning the month or year wheel is a pick too.
        <View testID="calendar" onLayout={onCalendarLayout}>
          <DateTimePicker
            testID="date-picker"
            mode="date"
            display="inline"
            themeVariant="dark"
            accentColor={colors.accent}
            value={parseLocalDate(value)}
            maximumDate={endOfDay(parseLocalDate(latest))}
            onValueChange={(_event, picked) => onPick(localDate(picked))}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...sizes.fieldLabel, color: colors.mutedText },
  // Matches `TextField`.
  field: {
    minHeight: sizes.input.height,
    justifyContent: 'center',
    borderRadius: sizes.input.borderRadius,
    borderWidth: sizes.input.borderWidth,
    borderColor: colors.border,
    paddingHorizontal: sizes.input.paddingHorizontal,
    backgroundColor: colors.surface,
  },
  text: { fontSize: sizes.input.fontSize, color: colors.text },
});
