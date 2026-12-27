import { useFocusEffect } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useState } from 'react';

import { Screen } from '../../ui/Screen';
import { Grid } from './Grid';
import { createGrid } from './gridLogic';
import { type Mode, ModeSwitch } from './ModeSwitch';
import { Tally, useTally } from './Tally';

// Names this screen's hold on the screen, so releasing it releases no one else's.
const AWAKE_TAG = 'counter';

export function CounterScreen() {
  const [mode, setMode] = useState<Mode>('Tally');
  // Both modes' numbers are held here, so they last while the other mode shows.
  const [tally, setTally] = useTally();
  const [grid, setGrid] = useState(createGrid);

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
      <ModeSwitch mode={mode} onChange={setMode} />
      {mode === 'Tally' ? (
        <Tally tally={tally} setTally={setTally} />
      ) : (
        <Grid grid={grid} setGrid={setGrid} />
      )}
    </Screen>
  );
}
