import { type Dispatch, type SetStateAction, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { MainButton, SecondaryButton } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { ResetButton } from '../../ui/ResetButton';
import { colors, sizes } from '../../ui/theme';
import { CustomStepField } from './CustomStepField';
import { addStep, parseStep, reset, selectStep, STEPS, type TallyState, undo } from './tallyLogic';
import { loadTally, saveTally } from './tallyStorage';

/**
 * The saved tally. The screen holds it, not `Tally`, so that a tap just before switching to Grid
 * is still counted and saved after `Tally` is gone.
 */
export function useTally() {
  // What was saved when the screen opened.
  const [loaded] = useState(loadTally);
  const [tally, setTally] = useState(loaded);

  // A tap is saved before the new count shows, so closing the app right away can't lose it. It is
  // one small write. Opening the screen writes nothing: if the saved tally couldn't be read, it is
  // left alone until the next tap, which saves over it.
  useEffect(() => {
    if (tally !== loaded) saveTally(tally);
  }, [tally, loaded]);

  return [tally, setTally] as const;
}

type Props = { tally: TallyState; setTally: Dispatch<SetStateAction<TallyState>> };

export function Tally({ tally, setTally }: Props) {
  // The step from before the custom field opened. Null while it is closed.
  const [stepBefore, setStepBefore] = useState<number | null>(null);
  const editing = stepBefore !== null;
  const isPreset = STEPS.some((step) => step === tally.step);

  // Typing has already set the step, so closing the field is all there is to do.
  const closeField = () => setStepBefore(null);

  return (
    <View style={styles.tally}>
      <View style={styles.countArea}>
        {editing ? (
          <CustomStepField
            previousStep={stepBefore}
            onChangeText={(text) =>
              setTally((current) => selectStep(current, parseStep(text) ?? stepBefore))
            }
            onDone={closeField}
          />
        ) : (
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
        )}
      </View>
      <View style={styles.steps}>
        {STEPS.map((step) => (
          <Chip
            key={step}
            label={String(step)}
            accessibilityLabel={`Add ${step} per tap`}
            selected={!editing && tally.step === step}
            onPress={() => {
              closeField();
              setTally((current) => selectStep(current, step));
            }}
            style={styles.step}
          />
        ))}
        <Chip
          label="Custom"
          accessibilityLabel="Custom step per tap"
          selected={editing || !isPreset}
          // Tapping it again mid-entry keeps the step from before the first tap.
          onPress={() => setStepBefore((before) => before ?? tally.step)}
          style={styles.step}
        />
      </View>
      <MainButton
        label={`+${tally.step}`}
        // Updates from the latest value, not the one last drawn, so no fast tap is lost.
        onPress={() => {
          closeField();
          setTally(addStep);
        }}
        big
      />
      <View style={styles.actions}>
        <View style={styles.action}>
          <SecondaryButton
            label="Undo"
            onPress={() => {
              closeField();
              setTally(undo);
            }}
            heavy
          />
        </View>
        <ResetButton
          onReset={() => {
            closeField();
            setTally(reset);
          }}
        />
      </View>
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
    paddingHorizontal: sizes.stepChip.paddingHorizontal,
  },
  actions: { flexDirection: 'row', gap: sizes.actionRow.gap },
  action: { flex: 1 },
});
