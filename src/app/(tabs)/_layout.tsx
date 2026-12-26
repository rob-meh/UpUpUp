import { Tabs } from 'expo-router/js-tabs';

import { colors, sizes } from '../../ui/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.mutedText,
        // Large accessibility text would cut off the labels.
        tabBarAllowFontScaling: false,
        // Text-only tabs: without an icon the navigator draws a placeholder.
        tabBarIcon: () => null,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: {
          fontSize: sizes.tabLabel.fontSize,
          fontWeight: sizes.tabLabel.fontWeight,
          // Only centers the text: the tap area (flex: 1) already fills the bar.
          // The 10 is the navigator's own padding, 5 above and 5 below.
          lineHeight: sizes.tabLabel.height - 10,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'PRs', tabBarButtonTestID: 'tab-prs' }} />
      <Tabs.Screen
        name="counter"
        options={{ title: 'Counter', tabBarButtonTestID: 'tab-counter' }}
      />
      <Tabs.Screen name="plates" options={{ title: 'Plates', tabBarButtonTestID: 'tab-plates' }} />
    </Tabs>
  );
}
