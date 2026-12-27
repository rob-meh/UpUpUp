// How bests and entries read on screen (SPEC.md 4.1 and 4.2).

import type { Best, Entry, Group, Measure } from './ranking';
import { formatDistance, formatTime, formatWeight } from './values';

const formatReps = (reps: number) => (reps === 1 ? '1 rep' : `${reps} reps`);

/** The value an entry is ranked by, on its own. */
export function formatValue(entry: Entry, measure: Measure): string {
  // A ranked entry always has this value; `?? 0` and `?? 'm'` only satisfy the types.
  switch (measure) {
    case 'weight':
      return `${formatWeight(entry.weight ?? 0)} lb`;
    case 'time':
      return formatTime(entry.time ?? 0);
    case 'reps':
      return formatReps(entry.reps ?? 0);
    case 'calories':
      return `${entry.calories ?? 0} cal`;
    case 'distance':
      return formatDistance(entry.distance ?? 0, entry.distanceUnit ?? 'm');
  }
}

/** The label of a group's best. */
export function formatGroup(group: Group): string {
  switch (group.kind) {
    case 'reps':
      return formatReps(group.reps);
    case 'distance':
      return formatDistance(group.distance, group.unit);
    case 'noDistance':
      return 'No distance';
    case 'all':
      return 'Best';
  }
}

/** The score of a best, going by the measure its exercise is ranked by. */
export function formatScore({ group, entry }: Best<Entry>, measure: Measure): string {
  const value = formatValue(entry, measure);
  // Every entry with a weight has reps (SPEC.md 4.3); `?? 1` only satisfies the type.
  if (measure === 'weight') return `${value} × ${entry.reps ?? 1}`;
  if (measure === 'time' && group.kind === 'distance') return `${formatGroup(group)} · ${value}`;
  return value;
}

/** The score of one entry, with a distance in the unit it was typed in. */
export function formatEntry(entry: Entry, measure: Measure): string {
  const { distance, distanceUnit: unit } = entry;
  const group: Group =
    distance === null || unit === null ? { kind: 'all' } : { kind: 'distance', distance, unit };
  return formatScore({ group, entry }, measure);
}
