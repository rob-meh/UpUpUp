// Remembers whether Counter was last used as Tally or Grid.
import Storage from 'expo-sqlite/kv-store';

import type { Mode } from './ModeSwitch';

const KEY = 'counter.mode';

/** The saved mode, or Tally when nothing usable is saved or it can't be read. */
export function loadMode(): Mode {
  try {
    return Storage.getItemSync(KEY) === 'Grid' ? 'Grid' : 'Tally';
  } catch {
    return 'Tally';
  }
}

export function saveMode(mode: Mode): void {
  try {
    Storage.setItemSync(KEY, mode);
  } catch {
    // The mode still applies until the app closes.
  }
}
