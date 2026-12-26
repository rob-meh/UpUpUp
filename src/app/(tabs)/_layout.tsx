import { Tabs } from 'expo-router/js-tabs';

import { colors, sizes } from '../../ui/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.mutedText,
        // Text-only tabs: without an icon the navigator draws a placeholder.
        tabBarIcon: () => null,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: {
          fontSize: sizes.tabLabel.fontSize,
          fontWeight: sizes.tabLabel.fontWeight,
          // The tap area is as tall as its content plus 5 pt above and below.
          lineHeight: sizes.tabLabel.height - 10,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'PRs' }} />
      <Tabs.Screen name="counter" options={{ title: 'Counter' }} />
      <Tabs.Screen name="plates" options={{ title: 'Plates' }} />
    </Tabs>
  );
}
