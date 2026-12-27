import { endOfDay, formatDate, formatDay, localDate, parseLocalDate } from './dates';

test('gives the local date at both ends of the day', () => {
  expect(localDate(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  expect(localDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
});

test('pads the month and day', () => {
  expect(localDate(new Date(2027, 0, 5))).toBe('2027-01-05');
});

test('reads a date as a local day, not a UTC one', () => {
  // The tests run west of UTC (jest.timezone.js), or this would prove nothing.
  expect(new Date(2026, 0, 1).getTimezoneOffset()).toBeGreaterThan(0);
  expect(localDate(parseLocalDate('2026-12-31'))).toBe('2026-12-31');
});

test('the end of the day is the same day', () => {
  expect(endOfDay(new Date(2026, 11, 31, 0, 1))).toEqual(new Date(2026, 11, 31, 23, 59, 59, 999));
});

test('says Today only for today', () => {
  expect(formatDate('2026-12-24', '2026-12-24')).toBe('Today, Dec 24, 2026');
  expect(formatDate('2027-01-05', '2027-01-06')).toBe('Jan 5, 2027');
});

test('gives a day without saying Today', () => {
  expect(formatDay('2027-01-05')).toBe('Jan 5, 2027');
});
