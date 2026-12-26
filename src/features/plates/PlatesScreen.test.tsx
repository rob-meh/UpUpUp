import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

const button = (name: string) => screen.getByRole('button', { name });

test('the temporary controls on Plates respond to taps', async () => {
  await renderRouter('./src/app', { initialUrl: '/plates' });

  await fireEvent.press(button('Main'));
  await fireEvent.press(button('Secondary'));
  await fireEvent.press(button('Main off'));
  await fireEvent.press(button('Weight'));

  expect(screen.getByText('Taps: 2')).toBeOnTheScreen();
  expect(button('Weight')).toBeSelected();

  await fireEvent.press(button('Weight'));

  expect(button('Weight')).not.toBeSelected();
});
