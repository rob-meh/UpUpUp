import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '../../ui/Screen';
import { colors, sizes } from '../../ui/theme';
import { type Look, TactileButton } from './TactileButton';

const options: { look: Look; name: string }[] = [
  { look: 'flat', name: 'Today' },
  { look: 'raised', name: '1. Raised key' },
  { look: 'rubber', name: '2. Rubber' },
  { look: 'clicker', name: '3. Clicker' },
  { look: 'pad', name: '4. Light pad' },
];

/** Temporary: compares ways to make a button feel pressed. Not for merging. */
export function ButtonsDemoScreen() {
  return (
    <Screen title="Buttons">
      <View style={styles.options}>
        {options.map((option) => (
          <Option key={option.look} {...option} />
        ))}
      </View>
    </Screen>
  );
}

// Each keeps its own count, so a tap redraws only its own option.
function Option({ look, name }: { look: Look; name: string }) {
  const [count, setCount] = useState(0);
  return (
    <View style={styles.option}>
      <View style={styles.caption}>
        <Text allowFontScaling={false} style={styles.name}>
          {name}
        </Text>
        <Text allowFontScaling={false} testID={`count-${look}`} style={styles.count}>
          {count}
        </Text>
      </View>
      <TactileButton look={look} name={name} onPress={() => setCount((current) => current + 1)} />
    </View>
  );
}

const styles = StyleSheet.create({
  options: { flex: 1, gap: 12, paddingTop: 6, paddingBottom: 14 },
  option: { flex: 1, gap: 6 },
  caption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  name: { color: colors.mutedText, fontSize: 15, fontWeight: '700' },
  count: {
    color: colors.text,
    fontSize: 20,
    fontWeight: sizes.tally.countFontWeight,
    fontVariant: ['tabular-nums'],
  },
});
