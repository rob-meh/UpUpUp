import { cleanName, nameKey, suggestNames } from './names';

test('cleans extra spaces and keeps the case', () => {
  expect(cleanName('  Back \t\u00a0 Squat \n')).toBe('Back Squat');
  expect(cleanName('   ')).toBe('');
});

test('matches names ignoring case and extra spaces', () => {
  expect(nameKey('  BACK   squat ')).toBe(nameKey('Back Squat'));
  expect(nameKey('ÖLYMPIC lift')).toBe(nameKey('Ölympic Lift'));
  expect(nameKey('Back Squat')).not.toBe(nameKey('BackSquat'));
});

test('matches an accented letter however it is encoded', () => {
  // One character, then a plain E followed by a combining accent.
  expect(nameKey('D\u00e9velopp\u00e9')).toBe(nameKey('DE\u0301VELOPPE\u0301'));
});

test('suggests names containing what is typed, in order, at most four', () => {
  const names = ['Back Squat', 'Front  Squat', 'Bench', 'Squat Snatch', 'Air Squat', 'Squat'];
  expect(suggestNames(names, ' squat ')).toEqual([
    'Back Squat',
    'Front  Squat',
    'Squat Snatch',
    'Air Squat',
  ]);
  expect(suggestNames(names, 'BENCH')).toEqual([]);
  expect(suggestNames(names, '  ')).toEqual([]);
});
