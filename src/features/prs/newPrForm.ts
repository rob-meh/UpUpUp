// What the New PR form saves (SPEC.md 4.3).

import { localDate } from './dates';
import { cleanName } from './names';
import type { Save } from './store';
import { parseCount, parseWeight } from './values';

/** The fields as typed. */
export type NewPrFields = { name: string; weight: string; reps: string };

/** What to save, or null while a required field is blank or invalid. */
export function toSave({ name, weight, reps }: NewPrFields, now: Date): Save | null {
  const pounds = parseWeight(weight);
  const count = parseCount(reps);
  if (cleanName(name) === '' || pounds === null || count === null) return null;
  return {
    name,
    entry: {
      date: localDate(now),
      weight: pounds,
      reps: count,
      time: null,
      calories: null,
      distance: null,
      distanceUnit: null,
      notes: null,
    },
    measures: ['weight', 'reps'],
    // Only used when the exercise is new.
    ranking: { measure: 'weight', timeDirection: 'faster' },
  };
}
