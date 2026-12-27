import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import { PLATES, type Plate } from './plateMath';

const button = (name: string) => screen.getByRole('button', { name });
const add = (plate: Plate) => fireEvent.press(button(`Add ${plate} lb plate`));
const remove = (plate: Plate) => fireEvent.press(button(`Remove ${plate} lb plate`));
const total = () => screen.getByTestId('total');
const card = (plate: Plate) => within(screen.getByTestId(`plate-${plate}`));

const open = () => renderRouter('./src/app', { initialUrl: '/plates' });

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
