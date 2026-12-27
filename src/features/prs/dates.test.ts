import { localDate } from './dates';

test('gives the local date at both ends of the day', () => {
  expect(localDate(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  expect(localDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
});

test('pads the month and day', () => {
  expect(localDate(new Date(2027, 0, 5))).toBe('2027-01-05');
});
