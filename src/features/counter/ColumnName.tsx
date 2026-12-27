import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { displayName } from './gridLogic';
import { holdToRemove } from './holdToRemove';

type Props = {
  column: number;
  width: number;
  name: string;
  editing: boolean;
  removable: boolean;
  onEdit: () => void;
  onChangeName: (name: string) => void;
  onFinish: () => void;
  onRemove: () => void;
};

/**
 * A column's name. A tap turns it into a text field, which uses the phone's keyboard. Press and
 * hold asks to remove the column.
 */
export function ColumnName({
  column,
  width,
  name,
  editing,
  removable,
  onEdit,
  onChangeName,
  onFinish,
  onRemove,
}: Props) {
  const label = `Column ${column + 1} name`;
  const hint = `Ex ${column + 1}`;

  return (
    <View style={[styles.header, { width }]}>
      {editing ? (
        // Keeps a touch on the field from reaching the Screen, which would close it.
        <View onTouchStart={(event) => event.stopPropagation()}>
          <TextInput
            accessibilityLabel={label}
            value={name}
            placeholder={hint}
            placeholderTextColor={colors.mutedText}
            selectionColor={colors.accent}
            keyboardAppearance="dark"
            autoCapitalize="characters"
            autoCorrect={false}
            spellCheck={false}
            allowFontScaling={false}
            autoFocus
            returnKeyType="done"
            onChangeText={onChangeName}
            onSubmitEditing={onFinish}
            onBlur={onFinish}
            style={[styles.fill, styles.name, styles.input]}
          />
        </View>
      ) : (
        // A Text, not a field that is always there, so that a long name ends in "…".
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${displayName(name, column)}`}
          accessibilityHint={removable ? 'Press and hold to remove the column' : undefined}
          onPress={onEdit}
          // The only column can't be removed, so holding it has no second vibration.
          {...holdToRemove(removable ? onRemove : undefined)}
          style={[styles.fill, styles.button]}
        >
          <Text
            numberOfLines={1}
            allowFontScaling={false}
            style={[styles.name, !name.trim() && styles.hint]}
          >
            {displayName(name, column)}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const { grid: size } = sizes;

const styles = StyleSheet.create({
  header: {
    height: size.headerHeight,
    borderBottomWidth: size.underline,
    borderBottomColor: colors.border,
  },
  // The full header height, over the underline too, to be big enough to tap.
  fill: { height: size.headerHeight },
  button: { justifyContent: 'center' },
  name: { ...size.name, color: colors.text, textAlign: 'center' },
  input: { padding: 0 },
  hint: { color: colors.mutedText },
});
