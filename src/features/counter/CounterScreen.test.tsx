import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { sizes } from '../../ui/theme';

const open = () => renderRouter('./src/app', { initialUrl: '/counter' });
const button = (name: string) => screen.getByRole('button', { name });
const chip = (step: string) => button(`Add ${step} per tap`);
const tab = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });
const count = () => screen.getByTestId('tally-count');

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
