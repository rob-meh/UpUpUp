import { add, changeBar, EMPTY, remove, typeTarget, type PlateState } from './plateState';
import type { Bar } from './plateMath';

// Sends each text the box would hold, one keystroke after another.
const type = (texts: string[], bar: Bar = 45, start: PlateState = EMPTY) =>
  texts.reduce((state, text) => typeTarget(state, text, bar), start);

const loaded = type(['2', '22', '225']);

test('typing loads the plates as you go', () => {
  expect(type(['2'])).toEqual({ target: '2', perSide: [], message: 'Below the 45 lb bar' });
  expect(loaded).toEqual({ target: '225', perSide: [45, 45], message: null });
});

test('backspacing to empty keeps the load, with no message', () => {
  for (const texts of [['22'], ['22', '2'], ['22', '2', '']]) {
    expect(type(texts, 45, loaded)).toEqual({
      target: texts.at(-1),
      perSide: [45, 45],
      message: null,
    });
  }
});

test('deleting from the middle or the front counts as deleting', () => {
  const state = type(['1', '13', '135']);
  expect(type(['15'], 45, state).perSide).toEqual([45]);
  expect(type(['35'], 45, state).perSide).toEqual([45]);
});

test('deleting to a number at or above the bar loads it', () => {
  const state = type(['5', '50', '500']);
  expect(type(['50'], 45, state).perSide).toEqual([2.5]);
});

test('typing again after deleting loads as usual', () => {
  const state = type(['22', '2'], 45, loaded);
  expect(type(['20'], 45, state)).toEqual({
    target: '20',
    perSide: [],
    message: 'Below the 45 lb bar',
  });
});

test('typing a shorter number over a selected one is not deleting', () => {
  expect(type(['3'], 45, loaded)).toEqual({
    target: '3',
    perSide: [],
    message: 'Below the 45 lb bar',
  });
});

test.each(['225.55', '22a', '-1', '1.2.3'])('ignores "%s"', (text) => {
  expect(typeTarget(loaded, text, 45)).toBe(loaded);
});

test('a comma works as a decimal point', () => {
  expect(type(['227,5']).target).toBe('227.5');
});

test('a lone point keeps the plates and clears the message', () => {
  const state = type(['2', '22', '227']);
  expect(type(['.'], 45, state)).toEqual({ target: '.', perSide: [45, 45], message: null });
});

test('changing the bar recalculates only with a target', () => {
  expect(changeBar(loaded, 35).perSide).toEqual([45, 45, 5]);
  const byHand = add(EMPTY, 45);
  expect(changeBar(byHand, 35)).toBe(byHand);
});

test('changing plates by hand empties the target and the message', () => {
  const state = type(['2', '22', '227']);
  expect(add(state, 10)).toEqual({ target: '', perSide: [45, 45, 10], message: null });
  expect(remove(state, 45)).toEqual({ target: '', perSide: [45], message: null });
});
