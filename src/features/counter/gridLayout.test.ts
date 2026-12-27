import { columnsViewport, columnsWidth, columnWidth } from './gridLayout';

test.each([
  [375, 50.25],
  [390, 54],
  [402, 57],
])('on a %i pt wide phone, 4 columns are %d pt and fit', (window, width) => {
  expect(columnWidth(window, 4)).toBe(width);
  expect(columnsWidth(window, 4)).toBe(columnsViewport(window));
});

test('fewer columns share the room', () => {
  expect(columnWidth(390, 1)).toBe(234);
  expect(columnWidth(390, 2)).toBe(114);
  expect(columnWidth(390, 3)).toBe(74);
});

test('more than 4 keep the 4-column width and overflow', () => {
  expect(columnWidth(390, 9)).toBe(54);
  expect(columnsWidth(390, 5)).toBe(294);
});

test('no column is narrower than 44 pt, even if 4 then overflow', () => {
  expect(columnWidth(320, 4)).toBe(44);
  expect(columnsWidth(320, 4)).toBeGreaterThan(columnsViewport(320));
});
