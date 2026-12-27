// Remembers which bar was chosen. kv-store is expo-sqlite's small key-value store, a bit like
// localStorage on the web; the Sync calls let the screen start on the right bar.
import Storage from 'expo-sqlite/kv-store';

import type { Bar } from './plateMath';

const KEY = 'plates.bar';

/** The saved bar, or 45 when nothing usable is saved or it can't be read. */
export function loadBar(): Bar {
  try {
    return Storage.getItemSync(KEY) === '35' ? 35 : 45;
  } catch {
    return 45;
  }
}

export function saveBar(bar: Bar): void {
  try {
    Storage.setItemSync(KEY, String(bar));
  } catch {
    // The choice still applies until the app closes; not worth interrupting a lifter.
  }
}
