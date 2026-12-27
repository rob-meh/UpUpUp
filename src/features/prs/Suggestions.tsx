import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';

type Props = { names: readonly string[]; onPick: (name: string) => void };

/** Past exercise names to tap, under the Exercise field. */
export function Suggestions({ names, onPick }: Props) {
  if (names.length === 0) return null;
  return (
    <View testID="suggestions" style={styles.list}>
      {names.map((name) => (
        <Pressable
          key={name}
          accessibilityRole="button"
          onPress={() => onPick(name)}
          style={styles.row}
        >
          <Text style={styles.name}>{name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    marginTop: 6,
    borderRadius: sizes.input.borderRadius,
    backgroundColor: colors.surface,
  },
  row: {
    minHeight: sizes.minTouch,
    justifyContent: 'center',
    paddingHorizontal: sizes.input.paddingHorizontal,
    paddingVertical: 8,
  },
  name: { fontSize: sizes.input.fontSize, color: colors.text },
});
