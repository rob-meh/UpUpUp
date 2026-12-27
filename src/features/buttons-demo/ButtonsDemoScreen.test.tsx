import * as Haptics from 'expo-haptics';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

const open = () => renderRouter('./src/app', { initialUrl: '/buttons' });

afterEach(() => jest.restoreAllMocks());

test.each([
  ['Today', 'flat', [], ['light']],
  ['1. Raised key', 'raised', ['medium'], []],
  ['2. Rubber', 'rubber', ['soft'], []],
  ['3. Clicker', 'clicker', ['rigid'], ['light']],
  ['4. Light pad', 'pad', ['heavy'], []],
])('%s counts every fast tap and vibrates', async (name, look, down, up) => {
  const impact = jest.spyOn(Haptics, 'impactAsync').mockResolvedValue();
  await open();
  const button = screen.getByRole('button', { name: `${name}, add 1` });

  for (let tap = 1; tap <= 20; tap++) {
    impact.mockClear();
    await fireEvent(button, 'pressIn');
    expect(impact.mock.calls.flat()).toEqual(down);
    // No pressOut: React Native drops it when the next tap comes quickly.
    await fireEvent.press(button);
    expect(impact.mock.calls.flat()).toEqual([...down, ...up]);
    expect(screen.getByTestId(`count-${look}`)).toHaveTextContent(String(tap));
  }
});

test('a finger that slides off does not count', async () => {
  await open();
  const button = screen.getByRole('button', { name: '1. Raised key, add 1' });

  await fireEvent(button, 'pressIn');
  await fireEvent(button, 'pressOut');

  expect(screen.getByTestId('count-raised')).toHaveTextContent('0');
});
