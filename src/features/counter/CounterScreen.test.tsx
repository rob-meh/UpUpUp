import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

const open = () => renderRouter('./src/app', { initialUrl: '/counter' });
const button = (name: string) => screen.getByRole('button', { name });
const tab = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });
const count = () => screen.getByTestId('tally-count');

test('starts at 0, adding 1', async () => {
  await open();

  expect(count()).toHaveTextContent('0');
  expect(button('+1')).toBeOnTheScreen();
  expect(button('1')).toBeSelected();
  for (const step of ['5', '10', '25']) {
    expect(button(step)).not.toBeSelected();
  }
});

test('the big button shows and adds the chosen step', async () => {
  await open();

  await fireEvent.press(button('+1'));
  await fireEvent.press(button('25'));

  expect(button('25')).toBeSelected();
  expect(button('1')).not.toBeSelected();
  expect(count()).toHaveTextContent('1');

  await fireEvent.press(button('+25'));

  expect(count()).toHaveTextContent('26');
});

test('counts every one of many taps', async () => {
  await open();
  await fireEvent.press(button('25'));

  for (let taps = 0; taps < 40; taps++) {
    await fireEvent.press(button('+25'));
  }

  expect(count()).toHaveTextContent('1000');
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
