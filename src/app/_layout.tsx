import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { openAppDatabase } from '../db/database';
import { colors } from '../ui/theme';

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
  // Migrates before any screen shows. A failure stops the app, leaving the data as it was.
  openAppDatabase();

  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerShown: false }} />
      <StatusBar style="light" />
    </ThemeProvider>
  );
}
