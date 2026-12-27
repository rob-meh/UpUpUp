// Temporary: lets the shared controls be tried on a phone. Issue #8 removes it.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { MainButton, SecondaryButton } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { colors } from '../../ui/theme';

export function ControlsDemo() {
  const [taps, setTaps] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const tap = () => setTaps((count) => count + 1);
  const toggle = (name: string) =>
    setSelected((names) =>
      names.includes(name) ? names.filter((other) => other !== name) : [...names, name],
    );

  return (
    <View style={styles.demo}>
      <Text style={styles.count}>Taps: {taps}</Text>
      <MainButton label="Main" onPress={tap} />
      <MainButton label="Main off" onPress={tap} disabled />
      <SecondaryButton label="Secondary" onPress={tap} />
      <SecondaryButton label="Secondary off" onPress={tap} disabled />
      <View style={styles.chips}>
        {['1', 'Weight', 'Reps'].map((name) => (
          <Chip
            key={name}
            label={name}
            selected={selected.includes(name)}
            onPress={() => toggle(name)}
          />
        ))}
        <Chip label="Off" selected={false} onPress={tap} disabled />
        <Chip label="Locked on" selected onPress={tap} disabled />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  demo: { marginTop: 16, gap: 12 },
  count: { color: colors.text, fontSize: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
