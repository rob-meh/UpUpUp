import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, sizes } from './theme';

type Props = {
  title: string;
  /** Shown above the title, such as a Cancel link. */
  above?: ReactNode;
  children?: ReactNode;
};

export function Screen({ title, above, children }: Props) {
  // Space taken by the notch or Dynamic Island differs between iPhones.
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      {above}
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {children}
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
