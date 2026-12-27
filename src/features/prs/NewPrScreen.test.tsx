import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { TextInput } from 'react-native';

import { openAppDatabase } from '../../db/database';
import { loadExercises } from './store';

const field = (label: string) => screen.getByLabelText(label);
const button = (name: string) => screen.getByRole('button', { name });
const type = (label: string, text: string) => fireEvent.changeText(field(label), text);
const stored = () => loadExercises(openAppDatabase());

// React Native's test double for TextInput has no `setSelection`.
const setSelection = jest.fn();
Object.assign(TextInput.prototype, { setSelection });

// The tests in a file share one database.
beforeEach(() => openAppDatabase().execSync('DELETE FROM entries; DELETE FROM exercises'));

async function openForm() {
  const app = await renderRouter('./src/app');
  await fireEvent.press(button('+ New PR'));
  return app;
}

async function fill(name: string, weight: string) {
  await type('Exercise', name);
  await type('Weight (lb)', weight);
}

test('starts empty, with 1 rep', async () => {
  await openForm();

  expect(screen.getByRole('header', { name: 'New PR' })).toBeOnTheScreen();
  expect(field('Exercise')).toHaveDisplayValue('');
  expect(field('Weight (lb)')).toHaveDisplayValue('');
  expect(field('Reps')).toHaveDisplayValue('1');
});

test('Save waits for a name, a weight and reps', async () => {
  await openForm();
  expect(button('Save')).toBeDisabled();

  await type('Exercise', 'Back Squat');
  expect(button('Save')).toBeDisabled();
  await type('Weight (lb)', '315');
  expect(button('Save')).toBeEnabled();

  await type('Reps', '');
  expect(button('Save')).toBeDisabled();
  await fireEvent(field('Reps'), 'blur');
  expect(field('Reps')).toHaveDisplayValue('1');
  expect(button('Save')).toBeEnabled();
});

test('focusing Reps selects the number, so typing replaces it', async () => {
  await openForm();

  await fireEvent(field('Reps'), 'focus');
  await act(() => jest.advanceTimersByTime(50));

  expect(setSelection).toHaveBeenCalledWith(0, 1);
});

test('Save stores the entry and the list shows it', async () => {
  const app = await openForm();
  await fill('Back Squat', '315');

  await fireEvent.press(button('Save'));

  expect(app.getPathname()).toBe('/');
  const row = within(screen.getByTestId('exercise-row'));
  expect(row.getByText('Back Squat')).toBeOnTheScreen();
  expect(row.getByText('315 lb × 1')).toBeOnTheScreen();
});

test('the date is the day Save is tapped', async () => {
  await openForm();
  jest.setSystemTime(new Date(2026, 2, 1, 23, 59));
  await fill('Back Squat', '315');
  // Past midnight, with the form already filled in.
  jest.setSystemTime(new Date(2026, 2, 2, 0, 1));

  await fireEvent.press(button('Save'));

  expect(stored()[0]!.entries[0]!.date).toBe('2026-03-02');
});

test('Cancel saves nothing', async () => {
  const app = await openForm();
  await fill('Back Squat', '315');

  await fireEvent.press(button('Cancel'));

  expect(app.getPathname()).toBe('/');
  expect(stored()).toEqual([]);
});

test('the same name, however typed, adds to the same exercise', async () => {
  await openForm();
  await fill('Back Squat', '315');
  await fireEvent.press(button('Save'));

  await fireEvent.press(button('+ New PR'));
  await fill('back  squat ', '225');
  await fireEvent.press(button('Save'));

  expect(screen.getAllByTestId('exercise-row')).toHaveLength(1);
  expect(stored()[0]!.entries).toHaveLength(2);
});
