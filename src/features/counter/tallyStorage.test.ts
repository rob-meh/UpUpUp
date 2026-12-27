import Storage from 'expo-sqlite/kv-store';

import { addStep, createTally, selectStep } from './tallyLogic';
import { loadTally, saveTally } from './tallyStorage';

beforeEach(() => Storage.clearSync());
afterEach(() => jest.restoreAllMocks());

const broken = () => {
  throw new Error('storage is broken');
};
const tally = addStep(selectStep(createTally(), 10));

test('the tally is new when nothing is saved', () => {
  expect(loadTally()).toEqual(createTally());
});

test('a saved tally loads back', () => {
  saveTally(tally);

  expect(loadTally()).toEqual(tally);
});

test('a read that fails once is tried again', () => {
  saveTally(tally);
  jest.spyOn(Storage, 'getItemSync').mockImplementationOnce(broken);

  expect(loadTally()).toEqual(tally);
});

test('a read that keeps failing gives a new tally', () => {
  saveTally(tally);
  jest.spyOn(Storage, 'getItemSync').mockImplementation(broken);

  expect(loadTally()).toEqual(createTally());
});

test('a failed save is ignored', () => {
  const save = jest.spyOn(Storage, 'setItemSync').mockImplementation(broken);

  expect(() => saveTally(tally)).not.toThrow();
  expect(save).toHaveBeenCalled();
});
