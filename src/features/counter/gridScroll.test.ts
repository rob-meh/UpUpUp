import { offsetToReveal } from './gridScroll';

// Two and a half rows high: rows start at 0, 54, 108 and 162.
const view = { rowHeight: 48, gap: 6, offset: 0, height: 120 };

test('leaves a row that is fully visible', () => {
  expect(offsetToReveal(0, view)).toBeNull();
  expect(offsetToReveal(1, view)).toBeNull();
});

test('scrolls down until a row below ends at the bottom', () => {
  expect(offsetToReveal(2, view)).toBe(36);
  expect(offsetToReveal(3, view)).toBe(90);
});

test('scrolls up until a row above starts at the top', () => {
  expect(offsetToReveal(0, { ...view, offset: 90 })).toBe(0);
  expect(offsetToReveal(1, { ...view, offset: 90 })).toBe(54);
});

test('does nothing before the height is measured', () => {
  expect(offsetToReveal(5, { ...view, height: 0 })).toBeNull();
});
