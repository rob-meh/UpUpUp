import type { ComponentProps } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, sizes } from './theme';

type Props = ComponentProps<typeof TextInput> & { label: string };

/** A labelled text input. */
export function TextField({ label, ...input }: Props) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        // VoiceOver doesn't connect the text above with the input by itself.
        accessibilityLabel={label}
        keyboardAppearance="dark"
        placeholderTextColor={colors.mutedText}
        selectionColor={colors.accent}
        style={styles.input}
        {...input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...sizes.fieldLabel, color: colors.mutedText },
  input: {
    // minHeight, so large accessibility text makes the input grow, not clip.
    minHeight: sizes.input.height,
    borderRadius: sizes.input.borderRadius,
    borderWidth: sizes.input.borderWidth,
    borderColor: colors.border,
    paddingHorizontal: sizes.input.paddingHorizontal,
    fontSize: sizes.input.fontSize,
    color: colors.text,
    backgroundColor: colors.surface,
  },
});
