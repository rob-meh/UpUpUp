import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { router } from 'expo-router';

import { openAppDatabase } from '../../db/database';
import type { Measure, Ranking } from './ranking';
import { saveEntry, type NewEntry } from './store';

const blank: NewEntry = {
  date: '2026-03-01',
  weight: null,
  reps: null,
  time: null,
  calories: null,
  distance: null,
  distanceUnit: null,
  notes: null,
};

let now = 0;

function save(
  name: string,
  measure: Measure,
  entry: Partial<NewEntry>,
  timeDirection: Ranking['timeDirection'] = 'faster',
) {
  now += 1000;
  return saveEntry(
    openAppDatabase(),
    {
      name,
      entry: { ...blank, ...entry },
      measures: measure === 'weight' ? ['weight', 'reps'] : [measure],
      ranking: { measure, timeDirection },
    },
    now,
  );
}

const open = (exerciseId: number) =>
  renderRouter('./src/app', { initialUrl: `/exercise/${exerciseId}` });

/** Each card as its label and value, row by row. */
function expectCards(...rows: [string, string][][]) {
  const found = screen.getAllByTestId('best-row');
  expect(found).toHaveLength(rows.length);
  rows.forEach((cards, index) => {
    const row = within(found[index]!);
    // Three cells even when they aren't all used, so every card is one third wide.
    expect(row.getAllByTestId('best-cell')).toHaveLength(3);
    const shown = row.getAllByTestId('best-card');
    expect(shown).toHaveLength(cards.length);
    cards.forEach(([label, value], column) => {
      const card = within(shown[column]!);
      expect(card.getByText(label)).toBeOnTheScreen();
      expect(card.getByText(value)).toBeOnTheScreen();
    });
  });
}

/** The history from the top down, each as its date, score and notes. */
function expectHistory(...expected: [string, string, string][]) {
  const rows = screen.getAllByTestId('history-row');
  expect(rows).toHaveLength(expected.length);
  expected.forEach((texts, index) => {
    const row = within(rows[index]!);
    for (const text of texts) expect(row.getByText(text)).toBeOnTheScreen();
  });
}

// The tests in a file share one database.
beforeEach(() => openAppDatabase().execSync('DELETE FROM entries; DELETE FROM exercises'));

test('tapping an exercise opens it, and the back link returns to the list', async () => {
  save('Deadlift', 'weight', { weight: 405, reps: 1 });
  const { exerciseId } = save('Bench Press', 'weight', { weight: 185, reps: 5 });
  const app = await renderRouter('./src/app');

  await fireEvent.press(screen.getByRole('button', { name: /Bench Press/ }));

  expect(app.getPathname()).toBe(`/exercise/${exerciseId}`);
  expect(screen.getByRole('header', { name: 'Bench Press' })).toBeOnTheScreen();
  expectCards([['5 reps', '185 lb']]);

  await fireEvent.press(screen.getByRole('button', { name: 'Back to PRs' }));

  expect(app.getPathname()).toBe('/');
});

test('a double tap opens the screen only once', async () => {
  save('Bench Press', 'weight', { weight: 185, reps: 5 });
  const app = await renderRouter('./src/app');
  const row = screen.getByRole('button', { name: /Bench Press/ });

  await fireEvent.press(row);
  await fireEvent.press(row);
  await act(() => router.back());

  expect(app.getPathname()).toBe('/');
});

test('the back link goes to the list when there is no screen behind', async () => {
  const { exerciseId } = save('Bench Press', 'weight', { weight: 185, reps: 5 });
  const app = await open(exerciseId);

  await fireEvent.press(screen.getByRole('button', { name: 'Back to PRs' }));

  expect(app.getPathname()).toBe('/');
});

test.each(['99', 'abc'])('the unknown exercise %s goes to the list', async (id) => {
  const app = await renderRouter('./src/app', { initialUrl: `/exercise/${id}` });

  expect(app.getPathname()).toBe('/');
  expect(screen.getByRole('header', { name: 'PRs' })).toBeOnTheScreen();
});

test.each<[number, [string, string][][]]>([
  [1, [[['1 rep', '301 lb']]]],
  [
    2,
    [
      [
        ['1 rep', '301 lb'],
        ['2 reps', '302 lb'],
      ],
    ],
  ],
  [
    4,
    [
      [
        ['1 rep', '301 lb'],
        ['2 reps', '302 lb'],
        ['3 reps', '303 lb'],
      ],
      [['4 reps', '304 lb']],
    ],
  ],
])('with %i rep counts, shows them three to a row, lowest first', async (count, rows) => {
  let exerciseId = 0;
  // Saved highest first, so the order isn't the order of saving.
  for (let reps = count; reps > 0; reps--) {
    ({ exerciseId } = save('Back Squat', 'weight', { weight: 300 + reps, reps }));
  }

  await open(exerciseId);

  expectCards(...rows);
});

test('lists the history newest first, with date, score and notes', async () => {
  save('Back Squat', 'weight', { date: '2026-10-09', weight: 305, reps: 1, notes: 'Over 300' });
  save('Back Squat', 'weight', { date: '2026-12-18', weight: 315, reps: 1, notes: 'Belt on' });
  const { exerciseId } = save('Back Squat', 'weight', {
    date: '2026-11-06',
    weight: 285,
    reps: 3,
  });

  await open(exerciseId);

  expectHistory(
    ['Dec 18, 2026', '315 lb × 1', 'Belt on'],
    ['Nov 6, 2026', '285 lb × 3', 'No notes'],
    ['Oct 9, 2026', '305 lb × 1', 'Over 300'],
  );
  expectCards([
    ['1 rep', '315 lb'],
    ['3 reps', '285 lb'],
  ]);
});

test('time over distances: one card each, "No distance" last, mixed units as one', async () => {
  const unit = 'm' as const;
  save('Run', 'time', { date: '2026-01-04', time: 600 });
  save('Run', 'time', { date: '2026-01-03', time: 250, distance: 1000, distanceUnit: unit });
  save('Run', 'time', { date: '2026-01-02', time: 240, distance: 1, distanceUnit: 'km' });
  const { exerciseId } = save('Run', 'time', {
    date: '2026-01-01',
    time: 94,
    distance: 500,
    distanceUnit: unit,
  });

  await open(exerciseId);

  // The 1000 m and 1 km entries are one group, labelled with the best one's unit.
  expectCards([
    ['500 m', '1:34'],
    ['1 km', '4:00'],
    ['No distance', '10:00'],
  ]);
  expectHistory(
    ['Jan 4, 2026', '10:00', 'No notes'],
    ['Jan 3, 2026', '1000 m · 4:10', 'No notes'],
    ['Jan 2, 2026', '1 km · 4:00', 'No notes'],
    ['Jan 1, 2026', '500 m · 1:34', 'No notes'],
  );
});

test.each<[string, Measure, Ranking['timeDirection'], Partial<NewEntry>[], string]>([
  ['faster time', 'time', 'faster', [{ time: 272 }, { time: 300 }], '4:32'],
  ['longer time', 'time', 'longer', [{ time: 272 }, { time: 300 }], '5:00'],
  ['reps', 'reps', 'faster', [{ reps: 25 }, { reps: 20 }], '25 reps'],
  ['calories', 'calories', 'faster', [{ calories: 300 }, { calories: 250 }], '300 cal'],
  [
    'distance',
    'distance',
    'faster',
    [
      { distance: 5, distanceUnit: 'km' },
      { distance: 400, distanceUnit: 'm' },
    ],
    '5 km',
  ],
])('ranked by %s, shows one best', async (_, measure, timeDirection, entries, value) => {
  let exerciseId = 0;
  for (const entry of entries) {
    ({ exerciseId } = save('Fran', measure, entry, timeDirection));
  }

  await open(exerciseId);

  expectCards([['Best', value]]);
  expect(screen.getAllByTestId('history-row')).toHaveLength(2);
});

test('loads again when you come back to it', async () => {
  const { exerciseId } = save('Pull-ups', 'reps', { reps: 20 });
  await open(exerciseId);

  await act(() => router.navigate('/new-pr'));
  save('Pull-ups', 'reps', { reps: 25 });
  await act(() => router.back());

  expectCards([['Best', '25 reps']]);
  expect(screen.getAllByTestId('history-row')).toHaveLength(2);
});
