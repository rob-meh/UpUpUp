import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';
import { ScrollView } from 'react-native';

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
});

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
