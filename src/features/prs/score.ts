// How a best reads on screen (SPEC.md 4.1).

import type { Best, Entry, Measure } from './ranking';
import { formatDistance, formatTime, formatWeight } from './values';

/** The score of a best, going by the measure its exercise is ranked by. */
export function formatScore({ group, entry }: Best<Entry>, measure: Measure): string {
  // A best always has the value it is ranked by; `?? 0` and `?? 'm'` only satisfy the types.
  switch (measure) {
    case 'weight':
      // Every entry with a weight has reps (SPEC.md 4.3).
      return `${formatWeight(entry.weight ?? 0)} lb × ${entry.reps ?? 1}`;
    case 'time': {
      const time = formatTime(entry.time ?? 0);
      if (group.kind !== 'distance') return time;
      return `${formatDistance(group.distance, group.unit)} · ${time}`;
    }
    case 'reps':
      return entry.reps === 1 ? '1 rep' : `${entry.reps ?? 0} reps`;
    case 'calories':
      return `${entry.calories ?? 0} cal`;
    case 'distance':
      return formatDistance(entry.distance ?? 0, entry.distanceUnit ?? 'm');
  }
}
