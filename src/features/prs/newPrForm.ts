// What the New PR form shows and saves (SPEC.md 4.3 and 4.4).

import { localDate } from './dates';
import { cleanName } from './names';
import type { Measure, Ranking } from './ranking';
import type { NewEntry, Save } from './store';
import {
  parseCount,
  parseDistance,
  parseTimeDigits,
  formatTime,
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

/** A saved entry as the form shows it, so that saving it untouched changes none of its values. */
export function fieldsFromEntry(name: string, entry: NewEntry): NewPrFields {
  const text = (value: number | null) => (value === null ? '' : String(value));
  return {
    name,
    // Only what the entry has, not what the exercise last used.
    chosen: rememberedMeasures(MEASURES.filter((measure) => entry[measure] !== null)),
    weight: text(entry.weight),
    reps: entry.reps === null ? null : String(entry.reps),
    time: entry.time === null ? '' : typeTime('', formatTime(entry.time)),
    calories: text(entry.calories),
    distance: text(entry.distance),
    distanceUnit: entry.distanceUnit ?? 'm',
    date: entry.date,
    notes: entry.notes ?? '',
  };
}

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
 * The measures for a name that now means another exercise: `base`, plus the user's `own` that have
 * a value typed, so nothing typed is hidden. `on` is every measure that was on.
 */
export function keepTyped(
  base: readonly Measure[],
  own: readonly Measure[],
  on: readonly Measure[],
  typed: Pick<NewPrFields, Measure>,
): Measure[] {
  const kept = [...base];
  for (const measure of own) {
    if (typed[measure]?.trim() && !kept.includes(measure)) kept.push(measure);
  }
  // Reps typed into the field Weight added would be hidden if Weight doesn't come along.
  if (on.includes('reps') && typed.reps?.trim() && !kept.includes('weight')) {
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

export const MEASURE_LABELS: Record<Measure, string> = {
  weight: 'Weight',
  reps: 'Reps',
  time: 'Time',
  calories: 'Calories',
  distance: 'Distance',
};

/** A ranking as the form words it, such as "Weight, heavier wins". */
export function rankingText({ measure, timeDirection }: Ranking): string {
  const wins = measure === 'weight' ? 'heavier' : measure === 'time' ? timeDirection : 'more';
  return `${MEASURE_LABELS[measure]}, ${wins} wins`;
}

/** What a new exercise can be ranked by: the measures that are on, in the order of the chips. */
export function rankingOptions(on: readonly Measure[]): Ranking[] {
  return MEASURES.filter((measure) => on.includes(measure)).flatMap((measure): Ranking[] =>
    measure === 'time'
      ? [
          { measure, timeDirection: 'faster' },
          { measure, timeDirection: 'longer' },
        ]
      : [{ measure, timeDirection: 'faster' }],
  );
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
 * What to save, or null while something is missing or invalid. `fixed` is the ranking of the
 * exercise with this name, or the one picked for a new name. Null follows the default. `latest` is
 * the last day the entry may have, if that isn't today.
 */
export function toSave(
  fields: NewPrFields,
  fixed: Ranking | null,
  now: Date,
  latest = localDate(now),
): Save | null {
  const on = measuresOn(fields.chosen, fixed?.measure ?? null);
  const ranking = fixed ?? defaultRanking(on);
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
    date: entryDate(fields.date, latest),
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
