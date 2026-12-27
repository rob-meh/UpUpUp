import { migrate } from '../../db/migrate';
import { migrations } from '../../db/migrations';
import { openTestDatabase } from '../../db/testDatabase';
import { headline, type Measure, type Ranking } from './ranking';
import {
  findExercise,
  loadExercise,
  loadExercises,
  saveEntry,
  type NewEntry,
  type Save,
} from './store';

const byWeight: Ranking = { measure: 'weight', timeDirection: 'faster' };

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

function emptyDatabase() {
  const { db } = openTestDatabase();
  migrate(db, migrations);
  return db;
}

function squat(entry: Partial<NewEntry> = {}, save: Partial<Save> = {}): Save {
  return {
    name: 'Back Squat',
    entry: { ...blank, weight: 315, reps: 1, ...entry },
    measures: ['weight', 'reps'],
    ranking: byWeight,
    ...save,
  };
}

const count = (db: ReturnType<typeof emptyDatabase>, table: 'exercises' | 'entries') =>
  db.getFirstSync<{ n: number }>(`SELECT count(*) AS n FROM ${table}`)?.n;

test('saves a new exercise and loads every field back', () => {
  const db = emptyDatabase();
  const entry: NewEntry = {
    date: '2026-02-27',
    weight: 187.5,
    reps: 3,
    time: 94,
    calories: 20,
    distance: 1.25,
    distanceUnit: 'km',
    notes: "belt, it's heavy",
  };
  const measures: Measure[] = ['distance', 'weight', 'reps', 'time', 'calories'];

  const { exerciseId, entryId } = saveEntry(db, squat(entry, { measures }), 1000);

  expect(loadExercise(db, exerciseId)).toEqual({
    id: exerciseId,
    name: 'Back Squat',
    ranking: byWeight,
    lastMeasures: measures,
    entries: [{ ...entry, id: entryId, savedAt: 1000 }],
  });
});

test('keeps the time direction of a new exercise', () => {
  const db = emptyDatabase();
  const longer: Ranking = { measure: 'time', timeDirection: 'longer' };

  const { exerciseId } = saveEntry(db, {
    name: 'Plank',
    entry: { ...blank, time: 120 },
    measures: ['time'],
    ranking: longer,
  });

  expect(loadExercise(db, exerciseId)?.ranking).toEqual(longer);
});

test('a known name adds to its exercise and changes only the last measures', () => {
  const db = emptyDatabase();
  const first = saveEntry(db, squat(), 1000);

  const second = saveEntry(
    db,
    squat(
      { weight: 225, reps: 5, time: 60 },
      {
        name: '  back   SQUAT ',
        measures: ['time', 'weight', 'reps'],
        ranking: { measure: 'time', timeDirection: 'longer' },
      },
    ),
    2000,
  );

  expect(second.exerciseId).toBe(first.exerciseId);
  expect(count(db, 'exercises')).toBe(1);
  expect(findExercise(db, 'BACK SQUAT')).toMatchObject({
    name: 'Back Squat',
    ranking: byWeight,
    lastMeasures: ['time', 'weight', 'reps'],
    entries: [{ id: second.entryId }, { id: first.entryId }],
  });
});

test('stores a new name without its extra spaces', () => {
  const db = emptyDatabase();

  saveEntry(db, squat({}, { name: '  Front   squat ' }));

  expect(findExercise(db, 'front squat')?.name).toBe('Front squat');
});

test('loads the most recently saved exercise first, and entries newest first', () => {
  const db = emptyDatabase();
  saveEntry(db, squat({ date: '2026-03-01' }), 1000);
  saveEntry(db, squat({}, { name: 'Deadlift' }), 2000);
  // Saved last, though its date is the oldest.
  saveEntry(db, squat({ date: '2026-01-01', weight: 275 }), 3000);
  saveEntry(db, squat({ date: '2026-03-01', weight: 295 }), 500);

  const exercises = loadExercises(db);

  expect(exercises.map((exercise) => exercise.name)).toEqual(['Back Squat', 'Deadlift']);
  expect(exercises[0]?.entries.map((entry) => entry.savedAt)).toEqual([1000, 500, 3000]);
  expect(exercises[1]?.entries).toHaveLength(1);
  const [{ entries, ranking }] = exercises as [(typeof exercises)[number]];
  expect(headline(entries, ranking)?.entry.weight).toBe(315);
});

test('loads nothing when there is nothing', () => {
  const db = emptyDatabase();

  expect(loadExercises(db)).toEqual([]);
  expect(loadExercise(db, 1)).toBeNull();
  expect(findExercise(db, 'Back Squat')).toBeNull();
});

test.each<[string, Save]>([
  ['the database refuses the entry', squat({ reps: 1.5 })],
  ['the date is impossible', squat({ date: '2026-02-30' })],
  ['the name is blank', squat({}, { name: '   ' })],
  ['the ranked value is missing', squat({ weight: null })],
  ['the ranking measure is not on', squat({}, { measures: ['reps'] })],
  [
    'the ranked distance is missing',
    squat(
      {},
      { measures: ['distance'], ranking: { measure: 'distance', timeDirection: 'faster' } },
    ),
  ],
])('saves no exercise or entry if %s', (_, save) => {
  const db = emptyDatabase();

  expect(() => saveEntry(db, save)).toThrow();

  expect(count(db, 'exercises')).toBe(0);
  expect(count(db, 'entries')).toBe(0);
  // No transaction is left open.
  saveEntry(db, squat());
  expect(count(db, 'entries')).toBe(1);
});

test.each<[string, Save]>([
  ['the database refuses the entry', squat({ reps: 0 }, { measures: ['time'] })],
  ['the ranked value is missing', squat({ weight: null }, { measures: ['reps'] })],
])('leaves a known exercise as it was if %s', (_, save) => {
  const db = emptyDatabase();
  const { exerciseId } = saveEntry(db, squat(), 1000);
  const before = loadExercise(db, exerciseId);

  expect(() => saveEntry(db, save)).toThrow();

  expect(loadExercise(db, exerciseId)).toEqual(before);
});
