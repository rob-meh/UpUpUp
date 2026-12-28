import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { userEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import Storage from 'expo-sqlite/kv-store';
import { Alert, type AlertButton, Dimensions, ScrollView } from 'react-native';

import { colors, sizes } from '../../ui/theme';

jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: async () => {},
  deactivateKeepAwake: async () => {},
}));

// React Native's Jest setup gives every ScrollView this one mock.
const scrollTo = jest.mocked(ScrollView.prototype.scrollTo);

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const tap = (name: string) => fireEvent.press(button(name));
const cell = (round: number, column: number) =>
  button(new RegExp(`^Round ${round}, Ex ${column}, `));
const roundTotal = (round: number) => screen.getByTestId(`round-total-${round}`);
const columnTotal = (column: number) => screen.getByTestId(`column-total-${column}`);
const grandTotal = () => screen.getByTestId('grand-total');
const rounds = () => screen.getByTestId('grid-rounds');
const count = () => screen.getByTestId('tally-count');

// fireEvent.press sends no touch, and fireEvent doesn't bubble. This does what
// a finger does, which is what cancels an armed Reset: the touch travels up from
// the target until something stops it, then the press happens.
async function touch(target: ReturnType<typeof button>) {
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

async function open() {
  await renderRouter('./src/app', { initialUrl: '/counter' });
  await tap('Grid');
}

async function press(...keys: string[]) {
  for (const key of keys) await tap(key);
}

function expectCell(round: number, column: number, value: string) {
  expect(button(`Round ${round}, Ex ${column}, ${value}`)).toBeOnTheScreen();
}

beforeEach(() => {
  Storage.clearSync();
  scrollTo.mockClear();
  Dimensions.set({ window: { width: 390, height: 844, scale: 3, fontScale: 1 } });
});

afterEach(() => jest.restoreAllMocks());

test('starts with two blank columns, one round and the first cell selected', async () => {
  await open();

  expect(button('Grid')).toBeSelected();
  expect(button('Tally')).not.toBeSelected();
  expect(screen.getByText('Ex 1')).toHaveStyle({ color: colors.mutedText });
  expect(screen.getByText('Ex 2')).toHaveStyle({ color: colors.mutedText });
  expectCell(1, 1, 'blank');
  expectCell(1, 2, 'blank');
  expect(screen.queryByRole('button', { name: /^Round 2/ })).not.toBeOnTheScreen();
  expect(cell(1, 1)).toBeSelected();
  expect(cell(1, 1)).toHaveStyle({ borderColor: colors.accent });
  expect(cell(1, 2)).not.toBeSelected();
  expect(cell(1, 2)).toHaveStyle({ borderColor: 'transparent' });
  for (const total of [roundTotal(1), columnTotal(1), columnTotal(2), grandTotal()]) {
    expect(total).toHaveTextContent('0', { exact: true });
  }
});

test('digits build a number up to 999, and backspace erases it', async () => {
  await open();

  await press('1', '0', '5');
  expectCell(1, 1, '105');
  await press('9');
  expectCell(1, 1, '105');

  await press('Backspace');
  expectCell(1, 1, '10');
  await press('Backspace', 'Backspace');
  expectCell(1, 1, 'blank');
});

test('after selecting a cell, a digit replaces it and +1 and +5 add to it', async () => {
  await open();
  await press('2', '2');

  await fireEvent.press(cell(1, 1));
  await press('+5', '+1');
  expectCell(1, 1, '28');

  await fireEvent.press(cell(1, 1));
  await press('7');
  expectCell(1, 1, '7');
});

test('Next moves across, then starts a round, and all totals add up', async () => {
  await open();

  await press('2', '2', 'Next', '1', '8', 'Next');
  expect(cell(2, 1)).toBeSelected();
  await press('1', '9', 'Next', '1', '5');

  expect(cell(2, 2)).toBeSelected();
  expect(roundTotal(1)).toHaveTextContent('40', { exact: true });
  expect(roundTotal(2)).toHaveTextContent('34', { exact: true });
  expect(columnTotal(1)).toHaveTextContent('41', { exact: true });
  expect(columnTotal(2)).toHaveTextContent('33', { exact: true });
  expect(grandTotal()).toHaveTextContent('74', { exact: true });
});

test('presses that land before the screen redraws all count', async () => {
  await open();
  const one = button('1');
  const plusFive = button('+5');
  const nextKey = button('Next');
  const click = (target: ReturnType<typeof button>) =>
    target.props.onClick({ stopPropagation() {} });

  await act(() => {
    for (const key of [one, one, plusFive, nextKey, one]) click(key);
  });

  expectCell(1, 1, '16');
  expectCell(1, 2, '1');
});

test('Tally and Grid each keep their own numbers when switching', async () => {
  await open();
  await press('7', 'Next');

  await press('Tally');
  expect(screen.queryByTestId('grid-rounds')).not.toBeOnTheScreen();
  await press('+1', '+1', 'Grid');

  expect(screen.queryByTestId('tally-count')).not.toBeOnTheScreen();
  expectCell(1, 1, '7');
  expect(cell(1, 2)).toBeSelected();

  await press('3', 'Tally');
  expect(screen.getByTestId('tally-count')).toHaveTextContent('2', { exact: true });
  await press('Grid');
  expectCell(1, 2, '3');
});

test('a Tally tap is kept when Grid is tapped before the screen redraws', async () => {
  await open();
  await press('Tally');
  const plus = button('+1');
  const gridPart = button('Grid');

  await act(() => {
    for (const target of [plus, gridPart]) target.props.onClick({ stopPropagation() {} });
  });
  await press('Tally');

  expect(screen.getByTestId('tally-count')).toHaveTextContent('1', { exact: true });
});

test('the Grid is as it was after visiting another tab', async () => {
  await open();
  await press('4');

  await fireEvent.press(button(/^Plates, tab/));
  await fireEvent.press(button(/^Counter, tab/));

  expect(button('Grid')).toBeSelected();
  expectCell(1, 1, '4');
});

// Room for two rounds and part of a third.
const HEIGHT = 120;
const rowTop = (round: number) => (round - 1) * (sizes.grid.cell.height + sizes.grid.columnGap);
// The offset that puts the round at the bottom.
const atBottom = (round: number) => rowTop(round) + sizes.grid.cell.height - HEIGHT;
const layOut = () => fireEvent(rounds(), 'layout', { nativeEvent: { layout: { height: HEIGHT } } });
const lastScroll = () => scrollTo.mock.lastCall;
const scrolledTo = (y: number) => [{ y, animated: false }];

test('Next past the rounds that fit scrolls to the selected one', async () => {
  await open();
  await layOut();
  scrollTo.mockClear();

  await press('Next', 'Next', 'Next');
  expect(scrollTo).not.toHaveBeenCalled();
  await press('Next');
  expect(lastScroll()).toEqual(scrolledTo(atBottom(3)));
  await press('Next', 'Next');
  expect(lastScroll()).toEqual(scrolledTo(atBottom(4)));
});

test('the scroll is asked for again once the rounds have grown', async () => {
  await open();
  await layOut();
  await press('Next', 'Next', 'Next', 'Next');
  scrollTo.mockClear();

  await fireEvent(rounds(), 'contentSizeChange', 300, rowTop(4));

  expect(lastScroll()).toEqual(scrolledTo(atBottom(3)));
});

test('after the user scrolls away, Next brings the selection back', async () => {
  await open();
  await layOut();
  await press('Next', 'Next', 'Next', 'Next', 'Next', 'Next');

  await fireEvent.scroll(rounds(), { nativeEvent: { contentOffset: { y: 0 } } });
  scrollTo.mockClear();
  await press('Next');

  expect(lastScroll()).toEqual(scrolledTo(atBottom(4)));
});

test('a Grid shown again scrolls to the selection', async () => {
  await open();
  await press('Next', 'Next', 'Next', 'Next', 'Next', 'Next');
  await press('Tally', 'Grid');
  scrollTo.mockClear();

  await layOut();

  expect(lastScroll()).toEqual(scrolledTo(atBottom(4)));
});

// Opens the Grid with two rounds of numbers and Reset tapped once.
async function openArmed() {
  await open();
  await press('2', '2', 'Next', '1', '8', 'Next', '5');
  await touch(button('Reset'));
}

function expectNumbersKept() {
  expectCell(1, 1, '22');
  expectCell(1, 2, '18');
  expectCell(2, 1, '5');
  expect(grandTotal()).toHaveTextContent('45', { exact: true });
}

test('Reset asks first, and a second tap clears the numbers back to round 1', async () => {
  await openArmed();
  expect(button('Tap to confirm')).toBeOnTheScreen();
  expectNumbersKept();

  await touch(button('Tap to confirm'));

  expect(button('Reset')).toBeOnTheScreen();
  expect(screen.getByText('Ex 1')).toBeOnTheScreen();
  expect(screen.getByText('Ex 2')).toBeOnTheScreen();
  expectCell(1, 1, 'blank');
  expectCell(1, 2, 'blank');
  expect(screen.queryByRole('button', { name: /^Round 2/ })).not.toBeOnTheScreen();
  expect(cell(1, 1)).toBeSelected();
  for (const total of [roundTotal(1), columnTotal(1), columnTotal(2), grandTotal()]) {
    expect(total).toHaveTextContent('0', { exact: true });
  }
  await press('7');
  expectCell(1, 1, '7');
});

test('a keypad key cancels Reset and still types', async () => {
  await openArmed();

  await touch(button('6'));

  expect(button('Reset')).toBeOnTheScreen();
  expectCell(2, 1, '56');
  await touch(button('Reset'));
  expectCell(1, 1, '22');
});

test('tapping a cell cancels Reset', async () => {
  await openArmed();

  await touch(cell(1, 1));

  expect(button('Reset')).toBeOnTheScreen();
  expect(cell(1, 1)).toBeSelected();
  expectNumbersKept();
});

test('Grid Reset stops asking after 3 seconds', async () => {
  await openArmed();

  await act(() => jest.advanceTimersByTime(sizes.reset.confirmMs));

  expect(button('Reset')).toBeOnTheScreen();
  expectNumbersKept();
});

test('switching to Tally and back cancels Reset', async () => {
  await openArmed();

  await touch(button('Tally'));
  expect(button('Reset')).toBeOnTheScreen();
  await touch(button('Grid'));

  expect(button('Reset')).toBeOnTheScreen();
  expectNumbersKept();
});

test('Grid Reset leaves Tally alone, and Tally Reset leaves the Grid alone', async () => {
  await open();
  await press('Tally', '+1', '+1', 'Grid', '4');

  await touch(button('Reset'));
  await touch(button('Tap to confirm'));
  await press('Tally');
  expect(count()).toHaveTextContent('2', { exact: true });
  await press('Undo');
  expect(count()).toHaveTextContent('1', { exact: true });

  await press('Grid', '9', 'Tally');
  await touch(button('Reset'));
  await touch(button('Tap to confirm'));
  expect(count()).toHaveTextContent('0', { exact: true });
  await press('Grid');
  expectCell(1, 1, '9');
});

test('Reset scrolls the rounds back to the top', async () => {
  await open();
  await layOut();
  await press('Next', 'Next', 'Next', 'Next', 'Next', 'Next');
  scrollTo.mockClear();

  await touch(button('Reset'));
  await touch(button('Tap to confirm'));

  expect(lastScroll()).toEqual(scrolledTo(0));
});

const nameButton = (column: number) => button(new RegExp(`^Column ${column} name, `));
const nameField = (column: number) => screen.getByLabelText(`Column ${column} name`);
const noNameField = () => expect(screen.queryByLabelText(/^Column \d name$/)).not.toBeOnTheScreen();
const editName = (column: number) => touch(nameButton(column));
const typeName = (column: number, text: string) => fireEvent.changeText(nameField(column), text);
const done = (column: number) => fireEvent(nameField(column), 'submitEditing');
// A finger landing somewhere, without the press that may follow.
async function touchStart(target: ReturnType<typeof button>) {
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
}

test('a tapped name is edited, and saved trimmed', async () => {
  await open();

  await editName(1);
  expect(nameField(1).props.placeholder).toBe('Ex 1');
  // Without it, the keyboard would need a second tap.
  expect(nameField(1).props.autoFocus).toBe(true);
  await typeName(1, ' WB ');
  await done(1);

  noNameField();
  const shown = screen.getByText('WB', { normalizer: (text) => text });
  expect(shown).toHaveStyle({ color: colors.text });
  // One line, so that a long name is cut off.
  expect(shown.props.numberOfLines).toBe(1);
  expect(button('Round 1, WB, blank')).toBeOnTheScreen();
  await editName(1);
  expect(nameField(1).props.value).toBe('WB');
});

test.each(['', '   '])('a name left as %j shows the hint again', async (text) => {
  await open();
  await editName(2);
  await typeName(2, 'HPC');
  await done(2);

  await editName(2);
  await typeName(2, text);
  await fireEvent(nameField(2), 'blur');

  noNameField();
  expect(screen.getByText('Ex 2')).toHaveStyle({ color: colors.mutedText });
  expectCell(1, 2, 'blank');
  await editName(2);
  expect(nameField(2).props.value).toBe('');
});

test('a touch elsewhere closes the name, and a touch in the field does not', async () => {
  await open();
  await editName(1);
  await typeName(1, 'WB ');

  await touchStart(nameField(1));
  expect(nameField(1)).toBeOnTheScreen();

  await touch(button('Round 1, WB, blank'));
  noNameField();
  expect(nameButton(1)).toHaveAccessibleName('Column 1 name, WB');
  await editName(1);
  expect(nameField(1).props.value).toBe('WB');
});

test('one tap on a cell closes the name and selects the cell', async () => {
  await open();
  await editName(1);

  await touch(cell(1, 2));
  await press('8');

  noNameField();
  expectCell(1, 2, '8');
  expect(rounds().props.keyboardShouldPersistTaps).toBe('handled');
});

test('going from one name to another leaves the second being edited', async () => {
  await open();
  await editName(1);
  await typeName(1, 'WB');
  const lateBlur = nameField(1).props.onBlur;

  await editName(2);
  await act(() => lateBlur());

  expect(nameField(2)).toBeOnTheScreen();
  expect(screen.queryByLabelText('Column 1 name')).not.toBeOnTheScreen();
  expect(nameButton(1)).toHaveAccessibleName('Column 1 name, WB');
});

test('a name is kept and trimmed after switching to Tally and back', async () => {
  await open();
  await editName(1);
  await typeName(1, 'WB ');

  await touch(button('Tally'));
  await touch(button('Grid'));

  noNameField();
  await editName(1);
  expect(nameField(1).props.value).toBe('WB');
});

test('Reset keeps the names, and tapping a name cancels it', async () => {
  await open();
  await editName(1);
  await typeName(1, 'WB');
  await done(1);
  await press('5');

  await touch(button('Reset'));
  await editName(2);
  expect(button('Reset')).toBeOnTheScreen();
  await done(2);
  await touch(button('Reset'));
  await touch(button('Tap to confirm'));

  expect(nameButton(1)).toHaveAccessibleName('Column 1 name, WB');
  expect(button('Round 1, WB, blank')).toBeOnTheScreen();
});

const columns = () => screen.getByTestId('grid-columns');
const addColumns = async (times: number) => {
  for (let i = 0; i < times; i += 1) await tap('Add column');
};
// What the phone reports once the columns have been laid out at their new width.
const grown = (count: number) =>
  fireEvent(columns(), 'contentSizeChange', count * 54 + (count - 1) * 6, 400);
const sideScrolls = () =>
  scrollTo.mock.calls.filter(
    ([to]: unknown[]) => typeof to === 'object' && to !== null && 'x' in to,
  );
const lastSideScroll = () => sideScrolls().at(-1);
const scrolledAcross = (x: number) => [{ x, animated: false }];

// Whether the element is in the part that scrolls sideways.
function scrollsSideways(element: ReturnType<typeof button>) {
  for (let node: typeof element | null = element; node; node = node.parent) {
    if (node.props.testID === 'grid-columns') return true;
  }
  return false;
}

test('+ always adds a blank column and keeps the numbers and the selection', async () => {
  await open();
  await press('5', 'Next', '7');

  await addColumns(10);

  expect(screen.getByText('Ex 12')).toHaveStyle({ color: colors.mutedText });
  expectCell(1, 1, '5');
  expectCell(1, 2, '7');
  expectCell(1, 12, 'blank');
  expect(cell(1, 2)).toBeSelected();
  expect(columnTotal(12)).toHaveTextContent('0', { exact: true });
  expect(grandTotal()).toHaveTextContent('12', { exact: true });
  await touch(button('Reset'));
  await touch(button('Tap to confirm'));
  expectCell(1, 12, 'blank');
});

test('up to 4 columns fit, and more keep the 4-column width and scroll', async () => {
  await open();
  const expectWidths = (column: number, width: number) => {
    expect(cell(1, column)).toHaveStyle({ width });
    expect(columnTotal(column)).toHaveStyle({ width });
    expect(nameButton(column).parent).toHaveStyle({ width });
  };
  expectWidths(1, 114);
  expect(columns().props.scrollEnabled).toBe(false);

  await addColumns(2);
  expectWidths(4, 54);
  expect(columns().props.scrollEnabled).toBe(false);

  await addColumns(1);
  expectWidths(5, 54);
  expect(columns().props.scrollEnabled).toBe(true);
});

test('names, cells and column totals scroll sideways; round numbers and totals do not', async () => {
  await open();
  await addColumns(3);

  for (const moving of [nameButton(5), cell(1, 5), columnTotal(5)]) {
    expect(scrollsSideways(moving)).toBe(true);
  }
  const fixed = [
    screen.getByText('Rnd'),
    screen.getAllByText('1')[0]!,
    roundTotal(1),
    grandTotal(),
    button('Add column'),
  ];
  for (const still of fixed) expect(scrollsSideways(still)).toBe(false);
  expect(roundTotal(1)).toHaveAccessibleName('Round 1 total, 0');
  expect(columns().props.keyboardShouldPersistTaps).toBe('handled');
  // Only the rounds answer a tap on the status bar.
  expect(columns().props.scrollsToTop).toBe(false);
});

// Jest can't run the native scroll, so this checks what it needs in order to work.
test('round numbers and round totals both follow the rounds', async () => {
  await open();

  for (const side of ['round-numbers', 'round-totals']) {
    // A height that changed with the rounds would let iOS undo the scroll offset.
    expect(screen.getByTestId(side)).toHaveStyle({ height: 0 });
    expect(screen.getByTestId(side)).toHaveStyle({ transform: [{ translateY: -0 }] });
  }
});

test('+ scrolls sideways to a new column off screen, and leaves the rounds alone', async () => {
  await open();
  await layOut();
  await press('Next', 'Next', 'Next', 'Next', 'Next', 'Next');
  // A new column changes the rounds' width, never their height.
  const roundsGrown = (width: number) => fireEvent(rounds(), 'contentSizeChange', width, rowTop(4));
  await roundsGrown(234);
  await fireEvent.scroll(rounds(), { nativeEvent: { contentOffset: { y: 0 } } });
  await grown(2);
  scrollTo.mockClear();

  await addColumns(2);
  await grown(4);
  expect(scrollTo).not.toHaveBeenCalled();

  await addColumns(1);
  await grown(5);
  expect(scrollTo.mock.calls).toEqual([scrolledAcross(60)]);
  // The rounds' width changed too, which must not bring the selected round back.
  await roundsGrown(294);
  await fireEvent(rounds(), 'layout', { nativeEvent: { layout: { height: HEIGHT, width: 294 } } });
  expect(scrollTo.mock.calls).toEqual([scrolledAcross(60)]);
  expect(cell(4, 1)).toBeSelected();

  await addColumns(1);
  await grown(6);
  expect(lastSideScroll()).toEqual(scrolledAcross(120));
});

test('Next scrolls sideways to the selected cell, and back when it wraps', async () => {
  await open();
  await addColumns(4);
  await grown(6);
  await fireEvent.scroll(columns(), { nativeEvent: { contentOffset: { x: 0 } } });
  scrollTo.mockClear();

  await press('Next', 'Next', 'Next');
  expect(sideScrolls()).toEqual([]);
  await press('Next');
  expect(lastSideScroll()).toEqual(scrolledAcross(60));
  await press('Next');
  expect(lastSideScroll()).toEqual(scrolledAcross(120));
  await press('Next');
  expect(lastSideScroll()).toEqual(scrolledAcross(0));
});

test('a Grid shown again scrolls sideways to the selected cell', async () => {
  await open();
  await addColumns(3);
  await press('Next', 'Next', 'Next', 'Next');
  await press('Tally', 'Grid');
  scrollTo.mockClear();

  await grown(5);

  expect(lastSideScroll()).toEqual(scrolledAcross(60));
});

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

// Press and hold.
async function hold(column: number) {
  await touchStart(nameButton(column));
  await fireEvent(nameButton(column), 'longPress');
}

async function name(column: number, text: string) {
  await editName(column);
  await typeName(column, text);
  await done(column);
}

test('holding a name asks, and Cancel keeps the column', async () => {
  const { alert, choose } = watchAlert();
  await open();
  await name(1, 'WB');
  await press('5', 'Next', '7');

  await hold(1);
  expect(alert.mock.lastCall?.slice(0, 2)).toEqual(['Remove WB?', 'Its numbers will be deleted.']);
  noNameField();
  await choose('Cancel');

  expect(nameButton(1)).toHaveAccessibleName('Column 1 name, WB');
  expect(button('Round 1, WB, 5')).toBeOnTheScreen();
  expectCell(1, 2, '7');
});

test('Remove drops the name and numbers, and updates the totals', async () => {
  const { alert, choose } = watchAlert();
  await open();
  await addColumns(1);
  await name(2, 'HPC');
  await press('5', 'Next', '7', 'Next', '9', 'Next', '1', 'Next', '2');

  await hold(2);
  expect(alert.mock.lastCall?.[0]).toBe('Remove HPC?');
  await choose('Remove');

  expect(screen.queryByText('HPC')).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Column 3 name/ })).not.toBeOnTheScreen();
  expectCell(1, 1, '5');
  expectCell(1, 2, '9');
  expectCell(2, 1, '1');
  expectCell(2, 2, 'blank');
  expect(roundTotal(1)).toHaveTextContent('14', { exact: true });
  expect(roundTotal(2)).toHaveTextContent('1', { exact: true });
  expect(grandTotal()).toHaveTextContent('15', { exact: true });
});

test('removing the selected last column selects the one before it', async () => {
  const { alert, choose } = watchAlert();
  await open();
  await press('5', 'Next', '7');

  await hold(2);
  expect(alert.mock.lastCall?.[0]).toBe('Remove Ex 2?');
  await choose('Remove');

  expect(cell(1, 1)).toBeSelected();
  await press('3');
  expectCell(1, 1, '3');
});

test('the only column cannot be removed, and holding it does not edit it', async () => {
  const { alert, choose } = watchAlert();
  await open();
  await hold(2);
  await choose('Remove');
  alert.mockClear();

  expect(nameButton(1).props.accessibilityHint).toBeUndefined();
  await hold(1);

  expect(alert).not.toHaveBeenCalled();
  noNameField();
  expect(nameButton(1)).toBeOnTheScreen();
});

// A finger on a name, through React Native's own press timing.
describe('vibrating while a name is held', () => {
  const { Light, Heavy } = Haptics.ImpactFeedbackStyle;
  let impact: jest.SpiedFunction<typeof Haptics.impactAsync>;

  // `renderRouter` turns on fake timers.
  beforeEach(() => {
    impact = jest.spyOn(Haptics, 'impactAsync').mockResolvedValue();
  });
  afterEach(() => impact.mockRestore());

  const vibrations = () => impact.mock.calls.map(([style]) => style);
  const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
  const finger = () => ({
    persist() {},
    currentTarget: { measure() {} },
    nativeEvent: { touches: [], changedTouches: [], pageX: 0, pageY: 0, timestamp: Date.now() },
  });

  test('a tap vibrates lightly once, and edits the name', async () => {
    const { alert } = watchAlert();
    alert.mockClear();
    await open();

    await userEvent.setup().press(nameButton(1));

    expect(vibrations()).toEqual([Light]);
    expect(nameField(1)).toBeOnTheScreen();
    expect(alert).not.toHaveBeenCalled();
  });

  test('holding vibrates lightly, then heavily as the confirm opens', async () => {
    const { alert } = watchAlert();
    alert.mockClear();
    await open();
    const times: number[] = [];
    impact.mockImplementation(async () => {
      times.push(Date.now());
    });
    const landed = Date.now();

    await userEvent.setup().longPress(nameButton(1), { duration: 800 });

    expect(vibrations()).toEqual([Light, Heavy]);
    expect(times.map((time) => time - landed)).toEqual([100, 500]);
    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert.mock.lastCall?.[0]).toBe('Remove Ex 1?');
    noNameField();
  });

  test('holding the only column vibrates once, and neither asks nor edits', async () => {
    const { alert, choose } = watchAlert();
    await open();
    await hold(2);
    await choose('Remove');
    alert.mockClear();
    impact.mockClear();

    await userEvent.setup().longPress(nameButton(1), { duration: 800 });

    expect(vibrations()).toEqual([Light]);
    expect(alert).not.toHaveBeenCalled();
    noNameField();
  });

  // What the sideways ScrollView does when a swipe starts on a name.
  test('a touch taken over by scrolling does not vibrate or ask', async () => {
    const { alert } = watchAlert();
    alert.mockClear();
    await open();
    const name = nameButton(1);

    await act(() => name.props.onResponderGrant(finger()));
    await wait(50);
    await act(() => name.props.onResponderTerminate(finger()));
    await wait(1000);

    expect(vibrations()).toEqual([]);
    expect(alert).not.toHaveBeenCalled();
    noNameField();
  });

  test('a phone that cannot vibrate still asks', async () => {
    const { alert } = watchAlert();
    alert.mockClear();
    impact.mockRejectedValue(new Error('no haptics'));
    await open();

    await userEvent.setup().longPress(nameButton(1), { duration: 800 });

    expect(alert).toHaveBeenCalledTimes(1);
  });
});

test('holding a name while another is typed keeps what was typed', async () => {
  const { choose } = watchAlert();
  await open();
  await editName(1);
  await typeName(1, 'WB ');

  await hold(2);
  await choose('Remove');

  noNameField();
  expect(nameButton(1)).toHaveAccessibleName('Column 1 name, WB');
});

test('going from 5 columns to 4 while scrolled sideways scrolls back to the start', async () => {
  const { choose } = watchAlert();
  await open();
  await addColumns(3);
  await grown(5);
  await fireEvent.scroll(columns(), { nativeEvent: { contentOffset: { x: 60 } } });
  scrollTo.mockClear();

  await hold(3);
  await choose('Remove');
  await grown(4);

  expect(sideScrolls()).toEqual([scrolledAcross(0)]);
});

// The selection is in column 1 or 7, and the columns are scrolled to the other end.
test.each([
  ['an earlier column', 0, 6, 2, []],
  ['a later column', 0, 0, 6, []],
  ['the selected column', 120, 0, 1, []],
  ['a column while at the far end', 180, 6, 3, [scrolledAcross(120)]],
])('removing %s does not scroll to the selection', async (_, x, nexts, column, scrolls) => {
  const { choose } = watchAlert();
  await open();
  await layOut();
  await addColumns(5);
  await grown(7);
  for (let i = 0; i < nexts; i += 1) await tap('Next');
  await fireEvent.scroll(columns(), { nativeEvent: { contentOffset: { x } } });
  scrollTo.mockClear();

  await hold(column);
  await choose('Remove');
  await grown(6);

  expect(scrollTo.mock.calls).toEqual(scrolls);
});

test('after a removal, Next scrolls to the selection again', async () => {
  const { choose } = watchAlert();
  await open();
  await addColumns(5);
  await grown(7);
  await hold(7);
  await choose('Remove');
  await grown(6);
  scrollTo.mockClear();

  await press('Next', 'Next', 'Next', 'Next');

  expect(sideScrolls()).toEqual([scrolledAcross(60)]);
});

test('removing the selected column leaves the rounds where they were scrolled', async () => {
  const { choose } = watchAlert();
  await open();
  await layOut();
  await addColumns(1);
  // Twelve cells on: round 5, first column.
  for (let i = 0; i < 12; i += 1) await tap('Next');
  await fireEvent.scroll(rounds(), { nativeEvent: { contentOffset: { y: 0 } } });
  scrollTo.mockClear();

  await hold(1);
  await choose('Remove');

  expect(scrollTo).not.toHaveBeenCalled();
});

// Closes the app and opens it again. Only what was saved is left.
async function reopen() {
  await screen.unmount();
  await renderRouter('./src/app', { initialUrl: '/counter' });
}

test('names, numbers, the selection and the mode are back after closing the app', async () => {
  await open();
  await name(1, 'WB');
  await press('5', 'Next', '7', 'Next', '1');

  await reopen();

  expect(button('Grid')).toBeSelected();
  expect(button('Round 1, WB, 5')).toBeOnTheScreen();
  expectCell(1, 2, '7');
  expect(button('Round 2, WB, 1')).toBeSelected();
  // Still appending, as before closing.
  await press('2');
  expect(button('Round 2, WB, 12')).toBeOnTheScreen();
});

test('it reopens in Tally when that was used last', async () => {
  await open();
  await press('4', 'Tally');

  await reopen();

  expect(button('Tally')).toBeSelected();
  await press('Grid');
  expectCell(1, 1, '4');
});

test('a name still being typed is kept, trimmed', async () => {
  await open();
  await editName(1);
  await typeName(1, ' HPC ');

  await reopen();

  noNameField();
  expect(nameButton(1)).toHaveAccessibleName('Column 1 name, HPC');
});

test('Reset, added columns and removed columns are kept', async () => {
  const { choose } = watchAlert();
  await open();
  await addColumns(2);
  await name(2, 'WB');
  await press('5');
  await hold(1);
  await choose('Remove');
  await touch(button('Reset'));
  await touch(button('Tap to confirm'));

  await reopen();

  expect(nameButton(1)).toHaveAccessibleName('Column 1 name, WB');
  expect(nameButton(3)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Column 4 name/ })).not.toBeOnTheScreen();
  expect(grandTotal()).toHaveTextContent('0', { exact: true });
});

test('a key pressed as Tally is tapped is saved', async () => {
  await open();
  const keys = [button('3'), button('Tally')];
  await act(() => {
    for (const key of keys) key.props.onClick({ stopPropagation() {} });
  });

  await reopen();
  await press('Grid');

  expectCell(1, 1, '3');
});

test('a far selection is scrolled to after closing the app', async () => {
  await open();
  await addColumns(4);
  // Round 5, column 6.
  await press(...Array<string>(29).fill('Next'));
  scrollTo.mockClear();

  await reopen();
  await layOut();
  await fireEvent(rounds(), 'contentSizeChange', 354, rowTop(6));
  await grown(6);

  expect(cell(5, 6)).toBeSelected();
  expect(scrollTo.mock.calls).toContainEqual(scrolledTo(atBottom(5)));
  expect(lastSideScroll()).toEqual(scrolledAcross(120));
});

test('unreadable saved data gives a new grid, and is left until a change', async () => {
  Storage.setItemSync('counter.grid', '{oops');

  await open();

  expectCell(1, 1, 'blank');
  expect(cell(1, 1)).toBeSelected();
  expect(Storage.getItemSync('counter.grid')).toBe('{oops');
});

test('a failed read does not overwrite the saved grid', async () => {
  await open();
  await press('8');
  const before = Storage.getItemSync('counter.grid');
  const read = Storage.getItemSync.bind(Storage);
  // Both tries of the next load, and only the grid's.
  const spy = jest.spyOn(Storage, 'getItemSync').mockImplementation((key) => {
    if (key === 'counter.grid') throw new Error('storage is busy');
    return read(key);
  });
  const write = jest.spyOn(Storage, 'setItemSync');

  await reopen();

  expectCell(1, 1, 'blank');
  expect(write).not.toHaveBeenCalled();
  spy.mockRestore();
  expect(Storage.getItemSync('counter.grid')).toBe(before);
  await reopen();
  expectCell(1, 1, '8');
});

const roundNumber = (round: number) => screen.getByLabelText(`Round ${round}`);

async function holdRound(round: number) {
  await touchStart(roundNumber(round));
  await fireEvent(roundNumber(round), 'longPress');
}

// Three rounds: 1 2 / 3 4 / 5, with the last cell of round 3 selected and blank.
async function openThreeRounds() {
  await open();
  await press('1', 'Next', '2', 'Next', '3', 'Next', '4', 'Next', '5', 'Next');
}

test('holding a round number asks, and Cancel keeps the round', async () => {
  const { alert, choose } = watchAlert();
  await openThreeRounds();

  await holdRound(2);
  expect(alert.mock.lastCall?.slice(0, 2)).toEqual([
    'Remove round 2?',
    'Its numbers will be deleted.',
  ]);
  await choose('Cancel');

  expectCell(2, 1, '3');
  expectCell(3, 1, '5');
  expect(grandTotal()).toHaveTextContent('15', { exact: true });
});

test('removing a round renumbers the later ones and updates the totals', async () => {
  const { choose } = watchAlert();
  await openThreeRounds();

  await holdRound(2);
  await choose('Remove');

  expectCell(1, 1, '1');
  expectCell(2, 1, '5');
  expect(screen.queryByLabelText('Round 3')).not.toBeOnTheScreen();
  expect(roundTotal(2)).toHaveTextContent('5', { exact: true });
  expect(columnTotal(1)).toHaveTextContent('6', { exact: true });
  expect(columnTotal(2)).toHaveTextContent('2', { exact: true });
  expect(grandTotal()).toHaveTextContent('8', { exact: true });
  // The same cell, now in round 2.
  expect(cell(2, 2)).toBeSelected();
  await press('9');
  expectCell(2, 2, '9');
});

test('Next adds a round again after one is removed, and the removal is kept', async () => {
  const { choose } = watchAlert();
  await openThreeRounds();
  await holdRound(1);
  await choose('Remove');

  await press('Next');
  expectCell(3, 1, 'blank');
  await reopen();

  expectCell(1, 1, '3');
  expectCell(2, 1, '5');
  expectCell(3, 1, 'blank');
});

test('the only round cannot be removed', async () => {
  const { alert } = watchAlert();
  alert.mockClear();
  await open();

  expect(roundNumber(1).props.accessibilityHint).toBeUndefined();
  expect(screen.queryByRole('button', { name: 'Round 1' })).not.toBeOnTheScreen();
  await holdRound(1);

  expect(alert).not.toHaveBeenCalled();
});

// Six rounds, scrolled to the bottom, with a cell in round 1 selected.
async function openScrolledDown() {
  await open();
  await layOut();
  await press(...Array<string>(10).fill('Next'));
  await fireEvent(rounds(), 'contentSizeChange', 300, rowTop(7));
  await tap('Round 1, Ex 1, blank');
  await fireEvent.scroll(rounds(), { nativeEvent: { contentOffset: { y: atBottom(6) } } });
  scrollTo.mockClear();
}

test('removing a round does not scroll back to the selection', async () => {
  const { choose } = watchAlert();
  await openScrolledDown();

  await holdRound(5);
  await choose('Remove');
  expect(scrollTo).not.toHaveBeenCalled();
  // The native size arrives later: stay as far down as the shorter content allows.
  await fireEvent(rounds(), 'contentSizeChange', 300, rowTop(6));

  expect(scrollTo.mock.calls).toEqual([scrolledTo(rowTop(6) - HEIGHT)]);
});

describe('holding a round number', () => {
  const { Light, Heavy } = Haptics.ImpactFeedbackStyle;
  let impact: jest.SpiedFunction<typeof Haptics.impactAsync>;

  beforeEach(() => {
    impact = jest.spyOn(Haptics, 'impactAsync').mockResolvedValue();
  });
  afterEach(() => impact.mockRestore());

  const vibrations = () => impact.mock.calls.map(([style]) => style);
  const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

  test('vibrates lightly, then heavily as the confirm opens', async () => {
    const { alert } = watchAlert();
    alert.mockClear();
    await openThreeRounds();
    impact.mockClear();

    await userEvent.setup().longPress(roundNumber(2), { duration: 800 });

    expect(vibrations()).toEqual([Light, Heavy]);
    expect(alert.mock.lastCall?.[0]).toBe('Remove round 2?');
  });

  test('on the only round vibrates once', async () => {
    await open();

    await userEvent.setup().longPress(roundNumber(1), { duration: 800 });

    expect(vibrations()).toEqual([Light]);
  });

  // After a programmatic scroll the measured position is where the number was before it.
  test('still asks when the measured position is stale and the finger stirs', async () => {
    const { alert } = watchAlert();
    alert.mockClear();
    await openThreeRounds();
    const finger = (pageY: number) => ({
      persist() {},
      currentTarget: {
        measure(done: (...box: number[]) => void) {
          done(0, 0, 50, 48, 0, 700);
        },
      },
      nativeEvent: { touches: [], changedTouches: [], pageX: 10, pageY, timestamp: Date.now() },
    });
    const number = roundNumber(2);

    await act(() => number.props.onResponderGrant(finger(300)));
    await wait(150);
    await act(() => number.props.onResponderMove(finger(302)));
    await wait(500);

    expect(alert).toHaveBeenCalledTimes(1);
  });
});
