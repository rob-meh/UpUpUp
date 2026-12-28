import { useFocusEffect, useNavigation } from 'expo-router';
import type { BottomTabNavigationProp } from 'expo-router/js-tabs';
import type { ParamListBase } from 'expo-router/react-navigation';
import { useCallback, useContext, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SecondaryButton } from './Button';
import { sizes } from './theme';
import { TouchAwayContext } from './touchAway';

/**
 * Reset from SPEC.md section 5: a second tap within 3 seconds confirms, and
 * tapping anything else cancels. Put it inside a `Screen` in a tab.
 * `compact` is for one in a row of keys, like Grid's.
 */
export function ResetButton({ onReset, compact }: { onReset: () => void; compact?: boolean }) {
  const [armed, setArmed] = useState(false);
  const onTouchAway = useContext(TouchAwayContext);
  const navigation = useNavigation<BottomTabNavigationProp<ParamListBase>>();
  const disarm = useCallback(() => setArmed(false), []);

  useEffect(() => onTouchAway(disarm), [onTouchAway, disarm]);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(disarm, sizes.reset.confirmMs);
    return () => clearTimeout(timer);
  }, [armed, disarm]);

  // The tab bar is outside the Screen, so its taps are heard from the navigator:
  // leaving this tab, or tapping it again.
  useFocusEffect(
    useCallback(() => {
      const stopListening = navigation.addListener('tabPress', disarm);
      return () => {
        stopListening();
        disarm();
      };
    }, [navigation, disarm]),
  );

  function handlePress() {
    if (armed) onReset();
    setArmed(!armed);
  }

  return (
    // Keeps a touch on this button from reaching the Screen, which would cancel.
    <View style={styles.wrapper} onTouchStart={(event) => event.stopPropagation()}>
      <SecondaryButton
        label={armed ? 'Tap to confirm' : 'Reset'}
        onPress={handlePress}
        heavy
        compact={compact}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1 },
});
