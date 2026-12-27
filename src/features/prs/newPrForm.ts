// What the New PR form shows and saves (SPEC.md 4.3 and 4.4).

import { localDate } from './dates';
import { cleanName } from './names';
import type { Measure, Ranking } from './ranking';
import type { Save } from './store';
import {
  parseCount,
  parseDistance,
  parseTimeDigits,
  parseWeight,
  type DistanceUnit,
} from './values';

/** In the order of the chips and fields. */
export const MEASURES: readonly Measure[] = ['weight', 'reps', 'time', 'calories', 'distance'];

/** The fields as typed, including ones whose measure is off. */
export type NewPrFields = {
  name: string;
  /** The measures tapped on, the first one turned on first. */
  chosen: readonly Measure[];
  weight: string;
  /** Null until something is typed: it then reads 1 while Weight is on, and blank otherwise. */
  reps: string | null;
  /** Digits only, which fill in from the right. */
  time: string;
  calories: string;
  distance: string;
  distanceUnit: DistanceUnit;
  /** `YYYY-MM-DD` as picked, or null for today. */
  date: string | null;
  notes: string;
};

/**
 * The measures that are on: the chosen ones, the one a known exercise is ranked by, and Reps
 * whenever Weight is on. Reps added that way goes off with Weight.
 */
export function measuresOn(chosen: readonly Measure[], rankedBy: Measure | null): Measure[] {
  const on = [...chosen];
  if (rankedBy && !on.includes(rankedBy)) on.push(rankedBy);
  if (on.includes('weight') && !on.includes('reps')) on.push('reps');
  return on;
}

export function toggleMeasure(chosen: readonly Measure[], measure: Measure): Measure[] {
  return chosen.includes(measure)
    ? chosen.filter((other) => other !== measure)
    : [...chosen, measure];
}

/**
 * A known exercise's last used measures, as chips tapped on. Reps saved with Weight counts as the
 * one Weight adds, so it goes off with Weight.
 */
export function rememberedMeasures(last: readonly Measure[]): Measure[] {
  return last.includes('weight') ? last.filter((measure) => measure !== 'reps') : [...last];
}

/**
 * The measures for a name that now means another exercise: `base`, plus those on now that have a
 * value typed, so nothing typed is hidden. Typed reps don't count while Weight turned Reps on and
 * stays on.
 */
export function keepTyped(
  base: readonly Measure[],
  on: readonly Measure[],
  typed: Pick<NewPrFields, Measure>,
): Measure[] {
  const kept = [...base];
  for (const measure of on) {
    if (measure !== 'reps' && typed[measure].trim() !== '' && !kept.includes(measure)) {
      kept.push(measure);
    }
  }
  const fromWeight = on.includes('weight') && kept.includes('weight');
  if (on.includes('reps') && typed.reps?.trim() && !fromWeight) {
    if (!kept.includes('reps')) kept.push('reps');
  }
  return kept;
}

/** How a new exercise is ranked (the table in SPEC.md 4.4), or null if nothing is on. */
export function defaultRanking(on: readonly Measure[]): Ranking | null {
  // `on` is in the order turned on, so its first item is the one for reps, calories or distance.
  const measure = on.includes('weight') ? 'weight' : on.includes('time') ? 'time' : on[0];
  return measure ? { measure, timeDirection: 'faster' } : null;
}

export function repsText(reps: string | null, on: readonly Measure[]): string {
  return reps ?? (on.includes('weight') ? '1' : '');
}

/** The day an entry gets. Never after today, even if the phone's time zone moved since the pick. */
export function entryDate(picked: string | null, today: string): string {
  return picked !== null && picked < today ? picked : today;
}

/** The time digits after an edit of the formatted time. A seventh digit is ignored. */
export function typeTime(previous: string, text: string): string {
  const digits = text.replace(/\D/g, '').replace(/^0+/, '');
  return digits.length > 6 ? previous : digits;
}

/**
 * What to save, or null while something is missing or invalid. `known` is the ranking of the
 * exercise with this name, or null if the name is new.
 */
export function toSave(fields: NewPrFields, known: Ranking | null, now: Date): Save | null {
  const on = measuresOn(fields.chosen, known?.measure ?? null);
  const ranking = known ?? defaultRanking(on);
  if (cleanName(fields.name) === '' || !ranking) return null;

  let invalid = false;
  /** Null if the measure is off or blank. */
  function read(measure: Measure, text: string, parse: (text: string) => number | null) {
    if (!on.includes(measure) || text.trim() === '') return null;
    const value = parse(text);
    if (value === null) invalid = true;
    return value;
  }

  const weight = read('weight', fields.weight, parseWeight);
  const reps = repsText(fields.reps, on);
  // Reps are never blank while Weight is on.
  if (on.includes('weight') && reps.trim() === '') return null;
  // The 1 that Weight fills in isn't saved without a weight, unless reps is what counts.
  const automatic = fields.reps === null && weight === null && ranking.measure !== 'reps';
  const distance = read('distance', fields.distance, parseDistance);
  const entry = {
    date: entryDate(fields.date, localDate(now)),
    weight,
    reps: automatic ? null : read('reps', reps, parseCount),
    time: read('time', fields.time, parseTimeDigits),
    calories: read('calories', fields.calories, parseCount),
    distance,
    distanceUnit: distance === null ? null : fields.distanceUnit,
    notes: fields.notes.trim() || null,
  };
  if (invalid || entry[ranking.measure] === null) return null;

  // The ranking is only used when the exercise is new.
  return { name: fields.name, entry, measures: on, ranking };
}
