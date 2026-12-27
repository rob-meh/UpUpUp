import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { router } from 'expo-router';
import { Keyboard, ScrollView, TextInput } from 'react-native';

import { openAppDatabase } from '../../db/database';
import { loadExercises, saveEntry } from './store';

const field = (label: string) => screen.getByLabelText(label);
const button = (name: string) => screen.getByRole('button', { name });
const type = (label: string, text: string) => fireEvent.changeText(field(label), text);
const stored = () => loadExercises(openAppDatabase());

/** Taps one after another, before the screen can react to the first, as very quick taps do. */
async function tapAtOnce(...names: string[]) {
  const targets = names.map(button);
  // Not `fireEvent.press`: it updates the screen after each tap. `onClick` is what a tap calls on
  // `Pressable`, without the event's details.
  await act(() => {
    for (const target of targets) target.props.onClick({});
  });
}

// React Native's test double for TextInput has no `setSelection`.
const setSelection = jest.fn();
Object.assign(TextInput.prototype, { setSelection });

// The tests in a file share one database.
beforeEach(() => {
  openAppDatabase().execSync('DELETE FROM entries; DELETE FROM exercises');
  // `renderRouter` also does this, too late for a test that sets the time first.
  jest.useFakeTimers();
});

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

test('Save stores the entry, opens its exercise, and the list shows it', async () => {
  const app = await openForm();
  await fill('Back Squat', '315');

  await fireEvent.press(button('Save'));

  expect(app.getPathname()).toBe(`/exercise/${stored()[0]!.id}`);
  await tap('Back to PRs');
  const row = within(screen.getByTestId('exercise-row'));
  expect(row.getByText('Back Squat')).toBeOnTheScreen();
  expect(row.getByText('315 lb × 1')).toBeOnTheScreen();
});

test('a form left open past midnight moves to the new day, and saves it', async () => {
  jest.setSystemTime(new Date(2026, 2, 1, 23, 59));
  await openForm();
  await fill('Back Squat', '315');
  await tap('Date');

  jest.setSystemTime(new Date(2026, 2, 2, 0, 1));
  await act(() => jest.advanceTimersByTime(1000));

  expect(dateText()).toBe('Today, Mar 2, 2026');
  expect(screen.getByTestId('date-picker').props.maximumDate).toBe(
    new Date(2026, 2, 2, 23, 59, 59, 999).getTime(),
  );
  await tap('Save');
  expect(stored()[0]!.entries[0]!.date).toBe('2026-03-02');
});

test('Save just after midnight, before the form catches up, saves the day shown', async () => {
  jest.setSystemTime(new Date(2026, 2, 1, 23, 59));
  await openForm();
  await fill('Back Squat', '315');

  jest.setSystemTime(new Date(2026, 2, 2, 0, 0));
  expect(dateText()).toBe('Today, Mar 1, 2026');
  await tap('Save');

  expect(stored()[0]!.entries[0]!.date).toBe('2026-03-01');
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
  await tap('Back to PRs');

  await fireEvent.press(button('+ New PR'));
  await fill('back  squat ', '225');
  await fireEvent.press(button('Save'));
  await tap('Back to PRs');

  expect(screen.getAllByTestId('exercise-row')).toHaveLength(1);
  expect(stored()[0]!.entries).toHaveLength(2);
});

test('a double tap on Save stores one entry', async () => {
  await openForm();
  await fill('Back Squat', '315');

  await tapAtOnce('Save', 'Save');

  expect(stored()[0]!.entries).toHaveLength(1);
});

test('Save right after Cancel stores nothing', async () => {
  await openForm();
  await fill('Back Squat', '315');

  await tapAtOnce('Cancel', 'Save');

  expect(stored()).toEqual([]);
});

test('a double tap on Cancel goes back once', async () => {
  await openForm();
  const back = jest.spyOn(router, 'back');

  await tapAtOnce('Cancel', 'Cancel');

  expect(back).toHaveBeenCalledTimes(1);
  back.mockRestore();
});

test('a double tap on New PR opens one form', async () => {
  const app = await renderRouter('./src/app');

  await tapAtOnce('+ New PR', '+ New PR');
  await fireEvent.press(button('Cancel'));

  expect(app.getPathname()).toBe('/');
});

const chip = (name: string) => button(name);
const tap = (name: string) => fireEvent.press(button(name));

/** Stores an exercise ranked by time, with a 1:30 over no distance. */
function storeRow() {
  saveEntry(openAppDatabase(), {
    name: 'Row',
    entry: {
      date: '2026-03-01',
      weight: null,
      reps: null,
      time: 90,
      calories: null,
      distance: null,
      distanceUnit: null,
      notes: null,
    },
    measures: ['time'],
    ranking: { measure: 'time', timeDirection: 'faster' },
  });
}

test('opens with Weight and Reps on, and Reps locked', async () => {
  await openForm();

  expect(chip('Weight')).toBeSelected();
  expect(chip('Reps')).toBeSelected();
  expect(chip('Reps')).toBeDisabled();
  for (const name of ['Time', 'Calories', 'Distance']) {
    expect(chip(name)).not.toBeSelected();
    expect(screen.queryByLabelText(name)).toBeNull();
  }
});

test('only the chosen measures show fields', async () => {
  await openForm();

  await tap('Weight');
  expect(screen.queryByLabelText('Weight (lb)')).toBeNull();
  expect(screen.queryByLabelText('Reps')).toBeNull();

  await tap('Time');
  await tap('Calories');
  await tap('Distance');
  for (const name of ['Time', 'Calories', 'Distance']) expect(field(name)).toBeOnTheScreen();
});

test('Reps is blank with Weight off until typed, and 1 whenever Weight comes on', async () => {
  await openForm();
  await tap('Weight');
  await tap('Reps');
  expect(field('Reps')).toHaveDisplayValue('');

  await type('Reps', '5');
  await type('Reps', '');
  expect(field('Reps')).toHaveDisplayValue('');
  // No blur first: a chip tap leaves the keyboard open.
  await tap('Weight');
  expect(field('Reps')).toHaveDisplayValue('1');
});

test('typed reps are kept, and Reps turned on by hand stays on without Weight', async () => {
  await openForm();
  await tap('Weight');
  await tap('Reps');
  await tap('Weight');
  await type('Reps', '8');

  await tap('Weight');

  expect(field('Reps')).toHaveDisplayValue('8');
});

test('Time fills from the right, with the cursor at the end', async () => {
  await openForm();
  await tap('Time');

  await type('Time', '4');
  await type('Time', '0:043');
  await type('Time', '0:432');

  expect(field('Time')).toHaveDisplayValue('4:32');
  expect(field('Time').props.selection).toEqual({ start: 4, end: 4 });
  expect(field('Time').props.maxLength).toBeUndefined();
});

test('saves a time over a distance in the chosen unit', async () => {
  await openForm();
  await type('Exercise', 'Row');
  await tap('Weight');
  await tap('Time');
  await tap('Distance');
  expect(chip('meters')).toBeSelected();
  await type('Distance', '2');
  await tap('kilometers');
  expect(button('Save')).toBeDisabled();
  await type('Time', '475');
  expect(button('Save')).toBeDisabled();
  await type('Time', '432');

  await tap('Save');

  expect(screen.getByText('2 km · 4:32')).toBeOnTheScreen();
  expect(stored()[0]!.lastMeasures).toEqual(['time', 'distance']);
});

test('a known exercise locks its ranked measure on while its name is typed', async () => {
  storeRow();
  await openForm();

  await type('Exercise', 'row ');
  expect(chip('Time')).toBeSelected();
  expect(chip('Time')).toBeDisabled();
  expect(field('Time')).toBeOnTheScreen();
  // Nothing is typed in it, so it goes off with the name.
  await type('Exercise', 'Rowing');
  expect(chip('Time')).not.toBeSelected();
  expect(screen.queryByLabelText('Time')).toBeNull();
  expect(button('Save')).toBeDisabled();
});

test('a value typed in a locked field stays when the name changes', async () => {
  storeRow();
  await openForm();
  await type('Exercise', 'Row');
  await tap('Distance');
  await type('Distance', '500');
  await type('Time', '134');

  await type('Exercise', 'Row Erg');
  expect(field('Time')).toHaveDisplayValue('1:34');
  expect(chip('Time')).toBeEnabled();
  // The new name has its own chips, where Weight is still on.
  await tap('Weight');
  await tap('Save');

  const added = stored().find((exercise) => exercise.name === 'Row Erg')!;
  expect(added.ranking.measure).toBe('time');
  expect(added.entries[0]).toMatchObject({ distance: 500, time: 94 });
});

test('reps typed for a reps exercise stay when the name changes', async () => {
  await openForm();
  await type('Exercise', 'Pull-up');
  await tap('Weight');
  await tap('Reps');
  await type('Reps', '12');
  await tap('Save');
  await tap('+ New PR');

  await type('Exercise', 'Pull-up');
  await type('Reps', '15');
  await type('Exercise', 'Pull-ups');
  // Weight comes back with the new name. Reps was on without it, so it stays.
  await tap('Weight');

  expect(field('Reps')).toHaveDisplayValue('15');
});

test('saves calories, and ranks a calories-only exercise by them', async () => {
  await openForm();
  await type('Exercise', 'Bike');
  await tap('Weight');
  await tap('Calories');
  await type('Calories', '42');

  await tap('Save');
  await tap('Back to PRs');

  expect(screen.getByText('42 cal')).toBeOnTheScreen();
  expect(stored()[0]!.ranking.measure).toBe('calories');
  expect(stored()[0]!.entries[0]).toMatchObject({ calories: 42, distance: null, reps: null });
});

test('two chip taps at once both count', async () => {
  await openForm();

  await tapAtOnce('Time', 'Distance');

  expect(chip('Time')).toBeSelected();
  expect(chip('Distance')).toBeSelected();
});

test('a blank weight does not save the automatic rep', async () => {
  storeRow();
  await openForm();
  await type('Exercise', 'Row');
  await type('Time', '125');

  await tap('Save');

  const entry = stored()[0]!.entries.find((saved) => saved.time === 85);
  expect(entry).toMatchObject({ weight: null, reps: null });
});

test('a known weight exercise turns Weight and a filled-in Reps on', async () => {
  await openForm();
  await fill('Back Squat', '315');
  await tap('Save');
  await tap('+ New PR');
  await tap('Weight');
  await tap('Reps');
  await type('Reps', '');
  await fireEvent(field('Reps'), 'blur');

  await type('Exercise', 'Back Squat');

  expect(chip('Weight')).toBeDisabled();
  expect(field('Reps')).toHaveDisplayValue('1');
});

const dateText = () => field('Date').props.accessibilityValue.text;
/** What the iPhone calendar sends when a day is picked. */
const pick = (date: Date) =>
  fireEvent(screen.getByTestId('date-picker'), 'change', {
    nativeEvent: { timestamp: date.getTime(), utcOffset: 0 },
  });

test.each([
  [new Date(2026, 11, 31, 23, 59), 'Today, Dec 31, 2026', '2026-12-31'],
  [new Date(2027, 0, 1, 0, 1), 'Today, Jan 1, 2027', '2027-01-01'],
])('at %s the date is that local day', async (now, label, date) => {
  jest.setSystemTime(now);
  await openForm();
  expect(dateText()).toBe(label);

  await fill('Back Squat', '315');
  await tap('Save');

  expect(stored()[0]!.entries[0]!.date).toBe(date);
});

test('Date opens the calendar, up to the end of today, and closes it', async () => {
  jest.setSystemTime(new Date(2026, 2, 1, 9, 0));
  await openForm();
  expect(screen.queryByTestId('date-picker')).toBeNull();

  await tap('Date');
  expect(screen.getByTestId('date-picker').props.maximumDate).toBe(
    new Date(2026, 2, 1, 23, 59, 59, 999).getTime(),
  );
  await tap('Date');

  expect(screen.queryByTestId('date-picker')).toBeNull();
});

test('a day picked late in the evening is saved as that local day', async () => {
  jest.setSystemTime(new Date(2026, 2, 10, 9, 0));
  await openForm();
  await tap('Date');

  // Already the 6th in UTC.
  await pick(new Date(2026, 2, 5, 23, 30));
  expect(dateText()).toBe('Mar 5, 2026');
  expect(screen.getByTestId('date-picker').props).toMatchObject({
    date: new Date(2026, 2, 5, 12).getTime(),
    maximumDate: new Date(2026, 2, 10, 23, 59, 59, 999).getTime(),
  });
  await fill('Back Squat', '315');
  await tap('Save');

  expect(stored()[0]!.entries[0]!.date).toBe('2026-03-05');
});

test('opening the calendar closes the keyboard and scrolls to it', async () => {
  const dismiss = jest.spyOn(Keyboard, 'dismiss');
  const scrollToEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd');
  await openForm();

  await tap('Date');
  expect(dismiss).toHaveBeenCalled();
  await fireEvent(screen.getByTestId('calendar'), 'layout');

  expect(scrollToEnd).toHaveBeenCalled();
  dismiss.mockRestore();
  scrollToEnd.mockRestore();
});

test('Notes scrolls into view on focus, and again when the keyboard shrinks the form', async () => {
  const scrollToEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd');
  await openForm();
  const form = () => screen.getByTestId('form');

  await fireEvent(form(), 'layout');
  expect(scrollToEnd).not.toHaveBeenCalled();
  await fireEvent(field('Notes (optional)'), 'focus');
  await fireEvent(form(), 'layout');
  expect(scrollToEnd).toHaveBeenCalledTimes(2);

  await fireEvent(field('Notes (optional)'), 'blur');
  await fireEvent(form(), 'layout');
  expect(scrollToEnd).toHaveBeenCalledTimes(2);
  scrollToEnd.mockRestore();
});

test('notes are saved', async () => {
  await openForm();
  await fill('Back Squat', '315');
  await type('Notes (optional)', ' Belt on ');

  await tap('Save');

  expect(stored()[0]!.entries[0]!.notes).toBe('Belt on');
});

const focusName = () => fireEvent(field('Exercise'), 'focus');

/** Stores a Bike ranked by calories and a Back Squat, saved in that order. */
function storeBikeAndSquat() {
  const none = { time: null, distance: null, distanceUnit: null, notes: null, date: '2026-03-01' };
  saveEntry(
    openAppDatabase(),
    {
      name: 'Bike',
      entry: { ...none, weight: null, reps: null, calories: 42 },
      measures: ['calories'],
      ranking: { measure: 'calories', timeDirection: 'faster' },
    },
    1,
  );
  saveEntry(
    openAppDatabase(),
    {
      name: 'Back Squat',
      entry: { ...none, weight: 315, reps: 1, calories: null },
      measures: ['weight', 'reps'],
      ranking: { measure: 'weight', timeDirection: 'faster' },
    },
    2,
  );
}

const expectChips = (...selected: string[]) => {
  for (const name of ['Weight', 'Reps', 'Time', 'Calories', 'Distance']) {
    expect(chip(name).props.accessibilityState.selected).toBe(selected.includes(name));
  }
};

test('typing lists matching exercises while the name has focus', async () => {
  storeBikeAndSquat();
  await openForm();
  await focusName();
  expect(screen.queryByTestId('suggestions')).toBeNull();

  await type('Exercise', 'B');
  const list = within(screen.getByTestId('suggestions'));
  expect(
    list.getAllByRole('button').map((row) => within(row).getByText(/./).props.children),
  ).toEqual(['Back Squat', 'Bike']);
  await fireEvent(field('Exercise'), 'blur');

  expect(screen.queryByTestId('suggestions')).toBeNull();
});

test('tapping a suggestion fills the stored name and its last used measures', async () => {
  storeBikeAndSquat();
  const dismiss = jest.spyOn(Keyboard, 'dismiss');
  await openForm();
  await focusName();
  await type('Exercise', 'bik');

  await tap('Bike');

  expect(field('Exercise')).toHaveDisplayValue('Bike');
  expect(dismiss).toHaveBeenCalled();
  expect(screen.queryByTestId('suggestions')).toBeNull();
  expectChips('Calories');
  expect(chip('Calories')).toBeDisabled();
  dismiss.mockRestore();
});

test('a known name in other case and spacing turns on its measures, until it changes', async () => {
  storeBikeAndSquat();
  await openForm();

  await type('Exercise', ' bIKE ');
  expectChips('Calories');
  expect(chip('Calories')).toBeDisabled();

  await type('Exercise', 'Bikes');
  expectChips('Weight', 'Reps');
  expect(chip('Calories')).toBeEnabled();
});

test('a typed value stays on under another name, and can still be turned off', async () => {
  storeBikeAndSquat();
  await openForm();
  await type('Weight (lb)', '100');

  await type('Exercise', 'Bike');
  expectChips('Weight', 'Reps', 'Calories');
  expect(field('Weight (lb)')).toHaveDisplayValue('100');

  await tap('Weight');
  expectChips('Calories');
  // The same exercise, so the chips are left as they are.
  await tap('Time');
  await type('Exercise', 'Bike ');
  expectChips('Time', 'Calories');
});

test('turning Weight off on a known exercise turns off its remembered Reps', async () => {
  storeRow();
  saveEntry(openAppDatabase(), {
    name: 'Sled',
    entry: {
      date: '2026-03-01',
      weight: 90,
      reps: 1,
      time: 30,
      calories: null,
      distance: null,
      distanceUnit: null,
      notes: null,
    },
    measures: ['time', 'weight', 'reps'],
    ranking: { measure: 'time', timeDirection: 'faster' },
  });
  await openForm();
  await type('Exercise', 'Sled');
  expectChips('Weight', 'Reps', 'Time');

  await tap('Weight');

  expectChips('Time');
});

test('chips chosen for a new name survive typing through a known one', async () => {
  storeRow();
  await openForm();
  await tap('Calories');

  await type('Exercise', 'Row');
  expectChips('Time');
  await type('Exercise', 'Rower');

  expectChips('Weight', 'Reps', 'Calories');
});

test('a value turned off stays off when the name is retyped', async () => {
  storeBikeAndSquat();
  await openForm();
  await type('Weight (lb)', '100');
  await type('Exercise', 'Bike');
  await type('Calories', '50');
  await tap('Weight');

  await type('Exercise', 'Bik');
  expectChips('Calories');
  await type('Exercise', 'Bike');
  await tap('Save');

  const bike = stored().find((exercise) => exercise.name === 'Bike')!;
  expect(bike.entries.find((entry) => entry.calories === 50)).toMatchObject({
    weight: null,
    reps: null,
  });
});

test('Save waits for the ranked measure of a known exercise', async () => {
  storeRow();
  await openForm();
  await type('Exercise', 'Row');
  await tap('Weight');
  await type('Weight (lb)', '100');

  expect(button('Save')).toBeDisabled();
});

test('a value turned off stays off, though the exercise remembers its measure', async () => {
  saveEntry(openAppDatabase(), {
    name: 'Sled',
    entry: {
      date: '2026-03-01',
      weight: 90,
      reps: 1,
      time: 30,
      calories: null,
      distance: null,
      distanceUnit: null,
      notes: null,
    },
    measures: ['time', 'weight', 'reps'],
    ranking: { measure: 'time', timeDirection: 'faster' },
  });
  await openForm();
  await type('Exercise', 'Sled');
  await type('Weight (lb)', '100');
  await type('Time', '45');
  await tap('Weight');

  await type('Exercise', 'Sle');
  await type('Exercise', 'Sled');
  await tap('Save');

  const entry = stored()[0]!.entries.find((saved) => saved.time === 45);
  expect(entry).toMatchObject({ weight: null, reps: null });
});

/** Stores a Pull-up with Reps and Time, ranked by reps. */
function storePullUp() {
  saveEntry(openAppDatabase(), {
    name: 'Pull-up',
    entry: {
      date: '2026-03-01',
      weight: null,
      reps: 10,
      time: 60,
      calories: null,
      distance: null,
      distanceUnit: null,
      notes: null,
    },
    measures: ['reps', 'time'],
    ranking: { measure: 'reps', timeDirection: 'faster' },
  });
}

test('ranked reps stay after Weight is added and the name changes', async () => {
  storePullUp();
  await openForm();
  await type('Exercise', 'Pull-up');
  await type('Reps', '15');
  await type('Time', '130');
  await tap('Weight');
  await type('Weight (lb)', '25');

  await type('Exercise', 'Pull-ups');
  await tap('Weight');
  await tap('Save');

  const added = stored().find((exercise) => exercise.name === 'Pull-ups')!;
  expect(added.entries[0]).toMatchObject({ reps: 15, time: 90, weight: null });
});

test('reps turned on by hand stay after Weight is added and the name changes', async () => {
  storeBikeAndSquat();
  await openForm();
  await tap('Weight');
  await tap('Reps');
  await type('Reps', '15');
  await tap('Weight');
  await type('Weight (lb)', '25');

  await type('Exercise', 'Bike');
  await tap('Weight');

  expectChips('Reps', 'Calories');
  expect(field('Reps')).toHaveDisplayValue('15');
});

test('reps typed beside a blank weight stay under a name without Weight', async () => {
  storeBikeAndSquat();
  await openForm();
  await type('Reps', '15');

  await type('Exercise', 'Bike');

  expectChips('Reps', 'Calories');
  expect(field('Reps')).toHaveDisplayValue('15');
});

test("Save uses a known exercise's ranking", async () => {
  storeRow();
  await openForm();
  await type('Exercise', 'Row');
  await tap('Weight');
  await type('Time', '125');

  await tap('Save');

  expect(stored()[0]!.entries).toHaveLength(2);
});

test('reps turned off stay off when the name is retyped', async () => {
  storeBikeAndSquat();
  await openForm();
  await type('Reps', '15');
  await type('Exercise', 'Bike');
  await type('Calories', '50');
  await tap('Reps');

  await type('Exercise', 'Bik');
  await type('Exercise', 'Bike');
  await tap('Save');

  const bike = stored().find((exercise) => exercise.name === 'Bike')!;
  expect(bike.entries.find((entry) => entry.calories === 50)).toMatchObject({ reps: null });
});

test('ranked reps typed beside Weight stay under a new name', async () => {
  saveEntry(openAppDatabase(), {
    name: 'Dip',
    entry: {
      date: '2026-03-01',
      weight: 25,
      reps: 8,
      time: null,
      calories: null,
      distance: null,
      distanceUnit: null,
      notes: null,
    },
    measures: ['weight', 'reps'],
    ranking: { measure: 'reps', timeDirection: 'faster' },
  });
  await openForm();
  await type('Exercise', 'Dip');
  await type('Reps', '15');

  await type('Exercise', 'Dips');
  await tap('Weight');

  expectChips('Reps');
  expect(field('Reps')).toHaveDisplayValue('15');
});

const line = (ranking: string) => button(`Ranked by: ${ranking}`);
const noLine = () => expect(screen.queryByText(/^Ranked by:/)).toBeNull();

/** Opens the list under the line and taps a row in it. */
async function pickRanking(from: string, to: string) {
  await fireEvent.press(line(from));
  await fireEvent.press(within(screen.getByTestId('rankings')).getByRole('button', { name: to }));
}

test('the default ranking follows the chips and locks none of them', async () => {
  await openForm();
  expect(line('Weight, heavier wins')).toBeOnTheScreen();
  expect(chip('Weight')).toBeEnabled();

  await fireEvent.press(chip('Weight'));
  noLine();
  await fireEvent.press(chip('Calories'));
  expect(line('Calories, more wins')).toBeOnTheScreen();
  await fireEvent.press(chip('Time'));
  expect(line('Time, faster wins')).toBeOnTheScreen();
  expect(chip('Time')).toBeEnabled();
});

test('the list offers the measures that are on, and the marked row picks nothing', async () => {
  await openForm();
  await fireEvent.press(chip('Time'));
  await fireEvent.press(line('Weight, heavier wins'));

  const list = within(screen.getByTestId('rankings'));
  expect(
    list.getAllByRole('button').map((row) => within(row).getByText(/./).props.children),
  ).toEqual(['Weight, heavier wins', 'Reps, more wins', 'Time, faster wins', 'Time, longer wins']);

  await fireEvent.press(list.getByRole('button', { name: 'Weight, heavier wins' }));
  expect(screen.queryByTestId('rankings')).toBeNull();
  expect(chip('Weight')).toBeEnabled();
});

test('picking longer time locks Time, and is what gets stored', async () => {
  await openForm();
  await type('Exercise', 'Plank');
  await fireEvent.press(chip('Weight'));
  await fireEvent.press(chip('Time'));
  await pickRanking('Time, faster wins', 'Time, longer wins');

  expect(line('Time, longer wins')).toBeOnTheScreen();
  expect(screen.queryByTestId('rankings')).toBeNull();
  expect(chip('Time')).toBeDisabled();
  expect(button('Save')).toBeDisabled();
  await type('Time', '130');
  // The pick stays when Weight, which would be the default, comes back on.
  await fireEvent.press(chip('Weight'));
  expect(line('Time, longer wins')).toBeOnTheScreen();
  await fireEvent.press(button('Save'));

  expect(stored()[0]?.ranking).toEqual({ measure: 'time', timeDirection: 'longer' });
});

test('a known name has no line, closes the list and keeps the pick for the next new name', async () => {
  storeBikeAndSquat();
  await openForm();
  await fireEvent.press(chip('Time'));
  await pickRanking('Weight, heavier wins', 'Time, longer wins');
  await type('Time', '130');
  await fireEvent.press(line('Time, longer wins'));

  await type('Exercise', 'Bike');
  noLine();
  expect(screen.queryByTestId('rankings')).toBeNull();
  // Bike is ranked by calories, so Time is free here.
  expect(chip('Calories')).toBeDisabled();
  // The typed time keeps Time on, and here it can be turned off.
  expect(chip('Time')).toBeSelected();
  await fireEvent.press(chip('Time'));
  expect(chip('Time')).not.toBeSelected();

  await type('Exercise', 'Bike Sprint');
  expect(line('Time, longer wins')).toBeOnTheScreen();
  expect(screen.queryByTestId('rankings')).toBeNull();
  expect(chip('Time')).toBeSelected();
  expect(chip('Time')).toBeDisabled();
});

test('picked Reps stays on without Weight, blank until typed', async () => {
  await openForm();
  await type('Exercise', 'Pull-up');
  await pickRanking('Weight, heavier wins', 'Reps, more wins');
  await fireEvent.press(chip('Weight'));

  expect(chip('Reps')).toBeSelected();
  expect(chip('Reps')).toBeDisabled();
  expect(field('Reps')).toHaveDisplayValue('');
  expect(button('Save')).toBeDisabled();
  await type('Reps', '12');
  expect(button('Save')).toBeEnabled();
});

test('typed reps survive picking another ranking', async () => {
  await openForm();
  await type('Exercise', 'Pull-up');
  await fireEvent.press(chip('Time'));
  await pickRanking('Weight, heavier wins', 'Reps, more wins');
  await fireEvent.press(chip('Weight'));
  await type('Reps', '12');
  await type('Time', '130');
  await pickRanking('Reps, more wins', 'Time, faster wins');

  expect(field('Reps')).toHaveDisplayValue('12');
  await fireEvent.press(button('Save'));
  expect(stored()[0]?.entries[0]).toMatchObject({ reps: 12, time: 90 });
});

test('a time turned off on a known name survives picking another ranking', async () => {
  storeBikeAndSquat();
  await openForm();
  await fireEvent.press(chip('Time'));
  await pickRanking('Weight, heavier wins', 'Time, longer wins');
  await type('Time', '130');
  await type('Exercise', 'Bike');
  await fireEvent.press(chip('Time'));
  await type('Exercise', 'Bike Sprint');
  await pickRanking('Time, longer wins', 'Weight, heavier wins');

  expect(field('Time')).toHaveDisplayValue('1:30');
});

test('picked Reps keeps its number after being turned off on a known name', async () => {
  storeBikeAndSquat();
  await openForm();
  await pickRanking('Weight, heavier wins', 'Reps, more wins');
  await type('Reps', '12');
  await type('Exercise', 'Bike');
  await fireEvent.press(chip('Reps'));
  expect(chip('Reps')).not.toBeSelected();
  await type('Exercise', 'Bike Sprint');

  expect(chip('Reps')).toBeDisabled();
  expect(field('Reps')).toHaveDisplayValue('12');
});

test('picked Reps and its number follow the name to a known exercise', async () => {
  storeBikeAndSquat();
  await openForm();
  await pickRanking('Weight, heavier wins', 'Reps, more wins');
  await type('Weight (lb)', '100');
  await type('Reps', '12');
  await type('Exercise', 'Bike');
  await fireEvent.press(chip('Weight'));

  expect(chip('Reps')).toBeSelected();
  expect(field('Reps')).toHaveDisplayValue('12');
});

test('a comma is the decimal point in weight and distance', async () => {
  await openForm();
  await fill('Sled', '187,5');
  await tap('Distance');
  await type('Distance', '1,000');
  expect(button('Save')).toBeDisabled();
  await type('Distance', '1,5');

  await tap('Save');

  expect(screen.getAllByText('187.5 lb × 1').length).toBeGreaterThan(0);
  expect(stored()[0]!.entries[0]).toMatchObject({ weight: 187.5, distance: 1.5 });
});
