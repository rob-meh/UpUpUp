import { addStep, createTally, selectStep, STEPS } from './tallyLogic';

test('starts at zero with a step of 1', () => {
  expect(createTally()).toEqual({ count: 0, step: 1 });
});

test('offers steps of 1, 5, 10 and 25', () => {
  expect(STEPS).toEqual([1, 5, 10, 25]);
});

test('choosing a step keeps the count', () => {
  expect(selectStep({ count: 7, step: 1 }, 25)).toEqual({ count: 7, step: 25 });
});

test('each add uses the step chosen at the time', () => {
  let tally = addStep(createTally());
  tally = addStep(selectStep(tally, 10));
  tally = addStep(selectStep(tally, 5));

  expect(tally).toEqual({ count: 16, step: 5 });
});

test('leaves the old tally unchanged', () => {
  const before = createTally();

  addStep(before);
  selectStep(before, 25);

  expect(before).toEqual({ count: 0, step: 1 });
});
