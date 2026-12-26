import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, sizes } from './theme';

type Props = { title: string };

export function Screen({ title }: Props) {
  // Space taken by the notch or Dynamic Island differs between iPhones.
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <Text testID="screen-title" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: sizes.screenPadding,
    backgroundColor: colors.background,
  },
  title: { ...sizes.screenTitle, color: colors.text },
});
