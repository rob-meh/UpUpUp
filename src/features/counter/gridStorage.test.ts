import Storage from 'expo-sqlite/kv-store';

import { addToCell, createGrid } from './gridLogic';
import { loadGrid, saveGrid } from './gridStorage';
import { loadMode, saveMode } from './modeStorage';

beforeEach(() => Storage.clearSync());
afterEach(() => jest.restoreAllMocks());

const broken = () => {
  throw new Error('storage is broken');
};
const grid = addToCell(createGrid(), 5);

test('the grid is new when nothing is saved', () => {
  expect(loadGrid()).toEqual(createGrid());
});

test('a saved grid loads back', () => {
  saveGrid(grid);

  expect(loadGrid()).toEqual(grid);
});

test('a read that fails once is tried again', () => {
  saveGrid(grid);
  jest.spyOn(Storage, 'getItemSync').mockImplementationOnce(broken);

  expect(loadGrid()).toEqual(grid);
});

test('a read that keeps failing gives a new grid', () => {
  saveGrid(grid);
  jest.spyOn(Storage, 'getItemSync').mockImplementation(broken);

  expect(loadGrid()).toEqual(createGrid());
});

test('a failed grid save is ignored', () => {
  const save = jest.spyOn(Storage, 'setItemSync').mockImplementation(broken);

  expect(() => saveGrid(grid)).not.toThrow();
  expect(save).toHaveBeenCalled();
});

test('a saved mode loads back', () => {
  saveMode('Grid');
  expect(loadMode()).toBe('Grid');

  saveMode('Tally');
  expect(loadMode()).toBe('Tally');
});

test.each([null, '', 'grid', 'Stopwatch'])('the saved mode %p gives Tally', (value) => {
  if (value !== null) Storage.setItemSync('counter.mode', value);

  expect(loadMode()).toBe('Tally');
});

test('a mode that cannot be read gives Tally', () => {
  saveMode('Grid');
  jest.spyOn(Storage, 'getItemSync').mockImplementation(broken);

  expect(loadMode()).toBe('Tally');
});

test('a failed mode save is ignored', () => {
  const save = jest.spyOn(Storage, 'setItemSync').mockImplementation(broken);

  expect(() => saveMode('Grid')).not.toThrow();
  expect(save).toHaveBeenCalled();
});
