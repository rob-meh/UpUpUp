import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { AccessibilityInfo, Animated } from 'react-native';

import { MainButton, SecondaryButton } from './Button';
import { sizes } from './theme';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Heavy: 'heavy' },
}));

const button = () => screen.getByRole('button', { name: 'Save' });

// The calls so far, such as ['heavy'] after one heavy vibration.
const vibrations = () => jest.mocked(Haptics.impactAsync).mock.calls.flat();
const face = () => screen.getByTestId('key-face');
const shade = () => screen.getByTestId('key-shade');
// Lets the key finish moving.
const settle = () => act(() => jest.advanceTimersByTime(1000));
const down = { transform: [{ translateY: sizes.mainButton.travel }] };
const up = { transform: [{ translateY: 0 }] };

// Jest has no native side to run an animation on, so the key's run in JavaScript here.
const timing = Animated.timing;
jest
  .spyOn(Animated, 'timing')
  .mockImplementation((value, config) => timing(value, { ...config, useNativeDriver: false }));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

test('a press without a touch, as VoiceOver sends it, vibrates once and calls onPress', async () => {
  const onPress = jest.fn();
  await render(<MainButton label="Save" onPress={onPress} />);

  await fireEvent.press(button());

  expect(onPress).toHaveBeenCalledTimes(1);
  expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Heavy);
  expect(vibrations()).toEqual(['heavy']);
  expect(button()).toBeEnabled();
  expect(button()).not.toHaveStyle({ opacity: sizes.disabledOpacity });
});

test('the key drops and vibrates on touch-down, and not again on release', async () => {
  const onPress = jest.fn();
  await render(<MainButton label="Save" onPress={onPress} />);

  await fireEvent(button(), 'pressIn');
  await settle();

  expect(face()).toHaveStyle(down);
  expect(vibrations()).toEqual(['heavy']);
  expect(onPress).not.toHaveBeenCalled();

  await fireEvent.press(button());
  await settle();

  expect(face()).toHaveStyle(up);
  expect(vibrations()).toEqual(['heavy']);
  expect(onPress).toHaveBeenCalledTimes(1);

  // The touch is over, so a press from VoiceOver now vibrates on its own.
  await fireEvent.press(button());

  expect(vibrations()).toEqual(['heavy', 'heavy']);
});

test('a tap quicker than the way down still shows the key down', async () => {
  await render(<MainButton label="Save" onPress={jest.fn()} />);

  // No time passes between the two, on Jest's fake clock.
  await fireEvent(button(), 'pressIn');
  await fireEvent.press(button());

  expect(face()).toHaveStyle(down);

  await settle();

  expect(face()).toHaveStyle(up);
});

// React Native's order for a press held 130 ms or longer.
test('a long press that ends with pressOut before press vibrates once', async () => {
  const onPress = jest.fn();
  await render(<MainButton label="Save" onPress={onPress} />);

  await fireEvent(button(), 'pressIn');
  await settle();
  await fireEvent(button(), 'pressOut');
  await fireEvent.press(button());

  expect(vibrations()).toEqual(['heavy']);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('fast taps all count, and the key does not stay down', async () => {
  const onPress = jest.fn();
  await render(<MainButton label="Save" onPress={onPress} />);

  for (let tap = 0; tap < 20; tap++) {
    // No pressOut: React Native drops it when the next tap comes quickly.
    await fireEvent(button(), 'pressIn');
    await fireEvent.press(button());
  }
  await settle();

  expect(onPress).toHaveBeenCalledTimes(20);
  expect(vibrations()).toHaveLength(20);
  expect(face()).toHaveStyle(up);
});

test('a finger that slides off raises the key without calling onPress', async () => {
  const onPress = jest.fn();
  await render(<MainButton label="Save" onPress={onPress} />);

  await fireEvent(button(), 'pressIn');
  await settle();
  expect(face()).toHaveStyle(down);

  await fireEvent(button(), 'pressOut');
  await settle();

  expect(face()).toHaveStyle(up);
  expect(onPress).not.toHaveBeenCalled();
});

test('with Reduce Motion on, the key still travels down', async () => {
  const setting = jest.mocked(AccessibilityInfo.isReduceMotionEnabled);
  setting.mockResolvedValueOnce(true);
  await render(<MainButton label="Save" onPress={jest.fn()} />);

  await fireEvent(button(), 'pressIn');
  await settle();

  expect(face()).toHaveStyle(down);
  expect(shade()).toHaveStyle({ opacity: 0.14 });
  expect(setting).not.toHaveBeenCalled();
});

test('a disabled main button does not move or vibrate on touch-down', async () => {
  await render(<MainButton label="Save" onPress={jest.fn()} disabled />);

  await fireEvent(button(), 'pressIn');
  await settle();

  expect(face()).toHaveStyle(up);
  expect(vibrations()).toEqual([]);
});

test('the main button works when the phone cannot vibrate', async () => {
  jest.mocked(Haptics.impactAsync).mockRejectedValueOnce(new Error('no haptics'));
  const onPress = jest.fn();
  await render(<MainButton label="Save" onPress={onPress} />);

  await fireEvent.press(button());

  expect(onPress).toHaveBeenCalledTimes(1);
});

test('the compact button is low, and its label does not scale', async () => {
  await render(<MainButton label="Save" onPress={jest.fn()} compact />);

  expect(button()).toHaveStyle({ height: sizes.compactButton.height });
  expect(face()).toHaveStyle({ paddingVertical: 0 });
  expect(screen.getByText('Save')).toHaveProp('allowFontScaling', false);
});

test('the compact secondary button is as low, and its label does not scale', async () => {
  await render(<SecondaryButton label="Save" onPress={jest.fn()} compact />);

  expect(button()).toHaveStyle({
    height: sizes.compactButton.height,
    paddingHorizontal: sizes.compactButton.secondary.paddingHorizontal,
  });
  expect(screen.getByText('Save')).toHaveProp('allowFontScaling', false);
  expect(screen.getByText('Save')).toHaveProp('numberOfLines', 2);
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
