import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';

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

function expectSelected(bar: 45 | 35) {
  const other = bar === 45 ? 35 : 45;
  expect(button(`${bar} bar`)).toBeSelected();
  expect(button(`${bar} bar`)).toHaveStyle({ backgroundColor: colors.accent });
  expect(button(`${other} bar`)).not.toBeSelected();
  expect(button(`${other} bar`)).not.toHaveStyle({ backgroundColor: colors.accent });
}

// The saved bar must not carry over to the next test.
beforeEach(() => Storage.clearSync());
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
