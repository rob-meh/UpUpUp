import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { MainButton } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { colors, sizes } from '../../ui/theme';
import { addStep, createTally, selectStep, STEPS } from './tallyLogic';

export function Tally() {
  const [tally, setTally] = useState(createTally);

  return (
    <View style={styles.tally}>
      <View style={styles.countArea}>
        <Text
          testID="tally-count"
          // Shrinks a long number to fit on one line.
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.2}
          allowFontScaling={false}
          style={styles.count}
        >
          {tally.count}
        </Text>
      </View>
      <View style={styles.steps}>
        {STEPS.map((step) => (
          <Chip
            key={step}
            label={String(step)}
            accessibilityLabel={`Add ${step} per tap`}
            selected={tally.step === step}
            onPress={() => setTally((current) => selectStep(current, step))}
            style={styles.step}
          />
        ))}
      </View>
      <MainButton
        label={`+${tally.step}`}
        // Updates from the latest value, not the one last drawn, so no fast tap is lost.
        onPress={() => setTally(addStep)}
        big
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tally: { flex: 1, gap: sizes.tally.gap, paddingBottom: sizes.tally.bottomPadding },
  countArea: { flex: 1, justifyContent: 'center' },
  count: {
    color: colors.text,
    fontSize: sizes.tally.countFontSize,
    fontWeight: sizes.tally.countFontWeight,
    // Equal-width digits, so the number doesn't shift as it changes.
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  steps: { flexDirection: 'row', gap: sizes.stepChip.gap },
  step: {
    flex: 1,
    minHeight: sizes.stepChip.height,
    borderRadius: sizes.stepChip.borderRadius,
  },
});
