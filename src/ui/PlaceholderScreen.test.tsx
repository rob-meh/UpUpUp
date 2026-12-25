import { render, screen } from '@testing-library/react-native';
import { DarkTheme, ThemeProvider } from 'expo-router';

import { PlaceholderScreen } from './PlaceholderScreen';

test('shows the app name', async () => {
  await render(
    <ThemeProvider value={DarkTheme}>
      <PlaceholderScreen />
    </ThemeProvider>,
  );

  expect(screen.getByText('Up Up Up')).toBeOnTheScreen();
});
