import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { MainButton, SecondaryButton } from './Button';
import { sizes } from './theme';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
}));

const button = () => screen.getByRole('button', { name: 'Save' });

beforeEach(() => jest.clearAllMocks());

test('tapping the main button vibrates lightly and calls onPress', async () => {
  const onPress = jest.fn();
  await render(<MainButton label="Save" onPress={onPress} />);

  await fireEvent.press(button());

  expect(onPress).toHaveBeenCalledTimes(1);
  expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  expect(button()).toBeEnabled();
  expect(button()).not.toHaveStyle({ opacity: sizes.disabledOpacity });
});

test('the main button works when the phone cannot vibrate', async () => {
  jest.mocked(Haptics.impactAsync).mockRejectedValueOnce(new Error('no haptics'));
  const onPress = jest.fn();
  await render(<MainButton label="Save" onPress={onPress} />);

  await fireEvent.press(button());

  expect(onPress).toHaveBeenCalledTimes(1);
});

test('tapping the secondary button calls onPress without vibrating', async () => {
  const onPress = jest.fn();
  await render(<SecondaryButton label="Save" onPress={onPress} />);

  await fireEvent.press(button());

  expect(onPress).toHaveBeenCalledTimes(1);
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
});

test.each([
  ['main', MainButton],
  ['secondary', SecondaryButton],
])('a disabled %s button ignores taps and is announced', async (_, Component) => {
  const onPress = jest.fn();
  await render(<Component label="Save" onPress={onPress} disabled />);

  await fireEvent.press(button());

  expect(onPress).not.toHaveBeenCalled();
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
  expect(button()).toBeDisabled();
  expect(button()).toHaveStyle({ opacity: sizes.disabledOpacity });
});
