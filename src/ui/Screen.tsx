import { type ReactNode, useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, sizes } from './theme';
import { TouchAwayContext } from './touchAway';

type Props = {
  title: string;
  /** Shown above the title, such as a Cancel link. */
  above?: ReactNode;
  children?: ReactNode;
};

export function Screen({ title, above, children }: Props) {
  // Space taken by the notch or Dynamic Island differs between iPhones.
  const insets = useSafeAreaInsets();

  const [touchListeners] = useState(() => new Set<() => void>());
  const onTouchAway = useCallback(
    (listener: () => void) => {
      touchListeners.add(listener);
      return () => {
        touchListeners.delete(listener);
      };
    },
    [touchListeners],
  );

  return (
    <TouchAwayContext.Provider value={onTouchAway}>
      <View
        // Hears every touch on the screen, including those on its buttons.
        onTouchStart={() => touchListeners.forEach((listener) => listener())}
        style={[styles.screen, { paddingTop: insets.top + 12 }]}
      >
        {above}
        {/* Capped: at the largest text sizes a long title would push the content off. */}
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} style={styles.title}>
          {title}
        </Text>
        {children}
      </View>
    </TouchAwayContext.Provider>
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
