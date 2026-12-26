import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { Chip } from './Chip';

jest.mock('expo-haptics', () => ({ impactAsync: jest.fn() }));

const chip = () => screen.getByRole('button', { name: 'Weight' });

test('tapping a chip calls onPress without vibrating', async () => {
  const onPress = jest.fn();
  await render(<Chip label="Weight" selected={false} onPress={onPress} />);

  await fireEvent.press(chip());

  expect(onPress).toHaveBeenCalledTimes(1);
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
  expect(chip()).not.toBeSelected();
});

test('a selected chip is announced as selected', async () => {
  await render(<Chip label="Weight" selected onPress={() => {}} />);

  expect(chip()).toBeSelected();
});

test.each([false, true])('a disabled chip (selected: %s) ignores taps', async (selected) => {
  const onPress = jest.fn();
  await render(<Chip label="Weight" selected={selected} onPress={onPress} disabled />);

  await fireEvent.press(chip());

  expect(onPress).not.toHaveBeenCalled();
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
  expect(chip()).toBeDisabled();
  expect(chip().props.accessibilityState.selected).toBe(selected);
});
