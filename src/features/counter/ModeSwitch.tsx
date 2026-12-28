import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';

const MODES = ['Tally', 'Grid'] as const;

export type Mode = (typeof MODES)[number];

export function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  return (
    <View style={styles.card}>
      {MODES.map((name) => {
        const selected = name === mode;
        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(name)}
            style={[styles.part, selected && styles.selected]}
          >
            <Text allowFontScaling={false} style={[styles.label, selected && styles.selectedLabel]}>
              {name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    padding: sizes.modeSwitch.padding,
    marginTop: sizes.modeSwitch.marginTop,
    marginBottom: sizes.modeSwitch.marginBottom,
    borderRadius: sizes.modeSwitch.borderRadius,
    backgroundColor: colors.surface,
  },
  part: {
    flex: 1,
    height: sizes.modeSwitch.height,
    borderRadius: sizes.modeSwitch.partRadius,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.accent },
  label: {
    fontSize: sizes.modeSwitch.fontSize,
    fontWeight: sizes.modeSwitch.fontWeight,
    color: colors.text,
  },
  selectedLabel: { color: colors.onAccent },
});
