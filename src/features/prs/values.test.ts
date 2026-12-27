import {
  distanceInMeters,
  formatDistance,
  formatTime,
  formatTimeDigits,
  formatWeight,
  parseDistance,
  parseTimeDigits,
  parseWeight,
} from './values';

describe('weights', () => {
  test.each([
    ['315', 315],
    ['187.5', 187.5],
    ['315.', 315],
    ['.5', 0.5],
    [' 225 ', 225],
    ['187,5', 187.5],
    [' 187,5 ', 187.5],
    ['315,', 315],
    [',5', 0.5],
  ])('reads %p', (text, pounds) => {
    expect(parseWeight(text)).toBe(pounds);
  });

  test.each([
    '',
    '.',
    ',',
    '0',
    '0.0',
    '0,0',
    '-5',
    '187.55',
    '187,55',
    '1,000',
    '1.000',
    '1,234.5',
    '1.234,5',
    '1.2.3',
    '1,2,3',
    '1,,5',
    '1e3',
    'abc',
  ])('rejects %p', (text) => {
    expect(parseWeight(text)).toBeNull();
  });

  test('rejects a number too large to hold', () => {
    expect(parseWeight('9'.repeat(400))).toBeNull();
  });

  test.each([
    [315, '315'],
    [187.5, '187.5'],
    [315.0, '315'],
  ])('shows %p', (pounds, text) => {
    expect(formatWeight(pounds)).toBe(text);
  });
});

describe('times', () => {
  test.each([
    ['5', '0:05', 5],
    ['45', '0:45', 45],
    ['432', '4:32', 272],
    ['0432', '4:32', 272],
    ['10500', '1:05:00', 3900],
    ['995959', '99:59:59', 359999],
  ])('fills %p from the right', (digits, shown, seconds) => {
    expect(formatTimeDigits(digits)).toBe(shown);
    expect(parseTimeDigits(digits)).toBe(seconds);
  });

  test.each([
    ['475', '4:75'],
    ['460', '4:60'],
    ['16000', '1:60:00'],
    ['17500', '1:75:00'],
    ['10075', '1:00:75'],
  ])('shows %p as typed but rejects it', (digits, shown) => {
    expect(formatTimeDigits(digits)).toBe(shown);
    expect(parseTimeDigits(digits)).toBeNull();
  });

  test('allows more than 59 minutes when no hours are typed', () => {
    expect(parseTimeDigits('7500')).toBe(4500);
    expect(formatTime(4500)).toBe('1:15:00');
  });

  test.each(['0', '000'])('rejects zero typed as %p', (digits) => {
    expect(parseTimeDigits(digits)).toBeNull();
  });

  test.each(['', '4:32', '-5', '4.5', 'abc', '1000000'])('rejects %p', (digits) => {
    expect(formatTimeDigits(digits)).toBe('');
    expect(parseTimeDigits(digits)).toBeNull();
  });

  test.each([
    [5, '0:05'],
    [94, '1:34'],
    [272, '4:32'],
    [3900, '1:05:00'],
  ])('shows %p seconds', (seconds, text) => {
    expect(formatTime(seconds)).toBe(text);
  });
});

describe('distances', () => {
  test.each([
    ['500', 500],
    ['1.5', 1.5],
    ['26.22', 26.22],
    ['1,5', 1.5],
    ['26,22', 26.22],
  ])('reads %p', (text, value) => {
    expect(parseDistance(text)).toBe(value);
  });

  test.each([
    '',
    ',',
    '0',
    '0.00',
    '-1',
    '26.219',
    '1,000',
    '1.000',
    '1,234.5',
    '1.234,5',
    '1,2,3',
    '1,,5',
    '5 km',
    'abc',
  ])('rejects %p', (text) => {
    expect(parseDistance(text)).toBeNull();
  });

  test('keeps the typed unit', () => {
    expect(formatDistance(500, 'm')).toBe('500 m');
    expect(formatDistance(1, 'km')).toBe('1 km');
    expect(formatDistance(1000, 'm')).toBe('1000 m');
    expect(formatDistance(26.22, 'mi')).toBe('26.22 mi');
  });

  test('treats the same metric length as one distance', () => {
    expect(distanceInMeters(1, 'km')).toBe(distanceInMeters(1000, 'm'));
    expect(distanceInMeters(1.001, 'km')).toBe(distanceInMeters(1001, 'm'));
  });

  test('keeps 1 mile and 1600 m apart', () => {
    expect(distanceInMeters(1, 'mi')).toBe(1609.344);
    expect(distanceInMeters(1, 'mi')).not.toBe(distanceInMeters(1600, 'm'));
  });
});
