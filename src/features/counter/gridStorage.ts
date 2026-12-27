// Keeps the grid after the app closes, the same way `tallyStorage.ts` keeps the tally.
import Storage from 'expo-sqlite/kv-store';

import { createGrid, type Grid, parseGrid, serializeGrid } from './gridLogic';

const KEY = 'counter.grid';

/** The saved grid, or a new one when nothing usable is saved or it can't be read. */
export function loadGrid(): Grid {
  const read = () => parseGrid(Storage.getItemSync(KEY));
  try {
    return read();
  } catch {
    // Once more: giving up shows an empty grid, and the next tap would save over the real one.
    try {
      return read();
    } catch {
      return createGrid();
    }
  }
}

export function saveGrid(grid: Grid): void {
  try {
    Storage.setItemSync(KEY, serializeGrid(grid));
  } catch {
    // The grid still works until the app closes; not worth interrupting a workout.
  }
}
