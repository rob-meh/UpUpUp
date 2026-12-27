/** The Tally rules from SPEC.md 5.1. Every function returns a new tally. */

export const STEPS = [1, 5, 10, 25] as const;

const MAX_STEP = 999;

/** A typed custom step: a whole number from 1 to 999, or null if it isn't one. */
export function parseStep(text: string): number | null {
  if (!/^\d+$/.test(text)) return null;
  const step = Number(text);
  return step >= 1 && step <= MAX_STEP ? step : null;
}

export type TallyState = {
  count: number;
  /** What one tap adds. */
  step: number;
  /** What each tap added, oldest first, for Undo. */
  history: number[];
};

export function createTally(): TallyState {
  return { count: 0, step: STEPS[0], history: [] };
}

export function addStep(tally: TallyState): TallyState {
  return { ...tally, count: tally.count + tally.step, history: [...tally.history, tally.step] };
}

/** Reverses the last tap. Does nothing when there is none left. */
export function undo(tally: TallyState): TallyState {
  const last = tally.history.at(-1);
  if (last === undefined) return tally;
  return { ...tally, count: tally.count - last, history: tally.history.slice(0, -1) };
}

/** Back to zero with nothing to undo. The chosen step stays. */
export function reset(tally: TallyState): TallyState {
  return { ...createTally(), step: tally.step };
}

export function selectStep(tally: TallyState, step: number): TallyState {
  return { ...tally, step };
}

/** The text that is saved. The count is left out: it is always the sum of the history. */
export function serializeTally({ step, history }: TallyState): string {
  return JSON.stringify({ step, history });
}

const isStep = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_STEP;

/** A saved tally read back, or a new one if the text is missing or unreadable in any part. */
export function parseTally(text: string | null): TallyState {
  if (text === null) return createTally();

  let saved: unknown;
  try {
    saved = JSON.parse(text);
  } catch {
    return createTally();
  }
  if (typeof saved !== 'object' || saved === null) return createTally();

  const { step, history } = saved as { step?: unknown; history?: unknown };
  if (!isStep(step) || !Array.isArray(history) || !history.every(isStep)) return createTally();

  return { count: history.reduce((sum, added) => sum + added, 0), step, history };
}
