import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { router } from 'expo-router';

import { openAppDatabase } from '../../db/database';
import type { Measure, Ranking } from './ranking';
import { loadExercise, loadExercises, saveEntry, type NewEntry } from './store';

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

const button = (name: string) => screen.getByRole('button', { name });
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const chip = button;

test('New PR opens the form filled in with the exercise and its last used measures', async () => {
  const { exerciseId } = save('Row', 'time', { time: 100, distance: 500, distanceUnit: 'm' });
  saveEntry(openAppDatabase(), {
    name: 'Row',
    entry: { ...blank, time: 95, distance: 500, distanceUnit: 'm' },
    measures: ['time', 'distance'],
    ranking: { measure: 'time', timeDirection: 'faster' },
  });
  const app = await open(exerciseId);

  await fireEvent.press(button('+ New PR'));

  expect(app.getPathname()).toBe('/new-pr');
  expect(screen.getByLabelText('Exercise')).toHaveDisplayValue('Row');
  expect(chip('Time')).toBeSelected();
  expect(chip('Time')).toBeDisabled();
  expect(chip('Distance')).toBeSelected();
  expect(chip('Weight')).not.toBeSelected();
  expect(chip('Reps')).not.toBeSelected();
  expect(screen.queryByLabelText('Weight (lb)')).toBeNull();
});

test('saving adds to the exercise, and returns to its screen, up to date', async () => {
  const { exerciseId } = save('Back Squat', 'weight', { weight: 315, reps: 1 });
  // Saved later, so it is first in the list of exercises: the form must not just take that one.
  const other = save('Deadlift', 'weight', { weight: 405, reps: 1 });
  const app = await open(exerciseId);
  await fireEvent.press(button('+ New PR'));
  expect(screen.getByLabelText('Exercise')).toHaveDisplayValue('Back Squat');
  expect(screen.getByLabelText('Reps')).toHaveDisplayValue('1');
  expect(button('Save')).toBeDisabled();

  await type('Weight (lb)', '320');
  await fireEvent.press(button('Save'));
  // A new best: "HELL YEA!" first.
  await act(() => jest.advanceTimersByTime(2000));

  expect(app.getPathname()).toBe(`/exercise/${exerciseId}`);
  expectCards([['1 rep', '320 lb']]);
  expect(screen.getAllByTestId('history-row')).toHaveLength(2);
  const stored = loadExercises(openAppDatabase());
  expect(stored.map((exercise) => [exercise.id, exercise.entries.length])).toEqual([
    [exerciseId, 2],
    [other.exerciseId, 1],
  ]);
});

test('Cancel returns to the exercise screen, and a double tap opened only one form', async () => {
  const { exerciseId } = save('Back Squat', 'weight', { weight: 315, reps: 1 });
  const app = await open(exerciseId);
  const newPr = button('+ New PR');
  await fireEvent.press(newPr);
  await fireEvent.press(newPr);

  await fireEvent.press(button('Cancel'));

  expect(app.getPathname()).toBe(`/exercise/${exerciseId}`);
  expect(screen.getAllByTestId('history-row')).toHaveLength(1);
});

test('turning Weight off on the filled-in form turns off its remembered Reps', async () => {
  const { exerciseId } = saveEntry(openAppDatabase(), {
    name: 'Sled',
    entry: { ...blank, time: 60, weight: 90, reps: 1 },
    measures: ['time', 'weight', 'reps'],
    ranking: { measure: 'time', timeDirection: 'faster' },
  });
  await open(exerciseId);
  await fireEvent.press(button('+ New PR'));
  expect(chip('Reps')).toBeSelected();

  await fireEvent.press(chip('Weight'));

  expect(chip('Reps')).not.toBeSelected();
});

test('an unknown exercise gives a blank form', async () => {
  save('Back Squat', 'weight', { weight: 315, reps: 1 });
  await renderRouter('./src/app');
  await act(() => router.navigate({ pathname: '/new-pr', params: { exercise: '99' } }));

  expect(screen.getByLabelText('Exercise')).toHaveDisplayValue('');
  expect(screen.getByLabelText('Weight (lb)')).toHaveDisplayValue('');
  expect(screen.getByLabelText('Reps')).toHaveDisplayValue('1');
});

/** Every entry row as stored, `saved_at` included. */
const entryRows = () => openAppDatabase().getAllSync('SELECT * FROM entries ORDER BY id');

const rankedBy = (current: string) => button(`Ranked by: ${current}`);

/** Opens the "Ranked by" line and returns the choices listed. */
async function openRankings(current: string) {
  await fireEvent.press(rankedBy(current));
  return within(screen.getByTestId('rankings')).getAllByRole('button');
}

function expectChoices(choices: ReturnType<typeof screen.getAllByRole>, ...names: string[]) {
  expect(choices).toHaveLength(names.length);
  names.forEach((name, index) => expect(choices[index]).toHaveTextContent(name));
}

test('picking another ranking updates the bests, history and headline, not the entries', async () => {
  save('Back Squat', 'weight', { weight: 315, reps: 1 });
  const { exerciseId } = save('Back Squat', 'weight', { weight: 285, reps: 5 });
  const before = entryRows();
  const app = await renderRouter('./src/app');
  await fireEvent.press(screen.getByRole('button', { name: /Back Squat/ }));

  expectChoices(
    await openRankings('Weight, heavier wins'),
    'Weight, heavier wins',
    'Reps, more wins',
  );
  await fireEvent.press(button('Reps, more wins'));

  expect(screen.queryByTestId('rankings')).toBeNull();
  expect(rankedBy('Reps, more wins')).toBeOnTheScreen();
  expectCards([['Best', '5 reps']]);
  expectHistory(['Mar 1, 2026', '5 reps', 'No notes'], ['Mar 1, 2026', '1 rep', 'No notes']);
  expect(entryRows()).toEqual(before);

  await fireEvent.press(button('Back to PRs'));

  expect(app.getPathname()).toBe('/');
  expect(
    within(screen.getByRole('button', { name: /Back Squat/ })).getByText('5 reps'),
  ).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: /Back Squat/ }));

  expect(rankedBy('Reps, more wins')).toBeOnTheScreen();
  expect(loadExercise(openAppDatabase(), exerciseId)!.ranking.measure).toBe('reps');
});

test('time can change between faster and longer, and to another measure', async () => {
  save('Run', 'time', { time: 240, distance: 1, distanceUnit: 'km' });
  const { exerciseId } = save('Run', 'time', { time: 300, distance: 1, distanceUnit: 'km' });
  const before = entryRows();
  await open(exerciseId);

  expectChoices(
    await openRankings('Time, faster wins'),
    'Time, faster wins',
    'Time, longer wins',
    'Distance, more wins',
  );
  await fireEvent.press(button('Time, longer wins'));

  expectCards([['1 km', '5:00']]);

  await openRankings('Time, longer wins');
  await fireEvent.press(button('Distance, more wins'));

  expectCards([['Best', '1 km']]);
  expect(entryRows()).toEqual(before);
});

test('a measure that one entry lacks is not offered', async () => {
  save('Run', 'time', { time: 240, distance: 1, distanceUnit: 'km' });
  const { exerciseId } = save('Run', 'time', { time: 300 });
  await open(exerciseId);

  expectChoices(await openRankings('Time, faster wins'), 'Time, faster wins', 'Time, longer wins');
});

test('New PR then locks on the new ranking measure', async () => {
  const { exerciseId } = save('Back Squat', 'weight', { weight: 315, reps: 1 });
  await open(exerciseId);
  await openRankings('Weight, heavier wins');
  await fireEvent.press(button('Reps, more wins'));

  await fireEvent.press(button('+ New PR'));

  expect(chip('Reps')).toBeSelected();
  expect(chip('Reps')).toBeDisabled();
  expect(chip('Weight')).toBeEnabled();
});
