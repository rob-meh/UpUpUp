import {
  defaultRanking,
  fieldsFromEntry,
  keepTyped,
  measuresOn,
  rankingOptions,
  rankingText,
  rememberedMeasures,
  toggleMeasure,
  toSave,
  typeTime,
  type NewPrFields,
} from './newPrForm';
import type { Measure, Ranking } from './ranking';
import type { NewEntry } from './store';

const fields: NewPrFields = {
  name: 'Back Squat',
  chosen: ['weight'],
  weight: '315',
  reps: null,
  time: '',
  calories: '',
  distance: '',
  distanceUnit: 'm',
  date: null,
  notes: '',
};
const now = new Date(2026, 2, 1, 23, 59);
const byTime: Ranking = { measure: 'time', timeDirection: 'longer' };
const save = (change: Partial<NewPrFields>, known: Ranking | null = null) =>
  toSave({ ...fields, ...change }, known, now);

test('Reps is on while Weight is, and goes off with it unless turned on by hand', () => {
  expect(measuresOn(['weight'], null)).toEqual(['weight', 'reps']);
  expect(measuresOn(toggleMeasure(['weight'], 'weight'), null)).toEqual([]);
  expect(measuresOn(toggleMeasure(['reps', 'weight'], 'weight'), null)).toEqual(['reps']);
});

test("a known exercise's ranked measure is on", () => {
  expect(measuresOn([], 'calories')).toEqual(['calories']);
  expect(measuresOn(['time'], 'weight')).toEqual(['time', 'weight', 'reps']);
});

test('remembered Reps counts as automatic only with Weight', () => {
  expect(rememberedMeasures(['weight', 'time', 'reps'])).toEqual(['weight', 'time']);
  expect(rememberedMeasures(['reps'])).toEqual(['reps']);
});

test("keeps the user's own measures that have a typed value", () => {
  const typed = { ...fields, weight: ' ', time: '130', calories: '9', reps: '5' };
  const own: Measure[] = ['weight', 'time', 'reps'];
  expect(keepTyped(['distance'], own, own, typed)).toEqual(['distance', 'time', 'reps']);
  // Reps the user turned on stays their own beside Weight.
  expect(keepTyped(['weight'], ['reps'], ['reps'], typed)).toEqual(['weight', 'reps']);
  // Reps that Weight added comes along with it, or by itself if Weight doesn't.
  expect(keepTyped(['weight'], ['weight'], ['weight', 'reps'], typed)).toEqual(['weight']);
  expect(keepTyped([], ['weight'], ['weight', 'reps'], typed)).toEqual(['reps']);
});

test.each<[Measure[], Measure]>([
  [['time', 'weight', 'reps'], 'weight'],
  [['calories', 'time'], 'time'],
  [['reps', 'calories'], 'reps'],
  [['calories', 'reps'], 'calories'],
  [['distance', 'calories'], 'distance'],
])('ranks %p by %s', (on, measure) => {
  expect(defaultRanking(on)).toEqual({ measure, timeDirection: 'faster' });
});

test.each([
  ['', '4', '4'],
  ['43', '0:432', '432'],
  ['432', '4:3', '43'],
  ['5', '0:0', ''],
  ['10500', '1:05:000', '105000'],
  // Six digits after the leading zeros.
  ['12345', '0:123456', '123456'],
  ['995959', '99:59:591', '995959'],
])('typing over %p to read %p gives %p', (previous, text, digits) => {
  expect(typeTime(previous, text)).toBe(digits);
});

test.each<Partial<NewPrFields>>([
  { name: '   ' },
  { chosen: [] },
  { weight: '' },
  { weight: '0' },
  { weight: '12.55' },
  { reps: '' },
  { reps: '0' },
  { chosen: ['weight', 'time'], time: '475' },
  { chosen: ['weight', 'calories'], calories: '0' },
  { chosen: ['weight', 'distance'], distance: '1.234' },
])('saves nothing with %o', (change) => {
  expect(save(change)).toBeNull();
});

test('saves the weight and reps with the local date, ranked by weight', () => {
  expect(save({ weight: '187.5', reps: '5' })).toEqual({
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

test('hidden values neither block nor save', () => {
  const saved = save({ time: '475', calories: '0', distance: 'abc' });

  expect(saved?.entry).toMatchObject({ time: null, calories: null, distance: null });
  expect(saved?.entry.distanceUnit).toBeNull();
});

test('a blank optional measure is on but not saved', () => {
  const saved = save({ chosen: ['weight', 'distance'], distanceUnit: 'km' });

  expect(saved?.entry).toMatchObject({ distance: null, distanceUnit: null });
  expect(saved?.measures).toEqual(['weight', 'distance', 'reps']);
});

test('saves a distance with its unit', () => {
  const saved = save({ chosen: ['distance'], distance: '26.22', distanceUnit: 'mi' });

  expect(saved?.entry).toMatchObject({ distance: 26.22, distanceUnit: 'mi', weight: null });
  expect(saved?.ranking.measure).toBe('distance');
});

test("needs a known exercise's ranked measure, and keeps its ranking", () => {
  expect(save({}, byTime)).toBeNull();

  const saved = save({ chosen: [], time: '130' }, byTime);
  expect(saved?.ranking).toEqual(byTime);
  expect(saved?.measures).toEqual(['time']);
});

test('the automatic rep is not saved without a weight', () => {
  expect(save({ weight: '', time: '130' }, byTime)?.entry.reps).toBeNull();
  expect(save({ weight: '', time: '130', reps: '1' }, byTime)?.entry.reps).toBe(1);
  // Unless reps is what the exercise is ranked by.
  const byReps: Ranking = { measure: 'reps', timeDirection: 'faster' };
  expect(save({ weight: '' }, byReps)?.entry.reps).toBe(1);
});

test.each([
  [null, '2026-03-01'],
  ['2026-02-20', '2026-02-20'],
  ['2026-03-02', '2026-03-01'],
])('a date of %p is saved as %s', (date, saved) => {
  expect(save({ date })!.entry.date).toBe(saved);
});

test.each([
  ['', null],
  ['  ', null],
  [' Belt on ', 'Belt on'],
])('notes of %p are saved as %p', (notes, saved) => {
  expect(save({ notes })!.entry.notes).toBe(saved);
});

test('words each ranking', () => {
  const all = rankingOptions(['distance', 'calories', 'time', 'reps', 'weight']);
  expect(all.map(rankingText)).toEqual([
    'Weight, heavier wins',
    'Reps, more wins',
    'Time, faster wins',
    'Time, longer wins',
    'Calories, more wins',
    'Distance, more wins',
  ]);
});

test('offers only the measures that are on', () => {
  expect(rankingOptions([])).toEqual([]);
  expect(rankingOptions(['calories']).map(rankingText)).toEqual(['Calories, more wins']);
});

test('a picked ranking is saved, and its measure is required', () => {
  expect(save({ time: '' }, byTime)).toBeNull();
  expect(save({ time: '130' }, byTime)?.ranking).toEqual(byTime);
  // The 1 that Weight fills in counts when reps is what ranks.
  const byReps: Ranking = { measure: 'reps', timeDirection: 'faster' };
  expect(save({ weight: '' }, byReps)?.entry.reps).toBe(1);
});

const blank: NewEntry = {
  date: '2026-03-01',
  weight: null,
  reps: null,
  time: null,
  calories: null,
  distance: null,
  distanceUnit: null,
  notes: null,
};

test.each<[string, Partial<NewEntry>, Measure]>([
  ['1 rep and a decimal weight', { weight: 187.5, reps: 1 }, 'weight'],
  ['reps only', { reps: 30 }, 'reps'],
  ['a time under a minute', { time: 45 }, 'time'],
  ['90 minutes', { time: 5400 }, 'time'],
  ['a time over an hour', { time: 3900 }, 'time'],
  ['calories', { calories: 50 }, 'calories'],
  ['km to two places', { distance: 1.25, distanceUnit: 'km' }, 'distance'],
  ['miles', { distance: 3.11, distanceUnit: 'mi' }, 'distance'],
  ['notes', { weight: 315, reps: 3, notes: 'belt' }, 'weight'],
  ['a date after today', { weight: 315, reps: 3, date: '2026-03-02' }, 'weight'],
  ['values besides the ranked one', { time: 94, weight: 45, reps: 10, calories: 12 }, 'time'],
  [
    'every value',
    { weight: 45, reps: 2, time: 61, calories: 3, distance: 500, distanceUnit: 'm' },
    'reps',
  ],
])('saving an untouched entry keeps %s', (_, values, measure) => {
  const entry = { ...blank, ...values };
  const ranking: Ranking = { measure, timeDirection: 'faster' };
  const latest = entry.date > '2026-03-01' ? entry.date : '2026-03-01';

  const saved = toSave(fieldsFromEntry('Row', entry), ranking, now, latest);

  expect(saved?.entry).toEqual(entry);
});

test('a comma is saved as a decimal point', () => {
  const saved = save({ chosen: ['weight', 'distance'], weight: '187,5', distance: '1,5' });
  expect(saved?.entry).toMatchObject({ weight: 187.5, distance: 1.5 });
});

test('1,000 in an optional distance beside a valid weight blocks Save', () => {
  expect(save({ chosen: ['weight', 'distance'], distance: '1,000' })).toBeNull();
});
