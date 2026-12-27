// Keeps the tally after the app closes. kv-store is expo-sqlite's small key-value store, a bit like
// localStorage on the web. The Sync calls let the screen start on the saved count, keep writes in
// order, and have the last tap saved even if the app is swiped away at once.
import Storage from 'expo-sqlite/kv-store';

import { createTally, parseTally, serializeTally, type TallyState } from './tallyLogic';

const KEY = 'counter.tally';

/** The saved tally, or a new one when nothing usable is saved or it can't be read. */
export function loadTally(): TallyState {
  const read = () => parseTally(Storage.getItemSync(KEY));
  try {
    return read();
  } catch {
    // Once more: giving up shows zero, and the next tap would save over the real tally.
    try {
      return read();
    } catch {
      return createTally();
    }
  }
}

export function saveTally(tally: TallyState): void {
  try {
    Storage.setItemSync(KEY, serializeTally(tally));
  } catch {
    // The count still works until the app closes; not worth interrupting a workout.
  }
}
