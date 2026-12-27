import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';
import { AccessibilityInfo, Dimensions, StyleSheet, type ViewStyle } from 'react-native';

import { colors } from '../../ui/theme';
import { PLATES, type Plate } from './plateMath';

const button = (name: string) => screen.getByRole('button', { name });
const add = (plate: Plate) => fireEvent.press(button(`Add ${plate} lb plate`));
const remove = (plate: Plate) => fireEvent.press(button(`Remove ${plate} lb plate`));
const total = () => screen.getByTestId('total');
const card = (plate: Plate) => within(screen.getByTestId(`plate-${plate}`));

// Taps that all land before the screen renders again.
const tapFast = (name: string, times: number) => {
  const { onClick } = button(name).props;
  return act(() => {
    for (let tap = 0; tap < times; tap++) onClick({ stopPropagation() {} });
  });
};

const open = () => renderRouter('./src/app', { initialUrl: '/plates' });
const chooseBar = (bar: 45 | 35) => fireEvent.press(button(`${bar} bar`));
const box = () => screen.getByLabelText('Target weight in pounds');
const message = () => screen.getByTestId('message');

// One change for each keystroke, as the keyboard would send them.
async function type(...texts: string[]) {
  for (const text of texts) await fireEvent.changeText(box(), text);
}

function expectCounts(counts: Partial<Record<Plate, number>>) {
  for (const plate of PLATES) {
    expect(card(plate).getByText(`${counts[plate] ?? 0} per side`)).toBeOnTheScreen();
  }
}

function expectSelected(bar: 45 | 35) {
  const other = bar === 45 ? 35 : 45;
  expect(button(`${bar} bar`)).toBeSelected();
  expect(button(`${bar} bar`)).toHaveStyle({ backgroundColor: colors.accent });
  expect(button(`${other} bar`)).not.toBeSelected();
  expect(button(`${other} bar`)).not.toHaveStyle({ backgroundColor: colors.accent });
}

// Plate weights on one end of the diagram, left to right.
const end = (side: 'left' | 'right') =>
  within(screen.getByTestId(`barbell-${side}`))
    .queryAllByText(/./)
    .map((label) => label.props.children);
const barbell = (name: string) => screen.getByRole('image', { name });
const scale = () => {
  const { style } = screen.getByTestId('barbell-row').props;
  return StyleSheet.flatten<ViewStyle>(style)?.transform;
};

// The preset's mock: it keeps its calls from one test to the next unless cleared.
const announce = jest.mocked(AccessibilityInfo.announceForAccessibilityWithOptions);
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
// The pause before VoiceOver reads the message.
const DELAY = 1000;
const expectAnnounced = (text: string) => {
  expect(announce.mock.calls).toEqual([[text, { queue: true }]]);
  announce.mockClear();
};

// The saved bar must not carry over to the next test.
beforeEach(() => {
  Storage.clearSync();
  announce.mockClear();
  // A 390 pt iPhone.
  Dimensions.set({ window: { width: 390, height: 844, scale: 3, fontScale: 1 } });
});
afterEach(() => jest.restoreAllMocks());

test('starts at the empty 45 lb bar with a card for each plate', async () => {
  await open();

  expect(total()).toHaveTextContent('45 lb');
  for (const plate of PLATES) {
    expect(card(plate).getByText('0 per side')).toBeOnTheScreen();
    expect(button(`Add ${plate} lb plate`)).toBeEnabled();
    expect(button(`Remove ${plate} lb plate`)).toBeDisabled();
  }
  expect(screen.queryByText(/Taps:/)).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Main' })).not.toBeOnTheScreen();
});

test('adding and removing plates updates the count and the total', async () => {
  await open();

  await add(45);
  await add(45);

  expect(total()).toHaveTextContent('225 lb');
  expect(card(45).getByText('2 per side')).toBeOnTheScreen();
  expect(card(35).getByText('0 per side')).toBeOnTheScreen();

  await add(2.5);

  expect(total()).toHaveTextContent('230 lb');

  await remove(2.5);
  await remove(45);

  expect(total()).toHaveTextContent('135 lb');
  expect(card(45).getByText('1 per side')).toBeOnTheScreen();
  expect(card(2.5).getByText('0 per side')).toBeOnTheScreen();
});

test('a count stays between 0 and 10', async () => {
  await open();

  await remove(10);

  expect(total()).toHaveTextContent('45 lb');
  expect(card(10).getByText('0 per side')).toBeOnTheScreen();

  for (let tap = 0; tap < 11; tap++) await add(10);

  expect(total()).toHaveTextContent('245 lb');
  expect(card(10).getByText('10 per side')).toBeOnTheScreen();
  expect(button('Add 10 lb plate')).toBeDisabled();
});

test('fast taps are all counted, and still stop at 10', async () => {
  await open();

  await tapFast('Add 45 lb plate', 12);

  expect(total()).toHaveTextContent('945 lb');

  await tapFast('Remove 45 lb plate', 3);

  expect(total()).toHaveTextContent('675 lb');
});

test('VoiceOver reads a plate and its count together', async () => {
  await open();

  await add(45);

  expect(screen.getByLabelText('45 lb plate, 1 per side')).toBeOnTheScreen();
});

test('Clear returns to the empty bar', async () => {
  await open();
  await add(55);
  await add(5);

  await fireEvent.press(button('Clear'));

  expect(total()).toHaveTextContent('45 lb');
  for (const plate of PLATES) {
    expect(card(plate).getByText('0 per side')).toBeOnTheScreen();
  }
});

test('switching bars keeps the plates and updates the total', async () => {
  await open();
  expectSelected(45);
  await add(45);
  await add(45);

  await chooseBar(35);

  expectSelected(35);
  expect(total()).toHaveTextContent('215 lb');
  expect(card(45).getByText('2 per side')).toBeOnTheScreen();

  await chooseBar(45);

  expectSelected(45);
  expect(total()).toHaveTextContent('225 lb');
});

test('Clear keeps the chosen bar', async () => {
  await open();
  await chooseBar(35);
  await add(10);

  await fireEvent.press(button('Clear'));

  expect(total()).toHaveTextContent('35 lb');
  expectSelected(35);
});

test('the bar is remembered when the screen is opened again, the plates are not', async () => {
  const app = await open();
  await chooseBar(35);
  await add(45);

  await app.unmount();
  await open();

  expectSelected(35);
  expect(total()).toHaveTextContent('35 lb');
  for (const plate of PLATES) {
    expect(card(plate).getByText('0 per side')).toBeOnTheScreen();
  }
});

test('the bar still changes when it cannot be saved', async () => {
  jest.spyOn(Storage, 'setItemSync').mockImplementation(() => {
    throw new Error('storage is broken');
  });
  await open();

  await chooseBar(35);

  expectSelected(35);
  expect(total()).toHaveTextContent('35 lb');
});

test('typing a target loads the plates, replacing what was there', async () => {
  await open();
  await add(10);

  await type('2', '22', '225');

  expect(total()).toHaveTextContent('225 lb');
  expectCounts({ 45: 2 });
  expect(message()).toHaveTextContent('');

  await type('1', '18', '185');

  expect(total()).toHaveTextContent('185 lb');
  expectCounts({ 45: 1, 25: 1 });
});

test('says when the closest weight below is loaded', async () => {
  await open();

  await type('227');

  expect(total()).toHaveTextContent('225 lb');
  expect(message()).toHaveTextContent('Closest below: 225 lb');
});

test('says when the target is below the bar, naming the bar', async () => {
  await open();
  await add(45);

  await type('4', '40');

  expect(total()).toHaveTextContent('45 lb');
  expect(message()).toHaveTextContent('Below the 45 lb bar');

  await chooseBar(35);

  expect(total()).toHaveTextContent('40 lb');
  expectCounts({ 2.5: 1 });
  expect(message()).toHaveTextContent('');
});

test('says when the target is more than the bar can hold', async () => {
  await open();

  await type('100', '1001');

  expect(total()).toHaveTextContent('45 lb');
  expectCounts({});
  expect(message()).toHaveTextContent('More than the bar can hold');
});

test('backspacing the target to empty keeps the plates', async () => {
  await open();
  await type('2', '22', '225');

  for (const text of ['22', '2', '']) {
    await type(text);

    expect(box()).toHaveDisplayValue(text);
    expect(total()).toHaveTextContent('225 lb');
    expectCounts({ 45: 2 });
    expect(message()).toHaveTextContent('');
  }
});

test('a second decimal place is not accepted', async () => {
  await open();

  await type('227.5', '227.55');

  expect(box()).toHaveDisplayValue('227.5');
  expect(total()).toHaveTextContent('225 lb');
});

test('switching bars recalculates when there is a target', async () => {
  await open();
  await type('227');

  await chooseBar(35);

  expect(total()).toHaveTextContent('225 lb');
  expectCounts({ 45: 2, 5: 1 });
  expect(message()).toHaveTextContent('Closest below: 225 lb');
  expect(box()).toHaveDisplayValue('227');
});

test('+ and − adjust the load and empty the target box', async () => {
  await open();
  await type('227');

  await add(10);

  expect(box()).toHaveDisplayValue('');
  expect(message()).toHaveTextContent('');
  expect(total()).toHaveTextContent('245 lb');

  await type('227');
  await remove(45);

  expect(box()).toHaveDisplayValue('');
  expect(total()).toHaveTextContent('135 lb');

  await chooseBar(35);

  expect(total()).toHaveTextContent('125 lb');
  expectCounts({ 45: 1 });
});

test('Clear also empties the target', async () => {
  await open();
  await type('227');

  await fireEvent.press(button('Clear'));

  expect(box()).toHaveDisplayValue('');
  expect(message()).toHaveTextContent('');
  expect(total()).toHaveTextContent('45 lb');
  expectCounts({});
});

// Only the settings can be checked: there is no real keyboard in tests.
test('the keyboard closes on a drag or a tap on empty space', async () => {
  await open();

  const scroll = screen.getByTestId('plates-scroll');
  expect(scroll).toHaveProp('keyboardShouldPersistTaps', 'handled');
  expect(scroll).toHaveProp('keyboardDismissMode', 'on-drag');
  expect(box()).toHaveProp('keyboardType', 'decimal-pad');
});

test('a typed target uses the chosen bar', async () => {
  await open();
  await chooseBar(35);

  await type('1', '13', '135');

  expect(total()).toHaveTextContent('135 lb');
  expectCounts({ 45: 1, 5: 1 });
  expect(message()).toHaveTextContent('');
});

test('erasing a heavy target keeps its plates', async () => {
  await open();
  await type('4', '49', '495');

  await type('49', '4', '');

  expect(total()).toHaveTextContent('495 lb');
  expectCounts({ 45: 5 });
});

test('the diagram starts as an empty bar', async () => {
  await open();

  expect(barbell('Barbell, no plates')).toBeOnTheScreen();
  expect(end('left')).toEqual([]);
  expect(end('right')).toEqual([]);
});

test('plates show on both ends, mirrored, heaviest nearest the middle', async () => {
  await open();

  await add(25);
  await add(45);

  expect(end('left')).toEqual([25, 45]);
  expect(end('right')).toEqual([45, 25]);
  expect(barbell('Barbell, each side: 45, 25')).toBeOnTheScreen();

  // Each end, part by part, with the collar on the shaft side.
  const parts = (side: 'left' | 'right') =>
    screen
      .getByTestId(`barbell-${side}`)
      .children.map((part) => (typeof part === 'string' ? part : part.props.testID));
  expect(parts('left')).toEqual(['sleeve', 'plate', 'plate', 'collar']);
  expect(parts('right')).toEqual(['collar', 'plate', 'plate', 'sleeve']);
  const [twentyFive, fortyFive] = within(screen.getByTestId('barbell-left')).getAllByTestId(
    'plate',
  );
  expect(twentyFive).toHaveStyle({ height: 68 });
  expect(fortyFive).toHaveStyle({ height: 92 });
});

test('the shaft keeps its length, and only a load too wide is scaled', async () => {
  await open();
  const shaft = () => screen.getByTestId('shaft');
  const expectWidths = (row: number, sleeve: number) => {
    expect(screen.getByTestId('barbell-row')).toHaveStyle({ width: row });
    const sleeves = screen.getAllByTestId('sleeve');
    expect(sleeves).toHaveLength(2);
    for (const end of sleeves) expect(end).toHaveStyle({ width: sleeve });
  };
  expect(shaft()).toHaveStyle({ width: 120 });

  await type('315');

  expect(shaft()).toHaveStyle({ width: 120 });
  expect(scale()).toEqual([{ scale: 1 }]);
  expectWidths(350, 26);

  await type('495');

  expect(shaft()).toHaveStyle({ width: 120 });
  expect(scale()).toEqual([{ scale: 350 / 434 }]);
  expectWidths(434, 18);
});

test('the diagram follows a typed target and Clear', async () => {
  await open();

  await type('225');

  expect(end('right')).toEqual([45, 45]);

  await fireEvent.press(button('Clear'));

  expect(end('right')).toEqual([]);
});

test('VoiceOver reads the message once typing pauses, not at each keystroke', async () => {
  await open();

  // "2" and "22" are below the bar, but typing goes on before the pause is over.
  for (const text of ['2', '22', '227']) {
    await type(text);
    await wait(DELAY - 1);
  }

  expect(announce).not.toHaveBeenCalled();

  await wait(1);

  expectAnnounced('Closest below: 225 lb');

  await wait(DELAY * 3);

  expect(announce).not.toHaveBeenCalled();
});

test('VoiceOver reads each kind of message', async () => {
  await open();

  await type('1001');
  await wait(DELAY);

  expectAnnounced('More than the bar can hold');

  await type('30');
  await wait(DELAY);

  expectAnnounced('Below the 45 lb bar');
});

test('nothing is announced when there is no message', async () => {
  await open();

  await type('2', '22', '225');
  await wait(DELAY * 3);

  expect(announce).not.toHaveBeenCalled();
});

test.each([
  ['Clear', () => fireEvent.press(button('Clear'))],
  ['adding a plate', () => add(10)],
  ['removing a plate', () => remove(45)],
  ['erasing the target', () => type('')],
])('%s before the pause is over cancels the announcement', async (_, change) => {
  await open();
  await type('227');
  await wait(DELAY - 1);

  await change();
  await wait(DELAY * 3);

  expect(announce).not.toHaveBeenCalled();
});

test('VoiceOver reads the message that a bar change brings', async () => {
  await open();
  await type('40');
  await wait(DELAY);
  announce.mockClear();
  await type('227');
  await chooseBar(35);
  await wait(DELAY);

  expectAnnounced('Closest below: 225 lb');
});

test('nothing is announced after leaving the tab', async () => {
  await open();
  await type('1001');
  await wait(DELAY - 1);

  await fireEvent.press(screen.getByRole('button', { name: /Counter/ }));
  expect(screen).toHavePathname('/counter');
  await wait(DELAY);

  expect(announce).not.toHaveBeenCalled();
});
