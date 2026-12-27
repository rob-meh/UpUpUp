import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import { Alert, type AlertButton } from 'react-native';

import { openAppDatabase } from '../../db/database';
import { saveEntry, type NewEntry, type Save } from './store';

const field = (label: string) => screen.getByLabelText(label);
const button = (name: string) => screen.getByRole('button', { name });
const tap = (name: string) => fireEvent.press(button(name));
const type = (label: string, text: string) => fireEvent.changeText(field(label), text);
const rows = () => openAppDatabase().getAllSync<object>('SELECT * FROM entries ORDER BY id');
const exercises = () => openAppDatabase().getAllSync('SELECT * FROM exercises ORDER BY id');
const history = () => screen.getAllByTestId('history-row');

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

function store(name: string, entry: Partial<NewEntry>, savedAt: number, save?: Partial<Save>) {
  return saveEntry(
    openAppDatabase(),
    {
      name,
      entry: { ...blank, ...entry },
      measures: ['weight', 'reps', 'calories'],
      ranking: { measure: 'weight', timeDirection: 'faster' },
      ...save,
    },
    savedAt,
  );
}

// The tests in a file share one database.
beforeEach(() => {
  openAppDatabase().execSync('DELETE FROM entries; DELETE FROM exercises');
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 2, 10, 12));
});

afterEach(() => jest.restoreAllMocks());

/** Watches the iPhone's confirmation, which tests can't show or tap. */
function watchAlert() {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const choose = async (text: string) => {
    const buttons: AlertButton[] = alert.mock.lastCall?.[2] ?? [];
    const chosen = buttons.find((one) => one.text === text);
    expect(chosen).toBeDefined();
    await act(() => chosen?.onPress?.());
  };
  return { alert, choose };
}

/** Opens Bench Press, whose older entry has no calories, and taps that entry. */
async function openEdit(entry: Partial<NewEntry> = {}) {
  const ids = store('Bench Press', { weight: 185, reps: 1, notes: 'paused', ...entry }, 1000);
  store('Bench Press', { date: '2026-02-01', weight: 135, reps: 5, calories: 9 }, 2000);
  store('Deadlift', { weight: 405, reps: 1 }, 3000);
  const app = await renderRouter('./src/app');
  await fireEvent.press(screen.getByRole('button', { name: /Bench Press/ }));
  await fireEvent.press(history()[0]!);
  return { app, ...ids };
}

test('tapping a history entry opens it filled in, with the name fixed', async () => {
  const { app } = await openEdit();

  expect(app.getPathname()).toBe('/new-pr');
  expect(screen.getByRole('header', { name: 'Edit PR' })).toBeOnTheScreen();
  expect(screen.getByText('Bench Press')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Exercise')).toBeNull();
  expect(field('Weight (lb)')).toHaveDisplayValue('185');
  expect(field('Reps')).toHaveDisplayValue('1');
  expect(field('Notes (optional)')).toHaveDisplayValue('paused');
  expect(button('Date').props.accessibilityValue.text).toBe('Mar 1, 2026');
  expect(button('Weight')).toBeDisabled();
  // The exercise last used it, but this entry has none.
  expect(screen.queryByLabelText('Calories')).toBeNull();
  expect(screen.queryByText(/Ranked by/)).toBeNull();
});

test('Save updates the entry, the bests and the list order', async () => {
  const { app, exerciseId } = await openEdit();
  const remembered = exercises();

  await type('Weight (lb)', '195');
  await tap('Save');

  expect(app.getPathname()).toBe(`/exercise/${exerciseId}`);
  expect(within(history()[0]!).getByText('195 lb × 1')).toBeOnTheScreen();
  expect(within(screen.getAllByTestId('best-card')[0]!).getByText('195 lb')).toBeOnTheScreen();
  expect(rows()).toHaveLength(3);
  expect(exercises()).toEqual(remembered);

  await tap('Back to PRs');
  const names = screen.getAllByTestId('exercise-row');
  expect(within(names[0]!).getByText('Bench Press')).toBeOnTheScreen();
});

test('Save without a change keeps everything but the time saved', async () => {
  // Listed first when dated after today, as it is after a move west.
  // Every value, with reps that aren't 1 and a unit that isn't metres, as neither is filled in.
  const every: Partial<NewEntry> = {
    date: '2026-03-12',
    weight: 187.5,
    reps: 5,
    time: 3900,
    calories: 12,
    distance: 1.25,
    distanceUnit: 'km',
    notes: 'belt',
  };
  const { entryId } = store('Row', every, 1000);
  store('Row', { weight: 100, reps: 1 }, 2000);
  const before = rows();
  await renderRouter('./src/app');
  await fireEvent.press(screen.getByRole('button', { name: /Row/ }));
  await fireEvent.press(history()[0]!);

  expect(button('Date').props.accessibilityValue.text).toBe('Mar 12, 2026');
  await tap('Date');
  expect(screen.getByTestId('date-picker').props.maximumDate).toBe(
    new Date(2026, 2, 12, 23, 59, 59, 999).getTime(),
  );
  await tap('Save');

  const after = rows();
  expect(after[0]).toEqual({ ...before[0], id: entryId, saved_at: Date.now() });
  expect(after[1]).toEqual(before[1]);
});

test('Cancel changes nothing', async () => {
  const { app, exerciseId } = await openEdit();
  const before = rows();
  const remembered = exercises();

  await type('Weight (lb)', '999');
  await type('Notes (optional)', 'no');
  await tap('Cancel');

  expect(app.getPathname()).toBe(`/exercise/${exerciseId}`);
  expect(rows()).toEqual(before);
  expect(exercises()).toEqual(remembered);
});

test('Save waits for the ranked value', async () => {
  await openEdit();

  await type('Weight (lb)', '');

  expect(button('Save')).toBeDisabled();
});

test('turning a chip off removes its value on Save', async () => {
  await openEdit({ calories: 20 });

  await tap('Calories');
  await tap('Save');

  expect(rows()[0]).toMatchObject({ weight: 185, calories: null });
});

test.each([
  ['an unknown entry', (exercise: number) => `exercise=${exercise}&entry=99`],
  ['an unknown exercise', (_: number, entry: number) => `exercise=99&entry=${entry}`],
  [
    "another exercise's entry",
    (_: number, entry: number, other: number) => `exercise=${other}&entry=${entry}`,
  ],
  ['no exercise', (_: number, entry: number) => `entry=${entry}`],
])('%s goes to the list instead of a New PR', async (_, query) => {
  const { exerciseId, entryId } = store('Bench Press', { weight: 185, reps: 1 }, 1000);
  const other = store('Deadlift', { weight: 405, reps: 1 }, 2000);

  const app = await renderRouter('./src/app', {
    initialUrl: `/new-pr?${query(exerciseId, entryId, other.exerciseId)}`,
  });
  await act(() => jest.runOnlyPendingTimers());

  expect(app.getPathname()).toBe('/');
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
});

test('New PR followed at once by a history row leaves the New PR form open', async () => {
  const { exerciseId, entryId } = store('Bench Press', { weight: 185, reps: 1 }, 1000);
  const app = await renderRouter('./src/app', { initialUrl: `/exercise/${exerciseId}` });
  const params = { exercise: String(exerciseId) };

  // What the two taps do, the second before the form has covered the screen.
  await act(() => router.navigate({ pathname: '/new-pr', params }));
  await act(() =>
    router.navigate({ pathname: '/new-pr', params: { ...params, entry: String(entryId) } }),
  );

  expect(app.getPathname()).toBe('/new-pr');
  expect(screen.getByRole('header', { name: 'New PR' })).toBeOnTheScreen();
});

test('New PR has no Delete button', async () => {
  await renderRouter('./src/app', { initialUrl: '/new-pr' });

  expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
});

test('Delete asks first, and Cancel changes nothing', async () => {
  const { app } = await openEdit();
  const { alert, choose } = watchAlert();
  const before = rows();
  const remembered = exercises();

  await tap('Delete');

  expect(alert).toHaveBeenCalledWith(
    'Delete this entry?',
    "This can't be undone.",
    expect.any(Array),
  );
  expect(rows()).toEqual(before);
  await choose('Cancel');

  expect(app.getPathname()).toBe('/new-pr');
  expect(rows()).toEqual(before);
  expect(exercises()).toEqual(remembered);
});

test('confirming Delete removes that entry and updates the bests', async () => {
  const { app, exerciseId, entryId } = await openEdit();
  const { choose } = watchAlert();
  const before = rows() as { id: number }[];
  const remembered = exercises();

  await tap('Delete');
  await choose('Delete');
  // A second press must not delete again, or fail.
  await choose('Delete');

  expect(app.getPathname()).toBe(`/exercise/${exerciseId}`);
  expect(rows()).toEqual(before.filter((row) => row.id !== entryId));
  expect(exercises()).toEqual(remembered);
  expect(history()).toHaveLength(1);
  expect(screen.queryByText('185 lb')).toBeNull();
  expect(within(screen.getByTestId('best-card')).getByText('135 lb')).toBeOnTheScreen();
});

test('deleting the last entry says so, removes the exercise and returns to the list', async () => {
  const { exerciseId } = store('Bench Press', { weight: 185, reps: 1 }, 1000);
  store('Deadlift', { weight: 405, reps: 1 }, 2000);
  const app = await renderRouter('./src/app');
  await fireEvent.press(screen.getByRole('button', { name: /Bench Press/ }));
  await fireEvent.press(history()[0]!);
  const { alert, choose } = watchAlert();

  const back = jest.spyOn(router, 'back');
  await tap('Delete');

  expect(alert).toHaveBeenCalledWith(
    'Delete the last entry?',
    "This is the only entry for Bench Press, so the exercise will be removed too. This can't be undone.",
    expect.any(Array),
  );
  await choose('Delete');
  await choose('Delete');
  await act(() => jest.runOnlyPendingTimers());

  // Going back would show the emptied exercise's screen on the way to the list.
  expect(back).not.toHaveBeenCalled();
  expect(app.getPathname()).toBe('/');
  expect(screen.getAllByTestId('exercise-row')).toHaveLength(1);
  expect(screen.getByText('Deadlift')).toBeOnTheScreen();
  expect(screen.queryByText('Bench Press')).toBeNull();
  expect(exercises()).not.toContainEqual(expect.objectContaining({ id: exerciseId }));
  expect(rows()).toHaveLength(1);
});
