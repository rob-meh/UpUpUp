import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { holdToRemove } from './holdToRemove';

// A round number is moved by the rounds' scrolling, and after a programmatic scroll (Next, or
// reopening) the position React Native measures for it is stale, so the slightest movement of a
// holding finger would seem to leave it and cancel the hold. This is more than any scroll. Moving
// more than 10 points still cancels.
const RETENTION = { top: 100000, bottom: 100000 };

type Props = { round: number; removable: boolean; onRemove: () => void };

/** A round's number, to the left of its cells. Press and hold asks to remove the round. */
export function RoundNumber({ round, removable, onRemove }: Props) {
  return (
    <Pressable
      accessibilityRole={removable ? 'button' : undefined}
      accessibilityLabel={`Round ${round + 1}`}
      accessibilityHint={removable ? 'Press and hold to remove the round' : undefined}
      // The only round can't be removed, so holding it has no second vibration.
      {...holdToRemove(removable ? onRemove : undefined)}
      pressRetentionOffset={RETENTION}
      style={styles.cell}
    >
      <Text allowFontScaling={false} style={styles.number}>
        {round + 1}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: { height: sizes.grid.cell.height, justifyContent: 'center' },
  number: { ...sizes.grid.label, color: colors.mutedText },
});
