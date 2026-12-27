import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { openAppDatabase } from '../db/database';
import { colors } from '../ui/theme';

// Expo Router shows this instead of the app when the layout throws, with the error and Retry.
// Without it a release build just closes.
export { ErrorBoundary } from 'expo-router';

// The navigators (screen backgrounds, tab bar) take their colors from here.
const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.accent,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    border: colors.tabBarBorder,
  },
};

export default function RootLayout() {
  // Migrates before any screen shows. A failure shows the error, leaving the data as it was.
  openAppDatabase();

  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Covers the tabs and can't be swiped away, so typing isn't lost by accident. */}
        <Stack.Screen name="new-pr" options={{ presentation: 'fullScreenModal' }} />
      </Stack>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}
