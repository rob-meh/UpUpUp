// Grouping, bests, headline and new-best rules (SPEC.md 4.1, 4.4 and 4.5).

import { distanceInMeters, type DistanceUnit } from './values';

export type Measure = 'weight' | 'reps' | 'time' | 'calories' | 'distance';

export type Ranking = {
  measure: Measure;
  /** Only used when the measure is time. */
  timeDirection: 'faster' | 'longer';
};

export type Entry = {
  /** `YYYY-MM-DD`, so that text order is date order. */
  date: string;
  /** When the entry was last saved, in milliseconds. */
  savedAt: number;
  weight: number | null;
  reps: number | null;
  /** Seconds. */
  time: number | null;
  calories: number | null;
  distance: number | null;
  distanceUnit: DistanceUnit | null;
};

export type Group =
  | { kind: 'all' }
  | { kind: 'reps'; reps: number }
  | { kind: 'distance'; distance: number; unit: DistanceUnit }
  | { kind: 'noDistance' };

export type Best<E extends Entry> = { group: Group; entry: E };

function metersOf(entry: Entry): number | null {
  if (entry.distance === null || entry.distanceUnit === null) return null;
  return distanceInMeters(entry.distance, entry.distanceUnit);
}

function valueOf(entry: Entry, measure: Measure): number | null {
  return measure === 'distance' ? metersOf(entry) : entry[measure];
}

/** Above zero if `a` beats `b`, zero if they are equal. */
function compareScores(a: Entry, b: Entry, ranking: Ranking): number {
  const difference = (valueOf(a, ranking.measure) ?? 0) - (valueOf(b, ranking.measure) ?? 0);
  const lowerWins = ranking.measure === 'time' && ranking.timeDirection === 'faster';
  return lowerWins ? -difference : difference;
}

/** Above zero if `a` is the one to show: the better score, then the first to reach it. */
function compareEntries(a: Entry, b: Entry, ranking: Ranking): number {
  return compareScores(a, b, ranking) || b.date.localeCompare(a.date) || b.savedAt - a.savedAt;
}

/** Entries with the same key compete with each other. Lower keys are listed first. */
function groupKey(entry: Entry, measure: Measure): number {
  // Every entry with a weight has reps (SPEC.md 4.3); `?? 1` only satisfies the type.
  if (measure === 'weight') return entry.reps ?? 1;
  if (measure === 'time') return metersOf(entry) ?? Number.POSITIVE_INFINITY;
  return 0;
}

/** The group as shown, using the unit of the entry that holds the best. */
function groupOf(entry: Entry, measure: Measure, hasDistances: boolean): Group {
  if (measure === 'weight') return { kind: 'reps', reps: entry.reps ?? 1 };
  if (measure !== 'time' || !hasDistances) return { kind: 'all' };
  if (entry.distance === null || entry.distanceUnit === null) return { kind: 'noDistance' };
  return { kind: 'distance', distance: entry.distance, unit: entry.distanceUnit };
}

/** In the order of the chips and fields. */
export const MEASURES: readonly Measure[] = ['weight', 'reps', 'time', 'calories', 'distance'];

/** The measures every entry has: what an exercise's ranking can be changed to (SPEC.md 4.4). */
export function sharedMeasures(entries: readonly Entry[]): Measure[] {
  return MEASURES.filter((measure) => entries.every((entry) => entry[measure] !== null));
}

/** The best entry of each group, lowest group first and "No distance" last. */
export function bestsByGroup<E extends Entry>(entries: readonly E[], ranking: Ranking): Best<E>[] {
  const { measure } = ranking;
  const bests = new Map<number, E>();
  for (const entry of entries) {
    if (valueOf(entry, measure) === null) continue;
    const key = groupKey(entry, measure);
    const best = bests.get(key);
    if (!best || compareEntries(entry, best, ranking) > 0) bests.set(key, entry);
  }
  const hasDistances = entries.some((entry) => metersOf(entry) !== null);
  return [...bests]
    .sort(([a], [b]) => a - b)
    .map(([, entry]) => ({ group: groupOf(entry, measure, hasDistances), entry }));
}

/** The best whose score stands for the whole exercise, or null if there is none. */
export function headline<E extends Entry>(entries: readonly E[], ranking: Ranking): Best<E> | null {
  const bests = bestsByGroup(entries, ranking);
  bests.sort(({ entry: a }, { entry: b }) => {
    // Heaviest at any rep count, then the most reps.
    if (ranking.measure === 'weight') {
      return compareScores(b, a, ranking) || (b.reps ?? 1) - (a.reps ?? 1);
    }
    // Times over different distances don't compare, so the latest best is shown.
    if (ranking.measure === 'time') return b.date.localeCompare(a.date) || b.savedAt - a.savedAt;
    return 0; // Ungrouped: there is only one.
  });
  return bests[0] ?? null;
}

/**
 * Whether saving the new `entry` earns "HELL YEA!". `others` are the exercise's entries
 * from before the save. Edits never earn it, so don't call this for one.
 */
export function isNewBest(entry: Entry, others: readonly Entry[], ranking: Ranking): boolean {
  const { measure } = ranking;
  // Never for the first entry of a new exercise.
  if (others.length === 0 || valueOf(entry, measure) === null) return false;
  const key = groupKey(entry, measure);
  return others
    .filter((other) => valueOf(other, measure) !== null && groupKey(other, measure) === key)
    .every((other) => compareScores(entry, other, ranking) > 0);
}
