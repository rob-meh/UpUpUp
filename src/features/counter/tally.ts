/** The Tally rules from SPEC.md 5.1. Every function returns a new tally. */

export const STEPS = [1, 5, 10, 25] as const;

export type TallyState = {
  count: number;
  /** What one tap adds. */
  step: number;
};

export function createTally(): TallyState {
  return { count: 0, step: STEPS[0] };
}

export function addStep(tally: TallyState): TallyState {
  return { ...tally, count: tally.count + tally.step };
}

export function selectStep(tally: TallyState, step: number): TallyState {
  return { ...tally, step };
}
