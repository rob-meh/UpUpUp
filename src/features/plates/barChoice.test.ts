import Storage from 'expo-sqlite/kv-store';

import { loadBar, saveBar } from './barChoice';

beforeEach(() => Storage.clearSync());
afterEach(() => jest.restoreAllMocks());

const broken = () => {
  throw new Error('storage is broken');
};

test('the bar is 45 when nothing is saved', () => {
  expect(loadBar()).toBe(45);
});

test('a saved bar loads back', () => {
  saveBar(35);
  expect(loadBar()).toBe(35);

  saveBar(45);
  expect(loadBar()).toBe(45);
});

test('an unrecognised value gives 45', () => {
  Storage.setItemSync('plates.bar', 'heavy');

  expect(loadBar()).toBe(45);
});

test('a failed read gives 45', () => {
  saveBar(35);
  jest.spyOn(Storage, 'getItemSync').mockImplementation(broken);

  expect(loadBar()).toBe(45);
});

test('a failed save is ignored', () => {
  const save = jest.spyOn(Storage, 'setItemSync').mockImplementation(broken);

  expect(() => saveBar(35)).not.toThrow();
  expect(save).toHaveBeenCalled();
});
