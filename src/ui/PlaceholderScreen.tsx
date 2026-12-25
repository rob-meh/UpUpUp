import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from 'expo-router';

export function PlaceholderScreen() {
  const { colors } = useTheme();

  return (
    <View style={styles.screen}>
      <Text style={[styles.title, { color: colors.text }]}>Up Up Up</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 34, fontWeight: '800' },
});
