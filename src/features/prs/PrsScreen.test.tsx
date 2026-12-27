import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import { openAppDatabase } from '../../db/database';
import type { Measure } from './ranking';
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

function save(name: string, measure: Measure, entry: Partial<NewEntry>, now: number) {
  saveEntry(
    openAppDatabase(),
    {
      name,
      entry: { ...blank, ...entry },
      measures: measure === 'weight' ? ['weight', 'reps'] : [measure],
      ranking: { measure, timeDirection: 'faster' },
    },
    now,
  );
}

const newPr = () => screen.getByRole('button', { name: '+ New PR' });
const tab = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });

/** Checks the rows from the top down, each as its name and score. */
function expectRows(...expected: [string, string][]) {
  const rows = screen.getAllByTestId('exercise-row');
  expect(rows).toHaveLength(expected.length);
  expected.forEach(([name, score], index) => {
    const row = within(rows[index]!);
    expect(row.getByText(name)).toBeOnTheScreen();
    expect(row.getByText(score)).toBeOnTheScreen();
  });
}

// The tests in a file share one database.
beforeEach(() => openAppDatabase().execSync('DELETE FROM entries; DELETE FROM exercises'));

test('with no PRs, shows a message, and New PR opens the form', async () => {
  const app = await renderRouter('./src/app');

  expect(screen.getByText('No PRs yet')).toBeOnTheScreen();
  await fireEvent.press(newPr());
  expect(app.getPathname()).toBe('/new-pr');
});

test('shows one row per exercise, the most recently saved first', async () => {
  save('Back Squat', 'weight', { weight: 225, reps: 5 }, 1000);
  save('Fran', 'time', { time: 272 }, 2000);
  // Saved last, though its date is the oldest. The heaviest, so the headline isn't the newest date.
  save('Back Squat', 'weight', { weight: 315, reps: 1, date: '2025-01-01' }, 3000);

  await renderRouter('./src/app');

  expectRows(['Back Squat', '315 lb × 1'], ['Fran', '4:32']);
  expect(screen.queryByText('No PRs yet')).not.toBeOnTheScreen();
});

test('loads again when you come back to it', async () => {
  save('Fran', 'time', { time: 272 }, 1000);
  await renderRouter('./src/app');

  await fireEvent.press(tab('Counter'));
  save('Pull-ups', 'reps', { reps: 25 }, 2000);
  await fireEvent.press(tab('PRs'));

  expectRows(['Pull-ups', '25 reps'], ['Fran', '4:32']);
});

// Jest doesn't lay anything out, so this can't show that both fit: try that on a phone.
test('a long name keeps its score', async () => {
  const name = 'Single Arm Dumbbell Overhead Walking Lunge With A Pause At The Bottom';
  save(name, 'weight', { weight: 52.5, reps: 10 }, 1000);

  await renderRouter('./src/app');

  expectRows([name, '52.5 lb × 10']);
});
