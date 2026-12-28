import * as Haptics from 'expo-haptics';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';

import { sizes } from '../../ui/theme';

// Who is holding the screen awake. Plain functions, so `restoreAllMocks` leaves them working.
const mockAwake = new Set<string>();
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: async (tag: string) => void mockAwake.add(tag),
  deactivateKeepAwake: async (tag: string) => void mockAwake.delete(tag),
}));

const open = () => renderRouter('./src/app', { initialUrl: '/counter' });
const button = (name: string) => screen.getByRole('button', { name });
const chip = (step: string) => button(`Add ${step} per tap`);
const tab = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });
const count = () => screen.getByTestId('tally-count');

// The saved tally lasts for the whole file, so each test starts without one.
beforeEach(() => {
  Storage.clearSync();
  mockAwake.clear();
});
afterEach(() => jest.restoreAllMocks());

// Closes the app and opens it again. Only what was saved is left.
async function reopen() {
  await screen.unmount();
  await open();
}

// fireEvent.press sends no touch, and fireEvent doesn't bubble. This does what
// a finger does: the touch travels up from the target until something stops it,
// then the press happens.
async function tap(target: ReturnType<typeof button>) {
  let stopped = false;
  const event = {
    stopPropagation() {
      stopped = true;
    },
  };
  await act(() => {
    for (let node: typeof target | null = target; node && !stopped; node = node.parent) {
      node.props.onTouchStart?.(event);
    }
  });
  await fireEvent.press(target);
}

const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

// Opens the Counter at 1, with Reset tapped once.
async function openArmed() {
  await open();
  await tap(button('+1'));
  await tap(button('Reset'));
}

test('starts at 0, adding 1', async () => {
  await open();

  expect(count()).toHaveTextContent('0');
  expect(button('+1')).toBeOnTheScreen();
  expect(chip('1')).toBeSelected();
  for (const step of ['5', '10', '25']) {
    expect(chip(step)).not.toBeSelected();
  }
});

test('the big button shows and adds the chosen step', async () => {
  await open();

  await fireEvent.press(button('+1'));
  await fireEvent.press(chip('25'));

  expect(chip('25')).toBeSelected();
  expect(chip('1')).not.toBeSelected();
  expect(count()).toHaveTextContent('1');

  await fireEvent.press(button('+25'));

  expect(count()).toHaveTextContent('26');
});

test('counts taps that land before the screen redraws', async () => {
  await open();
  const plus = button('+1');

  // All in one act(), so the screen isn't redrawn between taps.
  await act(() => {
    for (let taps = 0; taps < 3; taps++) plus.props.onClick({ stopPropagation() {} });
  });

  expect(count()).toHaveTextContent('3');
});

test('the big button vibrates heavily on touch-down and adds once', async () => {
  const impact = jest.spyOn(Haptics, 'impactAsync').mockResolvedValue();
  await open();

  await fireEvent(button('+1'), 'pressIn');

  expect(impact.mock.calls).toEqual([[Haptics.ImpactFeedbackStyle.Heavy]]);
  expect(count()).toHaveTextContent('0', { exact: true });

  await fireEvent.press(button('+1'));

  expect(impact).toHaveBeenCalledTimes(1);
  expect(count()).toHaveTextContent('1', { exact: true });
});

test('the add button is the big one', async () => {
  await open();

  expect(button('+1')).toHaveStyle({ minHeight: sizes.bigButton.height });
});

test('keeps the count while another tab is open', async () => {
  await open();
  await fireEvent.press(button('+1'));

  await fireEvent.press(tab('Plates'));
  await fireEvent.press(tab('Counter'));

  expect(count()).toHaveTextContent('1');
});

test('the count is set to shrink to fit on one line', async () => {
  await open();

  expect(count()).toHaveProp('numberOfLines', 1);
  expect(count()).toHaveProp('adjustsFontSizeToFit', true);
});

test('Undo takes back taps one at a time down to 0, after the step changes', async () => {
  await open();
  await tap(button('+1'));
  await tap(button('+1'));
  await tap(chip('10'));
  await tap(button('+10'));
  await tap(chip('5'));

  for (const expected of ['2', '1', '0', '0']) {
    await tap(button('Undo'));
    expect(count()).toHaveTextContent(expected, { exact: true });
  }
});

test('Reset asks first, and a second tap clears the count and history', async () => {
  await openArmed();

  expect(button('Tap to confirm')).toBeOnTheScreen();
  expect(count()).toHaveTextContent('1', { exact: true });

  await tap(button('Tap to confirm'));

  expect(button('Reset')).toBeOnTheScreen();
  expect(count()).toHaveTextContent('0', { exact: true });
  await tap(button('Undo'));
  expect(count()).toHaveTextContent('0', { exact: true });
});

test('Reset stops asking after 3 seconds', async () => {
  await openArmed();

  await wait(2999);
  expect(button('Tap to confirm')).toBeOnTheScreen();

  await wait(1);
  await tap(button('Reset'));

  expect(count()).toHaveTextContent('1', { exact: true });
});

test('a cancelled Reset does not cut the next one short', async () => {
  await openArmed();
  await wait(2000);
  await tap(screen.getByRole('header', { name: 'Counter' }));
  await tap(button('Reset'));

  // The first 3 seconds are up by now.
  await wait(1000);

  expect(button('Tap to confirm')).toBeOnTheScreen();
});

test.each([
  ['the add button', () => button('+1')],
  ['a step chip', () => chip('5')],
  ['Undo', () => button('Undo')],
  ['the title', () => screen.getByRole('header', { name: 'Counter' })],
])('tapping %s cancels Reset', async (_, target) => {
  await openArmed();

  await tap(target());

  expect(button('Reset')).toBeOnTheScreen();
});

test('leaving the tab cancels Reset', async () => {
  await openArmed();

  await fireEvent.press(tab('Plates'));
  await fireEvent.press(tab('Counter'));

  expect(button('Reset')).toBeOnTheScreen();
});

test('tapping the Counter tab again cancels Reset', async () => {
  await openArmed();

  await fireEvent.press(tab('Counter'));

  expect(button('Reset')).toBeOnTheScreen();
});

const custom = () => button('Custom step per tap');
const field = () => screen.getByLabelText('Custom step');
const queryField = () => screen.queryByLabelText('Custom step');
const type = (text: string) => fireEvent.changeText(field(), text);

// Opens the Counter and the custom field, with 5 as the step before.
async function openCustom() {
  await open();
  await tap(chip('5'));
  await tap(custom());
}

test('Custom opens an empty number field, with only Custom selected', async () => {
  await openCustom();

  expect(field()).toHaveProp('keyboardType', 'number-pad');
  expect(field()).toHaveProp('maxLength', 3);
  expect(field()).toHaveProp('autoFocus', true);
  expect(field()).toHaveProp('placeholder', '5');
  expect(custom()).toBeSelected();
  expect(chip('5')).not.toBeSelected();
});

test('a custom step shows on the big button and is added', async () => {
  await openCustom();

  await type('4');
  await type('40');
  expect(button('+40')).toBeOnTheScreen();
  await tap(button('Done'));

  expect(queryField()).not.toBeOnTheScreen();
  expect(custom()).toBeSelected();
  await tap(button('+40'));
  expect(count()).toHaveTextContent('40', { exact: true });
});

test.each([
  ['nothing', []],
  ['0', ['0']],
  ['a number that is then erased', ['4', '40', '4', '']],
])('typing %s keeps the previous step', async (_, texts) => {
  await openCustom();

  for (const text of texts) await type(text);
  await tap(button('Done'));

  expect(button('+5')).toBeOnTheScreen();
  expect(chip('5')).toBeSelected();
  expect(custom()).not.toBeSelected();
});

test('the add button closes the field and adds the typed step', async () => {
  await openCustom();
  await type('40');

  await tap(button('+40'));

  expect(queryField()).not.toBeOnTheScreen();
  expect(count()).toHaveTextContent('40', { exact: true });
});

test('Undo closes the field and takes back the last tap', async () => {
  await open();
  await tap(button('+1'));
  await tap(custom());

  await tap(button('Undo'));

  expect(queryField()).not.toBeOnTheScreen();
  expect(count()).toHaveTextContent('0', { exact: true });
});

test('a confirmed Reset closes the field and shows zero', async () => {
  await open();
  await tap(button('+1'));
  await tap(custom());

  await tap(button('Reset'));
  await tap(button('Tap to confirm'));

  expect(queryField()).not.toBeOnTheScreen();
  expect(count()).toHaveTextContent('0', { exact: true });
});

test('a preset chip closes the field and takes over from the typed step', async () => {
  await openCustom();
  await type('40');

  await tap(chip('10'));

  expect(queryField()).not.toBeOnTheScreen();
  expect(button('+10')).toBeOnTheScreen();
  expect(chip('10')).toBeSelected();
  expect(custom()).not.toBeSelected();
});

test('tapping Custom again mid-entry still restores the original step', async () => {
  await openCustom();
  await type('40');

  await tap(custom());
  await type('');

  expect(button('+5')).toBeOnTheScreen();
});

test('the count, step and undo history are back after closing the app', async () => {
  await open();
  await tap(button('+1'));
  await tap(button('+1'));
  await tap(chip('10'));
  await tap(button('+10'));

  await reopen();

  expect(count()).toHaveTextContent('12', { exact: true });
  expect(chip('10')).toBeSelected();
  for (const expected of ['2', '1', '0']) {
    await tap(button('Undo'));
    expect(count()).toHaveTextContent(expected, { exact: true });
  }
});

test('a custom step is back after closing the app', async () => {
  await openCustom();
  await type('40');
  await tap(button('+40'));

  await reopen();

  expect(count()).toHaveTextContent('40', { exact: true });
  expect(button('+40')).toBeOnTheScreen();
  expect(custom()).toBeSelected();
  expect(queryField()).not.toBeOnTheScreen();
});

test('a Reset is still in place after closing the app', async () => {
  await open();
  await tap(chip('5'));
  await tap(button('+5'));
  await tap(button('Reset'));
  await tap(button('Tap to confirm'));

  await reopen();

  expect(count()).toHaveTextContent('0', { exact: true });
  expect(chip('5')).toBeSelected();
});

test('taps that land before the screen redraws are all saved', async () => {
  await open();
  const plus = button('+1');
  await act(() => {
    for (let taps = 0; taps < 3; taps++) plus.props.onClick({ stopPropagation() {} });
  });

  await reopen();

  expect(count()).toHaveTextContent('3', { exact: true });
});

test('unreadable saved data opens at zero', async () => {
  Storage.setItemSync('counter.tally', '{oops');

  await open();

  expect(count()).toHaveTextContent('0', { exact: true });
  expect(button('+1')).toBeOnTheScreen();
});

test('a failed read does not overwrite the saved tally', async () => {
  await open();
  await tap(button('+1'));
  await screen.unmount();
  const busy = () => {
    throw new Error('storage is busy');
  };
  // Both tries of the next load, and only the tally's.
  const read = Storage.getItemSync.bind(Storage);
  const spy = jest
    .spyOn(Storage, 'getItemSync')
    .mockImplementation((key) => (key === 'counter.tally' ? busy() : read(key)));

  await open();
  expect(count()).toHaveTextContent('0', { exact: true });
  spy.mockRestore();
  await reopen();

  expect(count()).toHaveTextContent('1', { exact: true });
});

const awake = () => mockAwake.size > 0;

test('the screen stays awake on Counter', async () => {
  await open();
  expect(awake()).toBe(true);

  await fireEvent.press(tab('Counter'));

  expect(awake()).toBe(true);
});

test('the screen can sleep on the other tabs', async () => {
  await renderRouter('./src/app');
  expect(awake()).toBe(false);

  for (const [name, expected] of [
    ['Counter', true],
    ['Plates', false],
    ['PRs', false],
    ['Counter', true],
  ] as const) {
    await fireEvent.press(tab(name));
    expect(awake()).toBe(expected);
  }
});
