export type Bar = 45 | 35;

export type Plate = 55 | 45 | 35 | 25 | 15 | 10 | 5 | 2.5;

export type TargetLoad = {
  /** Plates on one side, heaviest first. */
  perSide: Plate[];
  total: number;
  message: string | null;
};

/** Every plate, heaviest first. */
export const PLATES: readonly Plate[] = [55, 45, 35, 25, 15, 10, 5, 2.5];

export const MAX_PER_SIDE = 10;

const MAX_TARGET = 1000;

// No 55s: the gym has only two.
const TARGET_PLATES: readonly Plate[] = [45, 35, 25, 15, 10, 5, 2.5];

// Digits with at most one decimal place, e.g. "225", "227.5", "227." or ".5".
const TARGET_PATTERN = /^(\d+(\.\d?)?|\.\d)$/;

export function totalWeight(bar: Bar, perSide: readonly Plate[]): number {
  return perSide.reduce<number>((total, plate) => total + 2 * plate, bar);
}

export function countOf(perSide: readonly Plate[], plate: Plate): number {
  return perSide.filter((other) => other === plate).length;
}

/** Adds one plate per side, keeping heaviest first. Does nothing at MAX_PER_SIDE. */
export function addPlate(perSide: readonly Plate[], plate: Plate): Plate[] {
  if (countOf(perSide, plate) >= MAX_PER_SIDE) return [...perSide];
  return [...perSide, plate].sort((a, b) => b - a);
}

/** Takes one plate per side off. Does nothing when there is none. */
export function removePlate(perSide: readonly Plate[], plate: Plate): Plate[] {
  const index = perSide.indexOf(plate);
  return perSide.filter((_, i) => i !== index);
}

/**
 * Works out the plates for the text in the target box.
 * Returns null when there is no usable target, so the current plates stay.
 */
export function loadForTarget(text: string, bar: Bar): TargetLoad | null {
  const trimmed = text.trim();
  if (!TARGET_PATTERN.test(trimmed)) return null;

  const target = Number(trimmed);
  if (target < bar) return emptyBar(bar, `Below the ${bar} lb bar`);
  if (target > MAX_TARGET) return emptyBar(bar, 'More than the bar can hold');

  const perSide: Plate[] = [];
  // Counted in tenths of a pound so that decimals stay exact.
  let remaining = Math.round(target * 10) - bar * 10;
  for (const plate of TARGET_PLATES) {
    const pair = plate * 2 * 10;
    while (remaining >= pair) {
      perSide.push(plate);
      remaining -= pair;
    }
  }

  const total = totalWeight(bar, perSide);
  return { perSide, total, message: remaining === 0 ? null : `Closest below: ${total} lb` };
}

function emptyBar(bar: Bar, message: string): TargetLoad {
  return { perSide: [], total: bar, message };
}
