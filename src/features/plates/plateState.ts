// What the Plates screen shows, and how typing and tapping change it.
import { addPlate, loadForTarget, removePlate, type Bar, type Plate } from './plateMath';

export type PlateState = {
  /** The text in the target box. */
  target: string;
  /** Plates on one side, heaviest first. */
  perSide: Plate[];
  message: string | null;
};

export const EMPTY: PlateState = { target: '', perSide: [], message: null };

// What the box accepts, including half-typed text such as "" or ".": one decimal place at most.
const TYPABLE = /^\d*(\.\d?)?$/;

/** True when `after` is `before` with one run of characters taken out. */
function isDeletion(before: string, after: string): boolean {
  const removed = before.length - after.length;
  if (removed <= 0) return false;
  for (let start = 0; start <= after.length; start++) {
    if (before.slice(0, start) + before.slice(start + removed) === after) return true;
  }
  return false;
}

export function typeTarget(state: PlateState, text: string, bar: Bar): PlateState {
  // Some regions' decimal keypad has a comma instead of a point.
  const target = text.replace(',', '.');
  if (!TYPABLE.test(target)) return state;

  const load = loadForTarget(target, bar);
  // Backspacing passes through numbers like 22 and 2. They must not empty the bar.
  const keep = load === null || (Number(target) < bar && isDeletion(state.target, target));
  if (keep) return { target, perSide: state.perSide, message: null };
  return { target, perSide: load.perSide, message: load.message };
}

/** Recalculates when there is a target. Otherwise the plates stay. */
export function changeBar(state: PlateState, bar: Bar): PlateState {
  const load = loadForTarget(state.target, bar);
  return load === null ? state : { ...state, perSide: load.perSide, message: load.message };
}

// Changing plates by hand empties the target box.
export function add(state: PlateState, plate: Plate): PlateState {
  return { target: '', perSide: addPlate(state.perSide, plate), message: null };
}

export function remove(state: PlateState, plate: Plate): PlateState {
  return { target: '', perSide: removePlate(state.perSide, plate), message: null };
}
