import { cleanName, nameKey } from './names';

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
