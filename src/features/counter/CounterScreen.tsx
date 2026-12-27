import { useFocusEffect } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback } from 'react';

import { Screen } from '../../ui/Screen';
import { Tally } from './Tally';

// Names this screen's hold on the screen, so releasing it releases no one else's.
const AWAKE_TAG = 'counter';

export function CounterScreen() {
  // SPEC.md section 5: awake only while this tab is open. Tabs stay mounted after switching away,
  // so this follows focus; `useKeepAwake` would hold on for as long as the screen is mounted.
  useFocusEffect(
    useCallback(() => {
      activateKeepAwakeAsync(AWAKE_TAG).catch(() => {});
      return () => {
        deactivateKeepAwake(AWAKE_TAG).catch(() => {});
      };
    }, []),
  );

  return (
    <Screen title="Counter">
      <Tally />
    </Screen>
  );
}
