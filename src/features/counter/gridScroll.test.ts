import { clampOffset, offsetToReveal } from './gridScroll';

// Two and a half rows high: rows start at 0, 54, 108 and 162.
const view = { itemSize: 48, gap: 6, offset: 0, viewport: 120 };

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

test('does nothing before the size is measured', () => {
  expect(offsetToReveal(5, { ...view, viewport: 0 })).toBeNull();
});

describe('clampOffset', () => {
  it.each([
    // offset, content, viewport, result
    [60, 300, 234, 60],
    [120, 294, 234, 60],
    [60, 234, 234, 0],
    [60, 114, 234, 0],
    [0, 294, 234, 0],
  ])('from %d, with %d of content in %d, is %d', (offset, content, viewport, result) => {
    expect(clampOffset(offset, content, viewport)).toBe(result);
  });
});
