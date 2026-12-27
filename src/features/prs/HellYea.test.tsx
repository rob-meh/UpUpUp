import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';

import { openAppDatabase } from '../../db/database';
import { colors, sizes } from '../../ui/theme';
import { FIRE_MS } from './flames';
import { loadExercises, saveEntry } from './store';

const button = (name: string) => screen.getByRole('button', { name });
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const overlay = () => screen.queryByTestId('hell-yea');
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
const vibrate = jest.spyOn(Haptics, 'notificationAsync');
// Already a mock in React Native's Jest setup, so it is set back rather than restored.
const reduceMotionSetting = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');
const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
const scaleOfText = () =>
  StyleSheet.flatten(screen.getByTestId('hell-yea-text').props.style).transform;

function store(name: string, weight: number) {
  return saveEntry(openAppDatabase(), {
    name,
    entry: {
      date: '2026-03-01',
      weight,
      reps: 1,
      time: null,
      calories: null,
      distance: null,
      distanceUnit: null,
      notes: null,
    },
    measures: ['weight', 'reps'],
    ranking: { measure: 'weight', timeDirection: 'faster' },
  }).exerciseId;
}

beforeEach(() => {
  openAppDatabase().execSync('DELETE FROM entries; DELETE FROM exercises');
  jest.useFakeTimers();
  vibrate.mockClear();
  announce.mockClear();
  reduceMotionSetting.mockResolvedValue(false);
});

/** Opens the New PR form from the list, or from an exercise's screen. */
async function openForm(exerciseId?: number) {
  const app = await renderRouter('./src/app');
  if (exerciseId !== undefined) await act(() => router.navigate(`/exercise/${exerciseId}`));
  await fireEvent.press(button('+ New PR'));
  return app;
}

async function save(name: string, weight: string, reps = '1') {
  await type('Exercise', name);
  await type('Weight (lb)', weight);
  await type('Reps', reps);
  await fireEvent.press(button('Save'));
}

async function expectExercise(
  app: Awaited<ReturnType<typeof renderRouter>>,
  id: number,
  name: string,
  entries: number,
) {
  expect(app.getPathname()).toBe(`/exercise/${id}`);
  expect(screen.getByRole('header', { name })).toBeOnTheScreen();
  expect(screen.getAllByTestId('history-row')).toHaveLength(entries);
  // Only the list is behind it.
  await act(() => router.back());
  expect(app.getPathname()).toBe('/');
}

test.each(['the list', 'the exercise'])(
  'a new best from %s shows HELL YEA! for 2 seconds, then the exercise',
  async (from) => {
    const id = store('Back Squat', 315);
    const app = await openForm(from === 'the list' ? undefined : id);

    await save('Back Squat', '320');

    expect(screen.getByRole('button', { name: 'HELL YEA!' })).toBeOnTheScreen();
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(vibrate).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Success);
    expect(announce).toHaveBeenCalledWith('HELL YEA!');
    await wait(1900);
    expect(overlay()).toBeOnTheScreen();
    expect(app.getPathname()).toBe('/new-pr');

    await wait(100);
    expect(overlay()).toBeNull();
    await expectExercise(app, id, 'Back Squat', 2);
  },
);

test('a tap dismisses it, but not in the first half second, and it navigates once', async () => {
  const id = store('Back Squat', 315);
  const app = await openForm();
  const dismissTo = jest.spyOn(router, 'dismissTo');
  await save('Back Squat', '320');

  await wait(400);
  await fireEvent.press(button('HELL YEA!'));
  expect(overlay()).toBeOnTheScreen();
  expect(dismissTo).not.toHaveBeenCalled();

  await wait(200);
  const tap = button('HELL YEA!').props.onClick;
  // The tap and the timer, both before the screen has closed.
  await act(() => {
    tap({});
    jest.advanceTimersByTime(2000);
  });
  expect(dismissTo).toHaveBeenCalledTimes(1);
  dismissTo.mockRestore();
  await expectExercise(app, id, 'Back Squat', 2);
});

test('a double tap on Save with a new best stores one entry', async () => {
  store('Back Squat', 315);
  await openForm();
  await type('Exercise', 'Back Squat');
  await type('Weight (lb)', '320');
  const tap = button('Save').props.onClick;

  await act(() => {
    tap({});
    tap({});
  });

  expect(overlay()).toBeOnTheScreen();
  expect(loadExercises(openAppDatabase())[0]!.entries).toHaveLength(2);
});

test('the first entry of a new group counts', async () => {
  store('Back Squat', 315);
  await openForm();

  await save('Back Squat', '225', '5');

  expect(overlay()).toBeOnTheScreen();
});

test.each([
  ['the first entry of a new exercise', 'Bench Press', '185'],
  ['an equal score', 'Back Squat', '315'],
  ['a lower score', 'Back Squat', '300'],
])('%s goes straight to the exercise', async (_, name, weight) => {
  store('Back Squat', 315);
  const app = await openForm();

  await save(name, weight);

  expect(overlay()).toBeNull();
  expect(vibrate).not.toHaveBeenCalled();
  const saved = loadExercises(openAppDatabase()).find((exercise) => exercise.name === name)!;
  await expectExercise(app, saved.id, name, saved.entries.length);
});

test('an edit that raises the best does not show it', async () => {
  const id = store('Back Squat', 315);
  const app = await renderRouter('./src/app', { initialUrl: `/exercise/${id}` });
  await fireEvent.press(screen.getByTestId('history-row'));

  await type('Weight (lb)', '400');
  await fireEvent.press(button('Save'));

  expect(overlay()).toBeNull();
  expect(app.getPathname()).toBe(`/exercise/${id}`);
});

test.each([
  ['an existing exercise', true, '190'],
  ['a new exercise', false, '190'],
  ['an existing exercise, below its best', true, '100'],
])('a name changed to %s lands there', async (_, exists, weight) => {
  const squat = store('Back Squat', 315);
  if (exists) store('Bench Press', 185);
  const app = await openForm(squat);

  await save('Bench Press', weight);
  await wait(2000);

  const bench = loadExercises(openAppDatabase()).find((exercise) => exercise.id !== squat)!;
  await expectExercise(app, bench.id, 'Bench Press', exists ? 2 : 1);
});

test('a changed name opens the other exercise with "Ranked by" closed', async () => {
  const squat = store('Back Squat', 315);
  store('Bench Press', 185);
  await openForm(squat);
  await fireEvent.press(button('Cancel'));
  await fireEvent.press(button('Ranked by: Weight, heavier wins'));
  expect(screen.getByTestId('rankings')).toBeOnTheScreen();
  await fireEvent.press(button('+ New PR'));

  await save('Bench Press', '100');

  expect(screen.getByRole('header', { name: 'Bench Press' })).toBeOnTheScreen();
  expect(screen.queryByTestId('rankings')).toBeNull();
});

test('leaving the form while it shows stops the timer', async () => {
  store('Back Squat', 315);
  const app = await openForm();
  await save('Back Squat', '320');

  await act(() => router.dismissTo('/'));
  await wait(2000);

  expect(app.getPathname()).toBe('/');
});

test('the text pops in to full size', async () => {
  // The native driver runs the animation outside JavaScript, so the drawn size never changes in a
  // test. What can be checked is that the animation to full size is started.
  const { timing } = Animated;
  const started = jest.fn();
  const spy = jest.spyOn(Animated, 'timing').mockImplementation((value, config) => {
    const animation = timing(value, config);
    // Other things animate too. Ours is the one that begins at the small size.
    const from = (value as unknown as { __getValue: () => number }).__getValue();
    if (from !== sizes.hellYea.popFrom) return animation;
    return {
      ...animation,
      start: (callback) => {
        started(config.toValue);
        animation.start(callback);
      },
    };
  });
  store('Back Squat', 315);
  await openForm();

  await save('Back Squat', '320');

  expect(scaleOfText()).toEqual([{ scale: sizes.hellYea.popFrom }]);
  expect(started).toHaveBeenCalledWith(1);
  spy.mockRestore();
});

test('with Reduce Motion on, the text just appears', async () => {
  reduceMotionSetting.mockResolvedValue(true);
  store('Back Squat', 315);
  await openForm();

  await save('Back Squat', '320');

  expect(scaleOfText()).toEqual([{ scale: 1 }]);
});

/** Watches the one animation that moves the fire. `restore` it at the end. */
function watchFire() {
  const { timing } = Animated;
  const start = jest.fn();
  const stop = jest.fn();
  const spy = jest.spyOn(Animated, 'timing').mockImplementation((value, config) => {
    const animation = timing(value, config);
    if (config.toValue !== FIRE_MS) return animation;
    return {
      ...animation,
      start: (callback) => {
        start(config);
        animation.start(callback);
      },
      stop: () => {
        stop();
        animation.stop();
      },
    };
  });
  return { start, stop, restore: () => spy.mockRestore() };
}

// They are hidden from VoiceOver, so they have to be asked for.
const hidden = { includeHiddenElements: true };
const flames = () => screen.queryByTestId('flames', hidden);
const fire = () => screen.getByTestId('fire', hidden);

test('fire blasts up behind the text once its picture is loaded, and ends with it', async () => {
  const { start, stop, restore } = watchFire();
  store('Back Squat', 315);
  await openForm();
  expect(flames()).toBeNull();

  await save('Back Squat', '320');
  expect(start).not.toHaveBeenCalled();
  await fireEvent(fire(), 'load');
  // Loading again, or the timer for a slow picture, doesn't start it over.
  await fireEvent(fire(), 'load');
  await wait(500);

  // One native animation, long enough to still run while the exercise slides in.
  expect(start).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledWith(
    expect.objectContaining({ duration: FIRE_MS, useNativeDriver: true }),
  );
  expect(screen.getAllByTestId('ember', hidden).length).toBeGreaterThan(0);
  // Steel, fire, then the text on top. Never in the way of a tap or VoiceOver.
  expect(overlay()!.children).toEqual([
    screen.getByTestId('diamond-plate'),
    flames(),
    button('HELL YEA!'),
  ]);
  expect(flames()).toHaveProp('pointerEvents', 'none');
  expect(screen.queryByTestId('flames')).toBeNull();

  expect(stop).not.toHaveBeenCalled();
  await wait(1500);
  expect(flames()).toBeNull();
  expect(stop).toHaveBeenCalledTimes(1);
  restore();
});

test('a picture that never says it loaded still burns, and delays nothing', async () => {
  const { start, restore } = watchFire();
  const id = store('Back Squat', 315);
  const app = await openForm();

  await save('Back Squat', '320');
  // Steel-colored underneath, so the form never shows through.
  expect(overlay()).toHaveStyle({ backgroundColor: colors.steel });
  await wait(400);
  expect(start).toHaveBeenCalledTimes(1);
  await wait(1600);

  restore();
  await expectExercise(app, id, 'Back Squat', 2);
});

test('with Reduce Motion on, the fire stands still', async () => {
  const { start, restore } = watchFire();
  reduceMotionSetting.mockResolvedValue(true);
  store('Back Squat', 315);
  await openForm();

  await save('Back Squat', '320');
  await fireEvent(fire(), 'load');
  await wait(500);

  expect(start).not.toHaveBeenCalled();
  expect(StyleSheet.flatten(fire().props.style).transform).toEqual([
    { translateX: expect.any(Number) },
    { translateY: expect.any(Number) },
  ]);
  expect(screen.queryAllByTestId('ember', hidden)).toEqual([]);
  restore();
});
