import { toSave } from './newPrForm';

const fields = { name: 'Back Squat', weight: '315', reps: '1' };
const now = new Date(2026, 2, 1, 23, 59);

test.each([
  { name: '' },
  { name: '   ' },
  { weight: '' },
  { weight: '0' },
  { weight: '12.55' },
  { weight: 'abc' },
  { reps: '' },
  { reps: '0' },
  { reps: '1.5' },
])('saves nothing with %o', (change) => {
  expect(toSave({ ...fields, ...change }, now)).toBeNull();
});

test('saves the weight and reps with the local date, ranked by weight', () => {
  expect(toSave({ ...fields, weight: '187.5', reps: '5' }, now)).toEqual({
    name: 'Back Squat',
    entry: {
      date: '2026-03-01',
      weight: 187.5,
      reps: 5,
      time: null,
      calories: null,
      distance: null,
      distanceUnit: null,
      notes: null,
    },
    measures: ['weight', 'reps'],
    ranking: { measure: 'weight', timeDirection: 'faster' },
  });
});
