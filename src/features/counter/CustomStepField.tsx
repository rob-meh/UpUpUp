import { StyleSheet, Text, TextInput, View } from 'react-native';

import { SecondaryButton } from '../../ui/Button';
import { colors, sizes } from '../../ui/theme';

type Props = {
  /** The step that stays if nothing valid is typed. Shown as the grey hint. */
  previousStep: number;
  onChangeText: (text: string) => void;
  onDone: () => void;
};

export function CustomStepField({ previousStep, onChangeText, onDone }: Props) {
  return (
    <View>
      <Text style={styles.label}>Custom step, 1 to 999</Text>
      <View style={styles.row}>
        <TextInput
          accessibilityLabel="Custom step"
          // The number pad has no Return key, hence the Done button.
          keyboardType="number-pad"
          keyboardAppearance="dark"
          maxLength={3}
          autoFocus
          placeholder={String(previousStep)}
          placeholderTextColor={colors.mutedText}
          selectionColor={colors.accent}
          onChangeText={onChangeText}
          style={styles.input}
        />
        <SecondaryButton label="Done" onPress={onDone} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...sizes.fieldLabel, color: colors.mutedText },
  row: { flexDirection: 'row', alignItems: 'center', gap: sizes.actionRow.gap },
  input: {
    flex: 1,
    minHeight: sizes.input.height,
    borderRadius: sizes.input.borderRadius,
    borderWidth: sizes.input.borderWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: sizes.input.paddingHorizontal,
    fontSize: sizes.input.fontSize,
    color: colors.text,
  },
});
