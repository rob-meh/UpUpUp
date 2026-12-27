// What the Plates screen shows, and how typing and tapping change it.
import {
  addPlate,
  loadForTarget,
  removePlate,
  totalWeight,
  type Bar,
  type Plate,
} from './plateMath';

export type PlateState = {
  /** The text in the target box. */
  target: string;
  /** Plates on one side, heaviest first. */
  perSide: Plate[];
  message: string | null;
  /** While the target is being deleted: the heaviest load since the deleting began. */
  held: Plate[] | null;
};

export const EMPTY: PlateState = { target: '', perSide: [], message: null, held: null };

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
  // Trimmed for pasted text. Some regions' decimal keypad has a comma instead of a point.
  const target = text.trim().replace(',', '.');
  if (!TYPABLE.test(target)) return state;

  const load = loadForTarget(target, bar);
  const held = isDeletion(state.target, target) ? heavier(state.held, state.perSide) : null;
  // Deleting 495 passes through 49 and 4, and must end with the plates for 495.
  if (held && (load === null || Number(target) < bar)) {
    return { target, perSide: held, message: null, held };
  }
  if (load === null) return { target, perSide: state.perSide, message: null, held };
  return { target, perSide: load.perSide, message: load.message, held };
}

function heavier(held: Plate[] | null, perSide: Plate[]): Plate[] {
  // The bar adds the same to both, so any bar will do for comparing.
  return held && totalWeight(45, held) > totalWeight(45, perSide) ? held : perSide;
}

/** Recalculates when there is a target. Otherwise the plates stay. */
export function changeBar(state: PlateState, bar: Bar): PlateState {
  const load = loadForTarget(state.target, bar);
  return load === null ? state : { ...state, perSide: load.perSide, message: load.message };
}

// Changing plates by hand empties the target box.
export function add(state: PlateState, plate: Plate): PlateState {
  return { ...EMPTY, perSide: addPlate(state.perSide, plate) };
}

export function remove(state: PlateState, plate: Plate): PlateState {
  return { ...EMPTY, perSide: removePlate(state.perSide, plate) };
}
