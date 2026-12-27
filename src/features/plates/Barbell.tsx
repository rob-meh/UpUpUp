import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { barbellLayout } from './barbellMath';
import type { Plate } from './plateMath';

const barbell = sizes.plates.barbell;

/** `perSide` is heaviest first: the order from the collar outwards. */
export function Barbell({ perSide }: { perSide: readonly Plate[] }) {
  // Like the viewport width on the web.
  const width = useWindowDimensions().width - 2 * sizes.screenPadding;
  const { sleeveWidth, naturalWidth, scale } = barbellLayout(perSide.length, width);
  const label =
    perSide.length === 0 ? 'Barbell, no plates' : `Barbell, each side: ${perSide.join(', ')}`;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.box, { width }]}
    >
      {/* Wider than the box when heavily loaded. Scaling shrinks it about its centre. */}
      <View
        testID="barbell-row"
        style={[styles.row, styles.whole, { width: naturalWidth, transform: [{ scale }] }]}
      >
        <View testID="barbell-left" style={styles.row}>
          <View testID="sleeve" style={[styles.bar, { width: sleeveWidth }]} />
          <Plates plates={[...perSide].reverse()} />
          <View testID="collar" style={styles.collar} />
        </View>
        <View testID="shaft" style={[styles.bar, styles.shaft]} />
        <View testID="barbell-right" style={styles.row}>
          <View testID="collar" style={styles.collar} />
          <Plates plates={perSide} />
          <View testID="sleeve" style={[styles.bar, { width: sleeveWidth }]} />
        </View>
      </View>
    </View>
  );
}

function Plates({ plates }: { plates: readonly Plate[] }) {
  return plates.map((plate, index) => (
    <View
      key={index}
      testID="plate"
      style={[styles.plate, { height: barbell.plate.height[plate] }]}
    >
      {/* Turned on its side. The plate can't grow, so large text must not scale it. */}
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[styles.label, { width: barbell.plate.height[plate] }]}
      >
        {plate}
      </Text>
    </View>
  ));
}

const styles = StyleSheet.create({
  box: { height: barbell.height, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: barbell.gap },
  whole: { height: barbell.height },
  bar: { height: barbell.shaft.height, backgroundColor: colors.barbellShaft },
  shaft: { width: barbell.shaft.width },
  collar: {
    width: barbell.collar.width,
    height: barbell.collar.height,
    borderRadius: barbell.collar.borderRadius,
    backgroundColor: colors.barbellCollar,
  },
  plate: {
    width: barbell.plate.width,
    borderRadius: barbell.plate.borderRadius,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...barbell.label,
    color: colors.onAccent,
    textAlign: 'center',
    transform: [{ rotate: '90deg' }],
  },
});
