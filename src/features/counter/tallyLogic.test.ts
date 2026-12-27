import {
  addStep,
  createTally,
  parseStep,
  parseTally,
  reset,
  selectStep,
  serializeTally,
  STEPS,
  undo,
} from './tallyLogic';

test('starts at zero with a step of 1', () => {
  expect(createTally()).toEqual({ count: 0, step: 1, history: [] });
});

test('offers steps of 1, 5, 10 and 25', () => {
  expect(STEPS).toEqual([1, 5, 10, 25]);
});

test('choosing a step keeps the count', () => {
  expect(selectStep({ count: 7, step: 1, history: [7] }, 25)).toEqual({
    count: 7,
    step: 25,
    history: [7],
  });
});

test('each add uses the step chosen at the time', () => {
  let tally = addStep(createTally());
  tally = addStep(selectStep(tally, 10));
  tally = addStep(selectStep(tally, 5));

  expect(tally).toEqual({ count: 16, step: 5, history: [1, 10, 5] });
});

test('leaves the old tally unchanged', () => {
  const before = createTally();

  addStep(before);
  selectStep(before, 25);

  expect(before).toEqual({ count: 0, step: 1, history: [] });
});

test('undo takes back one tap at a time, after the step has changed', () => {
  let tally = addStep(createTally());
  tally = addStep(selectStep(tally, 10));
  tally = addStep(selectStep(tally, 25));
  tally = selectStep(tally, 5);

  tally = undo(tally);
  expect(tally).toEqual({ count: 11, step: 5, history: [1, 10] });
  tally = undo(tally);
  expect(tally).toEqual({ count: 1, step: 5, history: [1] });
  tally = undo(tally);
  expect(tally).toEqual({ count: 0, step: 5, history: [] });
});

test('undo does nothing at zero', () => {
  expect(undo(createTally())).toEqual(createTally());
});

test('reset clears the count and history but keeps the step', () => {
  const tally = reset(addStep(selectStep(createTally(), 10)));

  expect(tally).toEqual({ count: 0, step: 10, history: [] });
  expect(undo(tally)).toEqual(tally);
});

test('undo and reset leave the old tally unchanged', () => {
  const before = addStep(createTally());

  undo(before);
  reset(before);

  expect(before).toEqual({ count: 1, step: 1, history: [1] });
});

test.each([
  ['1', 1],
  ['999', 999],
  ['007', 7],
])('a custom step of %j is %d', (text, step) => {
  expect(parseStep(text)).toBe(step);
});

test.each(['', '0', '000', '1.5', '-3', '1000'])('%j is not a custom step', (text) => {
  expect(parseStep(text)).toBeNull();
});

test('a saved tally reads back with its count, step and undo history', () => {
  let tally = addStep(createTally());
  tally = addStep(selectStep(tally, 40));

  const restored = parseTally(serializeTally(tally));

  expect(restored).toEqual({ count: 41, step: 40, history: [1, 40] });
  expect(undo(undo(restored))).toEqual({ count: 0, step: 40, history: [] });
});

test.each([
  null,
  '',
  'abc',
  'null',
  '5',
  '"text"',
  '[]',
  '{}',
  '{"step":5}',
  '{"history":[1]}',
  '{"step":0,"history":[]}',
  '{"step":1000,"history":[]}',
  '{"step":1.5,"history":[]}',
  '{"step":"5","history":[]}',
  '{"step":5,"history":5}',
  '{"step":5,"history":["1"]}',
  '{"step":5,"history":[1,-1]}',
  '{"step":5,"history":[null]}',
])('unreadable saved data %j gives a new tally', (text) => {
  expect(parseTally(text)).toEqual(createTally());
});
