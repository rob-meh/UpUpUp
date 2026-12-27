import { headline, type Entry, type Ranking } from './ranking';
import { formatEntry, formatGroup, formatScore, formatValue } from './score';

const blank: Entry = {
  date: '2026-03-01',
  savedAt: 1,
  weight: null,
  reps: null,
  time: null,
  calories: null,
  distance: null,
  distanceUnit: null,
};

const ranked = (
  measure: Ranking['measure'],
  timeDirection: Ranking['timeDirection'] = 'faster',
): Ranking => ({ measure, timeDirection });

/** The headline score of an exercise with these entries. */
function score(ranking: Ranking, ...entries: Partial<Entry>[]): string | null {
  const best = headline(
    entries.map((entry) => ({ ...blank, ...entry })),
    ranking,
  );
  return best && formatScore(best, ranking.measure);
}

test.each<[string, string, Ranking, Partial<Entry>[]]>([
  [
    'the heaviest weight, with its reps',
    '315 lb × 1',
    ranked('weight'),
    [
      { weight: 225, reps: 5 },
      { weight: 315, reps: 1 },
    ],
  ],
  ['a decimal weight', '187.5 lb × 3', ranked('weight'), [{ weight: 187.5, reps: 3 }]],
  [
    'the most reps at the heaviest weight',
    '315 lb × 3',
    ranked('weight'),
    [
      { weight: 315, reps: 3 },
      { weight: 315, reps: 1 },
    ],
  ],
  ['the fastest time', '4:32', ranked('time'), [{ time: 300 }, { time: 272 }]],
  ['the longest time', '1:05:00', ranked('time', 'longer'), [{ time: 3900 }, { time: 60 }]],
  [
    'the latest best over a distance',
    '500 m · 1:34',
    ranked('time'),
    [
      { time: 420, distance: 2000, distanceUnit: 'm', date: '2026-01-01' },
      { time: 94, distance: 500, distanceUnit: 'm', date: '2026-02-01' },
    ],
  ],
  [
    'the unit of the best in a group that mixes them',
    '1 km · 3:30',
    ranked('time'),
    [
      { time: 240, distance: 1000, distanceUnit: 'm' },
      { time: 210, distance: 1, distanceUnit: 'km' },
    ],
  ],
  [
    'only the time when the latest best has no distance',
    '1:00',
    ranked('time'),
    [
      { time: 94, distance: 500, distanceUnit: 'm', date: '2026-01-01' },
      { time: 60, date: '2026-02-01' },
    ],
  ],
  ['the most reps', '25 reps', ranked('reps'), [{ reps: 20 }, { reps: 25 }]],
  ['a single rep', '1 rep', ranked('reps'), [{ reps: 1 }]],
  ['the most calories', '150 cal', ranked('calories'), [{ calories: 150 }, { calories: 90 }]],
  [
    'the longest distance in km',
    '5.25 km',
    ranked('distance'),
    [
      { distance: 5000, distanceUnit: 'm' },
      { distance: 5.25, distanceUnit: 'km' },
    ],
  ],
  [
    'the longest distance in miles',
    '3.1 mi',
    ranked('distance'),
    [
      { distance: 4, distanceUnit: 'km' },
      { distance: 3.1, distanceUnit: 'mi' },
    ],
  ],
])('shows %s as %s', (_, expected, ranking, entries) => {
  expect(score(ranking, ...entries)).toBe(expected);
});

test('labels each kind of group', () => {
  expect(formatGroup({ kind: 'reps', reps: 1 })).toBe('1 rep');
  expect(formatGroup({ kind: 'reps', reps: 3 })).toBe('3 reps');
  expect(formatGroup({ kind: 'distance', distance: 1.5, unit: 'km' })).toBe('1.5 km');
  expect(formatGroup({ kind: 'noDistance' })).toBe('No distance');
  expect(formatGroup({ kind: 'all' })).toBe('Best');
});

test('a value leaves out the reps and the distance', () => {
  expect(formatValue({ ...blank, weight: 315, reps: 1 }, 'weight')).toBe('315 lb');
  expect(formatValue({ ...blank, time: 94, distance: 500, distanceUnit: 'm' }, 'time')).toBe(
    '1:34',
  );
});

test('an entry keeps its own distance unit, and may have no distance', () => {
  const run = { ...blank, time: 240, distance: 1000, distanceUnit: 'm' as const };
  expect(formatEntry(run, 'time')).toBe('1000 m · 4:00');
  expect(formatEntry({ ...blank, time: 240 }, 'time')).toBe('4:00');
  expect(formatEntry({ ...blank, weight: 315, reps: 1 }, 'weight')).toBe('315 lb × 1');
});
