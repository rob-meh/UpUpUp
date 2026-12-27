import { migrate } from '../../db/migrate';
import { migrations } from '../../db/migrations';
import { openTestDatabase } from '../../db/testDatabase';
import { headline, type Measure, type Ranking } from './ranking';
import {
  changeRanking,
  deleteEntry,
  findExercise,
  loadExercise,
  loadExercises,
  saveEntry,
  updateEntry,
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

test("saving and loading one exercise leaves another's data alone", () => {
  const db = emptyDatabase();
  const longer: Ranking = { measure: 'time', timeDirection: 'longer' };
  const plank = (time: number, measures: Measure[]): Save => ({
    name: 'Plank',
    entry: { ...blank, time },
    measures,
    ranking: longer,
  });
  const first = saveEntry(db, squat(), 1000);
  const second = saveEntry(db, plank(60, ['time']), 2000);
  const squatBefore = loadExercise(db, first.exerciseId);

  // The second exercise in the table, so that a missing filter would pick the wrong one.
  const third = saveEntry(db, plank(90, ['time', 'calories']), 3000);

  const expected = {
    id: second.exerciseId,
    name: 'Plank',
    ranking: longer,
    lastMeasures: ['time', 'calories'],
    entries: [
      { ...blank, time: 90, id: third.entryId, savedAt: 3000 },
      { ...blank, time: 60, id: second.entryId, savedAt: 2000 },
    ],
  };
  expect(loadExercise(db, second.exerciseId)).toEqual(expected);
  expect(findExercise(db, 'plank')).toEqual(expected);
  expect(loadExercise(db, first.exerciseId)).toEqual(squatBefore);
  expect(squatBefore?.entries).toHaveLength(1);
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
  // Not the order they were created in.
  expect(loadExercises(db).map((exercise) => exercise.name)).toEqual(['Deadlift', 'Back Squat']);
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

test.each<[string, string, Save]>([
  [
    'the database refuses the entry',
    'CHECK constraint',
    squat({ reps: 0 }, { measures: ['weight', 'reps', 'time'] }),
  ],
  [
    'the value it is ranked by is missing',
    'no weight',
    squat(
      { weight: null, time: 60 },
      { measures: ['weight', 'time'], ranking: { measure: 'time', timeDirection: 'faster' } },
    ),
  ],
  ['the measure it is ranked by is off', 'not turned on', squat({}, { measures: ['reps'] })],
])('leaves a known exercise as it was if %s', (_, message, save) => {
  const db = emptyDatabase();
  const { exerciseId } = saveEntry(db, squat(), 1000);
  const before = loadExercise(db, exerciseId);

  expect(() => saveEntry(db, save)).toThrow(message);

  expect(loadExercise(db, exerciseId)).toEqual(before);
});

test.each<[string, Partial<NewEntry>]>([
  ['the ranked weight is NaN', { weight: NaN }],
  ['the ranked weight is Infinity', { weight: Infinity }],
  ['another value is NaN', { calories: NaN }],
  ['another value is Infinity', { time: Infinity }],
])('saves nothing if %s', (_, entry) => {
  const db = emptyDatabase();

  expect(() => saveEntry(db, squat(entry))).toThrow('not finite');

  expect(count(db, 'exercises')).toBe(0);
  expect(count(db, 'entries')).toBe(0);
});

const rows = (db: ReturnType<typeof emptyDatabase>) => ({
  exercises: db.getAllSync('SELECT * FROM exercises ORDER BY id'),
  entries: db.getAllSync('SELECT * FROM entries ORDER BY id'),
});

test('updating an entry changes only that row, and moves its exercise to the top', () => {
  const db = emptyDatabase();
  const first = saveEntry(db, squat(), 1000);
  saveEntry(db, squat({ weight: 225 }), 2000);
  saveEntry(db, squat({}, { name: 'Deadlift' }), 3000);
  const before = rows(db);
  const entry: NewEntry = { ...blank, date: '2026-02-01', weight: 320, reps: 2, notes: 'belt' };

  updateEntry(db, first.exerciseId, first.entryId, entry, 4000);

  const after = rows(db);
  expect(after.exercises).toEqual(before.exercises);
  expect(after.entries.slice(1)).toEqual(before.entries.slice(1));
  const [squats] = loadExercises(db);
  expect(squats!.name).toBe('Back Squat');
  expect(squats!.entries.find(({ id }) => id === first.entryId)).toEqual({
    ...entry,
    id: first.entryId,
    savedAt: 4000,
  });
  expect(headline(squats!.entries, byWeight)!.entry.weight).toBe(320);
});

test.each<[string, number, number, Partial<NewEntry>]>([
  ['an unknown entry', 0, 99, { weight: 100, reps: 1 }],
  ["another exercise's entry", 1, 0, { weight: 100, reps: 1 }],
  ['no value for the ranked measure', 0, 0, { reps: 5 }],
  ['a number that is not finite', 0, 0, { weight: Infinity, reps: 1 }],
  ['a weight without reps', 0, 0, { weight: 100 }],
])('refuses to update with %s', (_, exerciseOffset, entryOffset, values) => {
  const db = emptyDatabase();
  const { exerciseId, entryId } = saveEntry(db, squat(), 1000);
  saveEntry(db, squat({}, { name: 'Deadlift' }), 2000);
  const before = rows(db);

  expect(() =>
    updateEntry(db, exerciseId + exerciseOffset, entryId + entryOffset, { ...blank, ...values }),
  ).toThrow();

  expect(rows(db)).toEqual(before);
});

/** Two Back Squat entries, saved around another exercise's one. */
function threeEntries() {
  const db = emptyDatabase();
  const first = saveEntry(db, squat(), 1000);
  const other = saveEntry(db, squat({}, { name: 'Deadlift' }), 2000);
  const second = saveEntry(db, squat({ weight: 325 }), 3000);
  return { db, first, other, second };
}

test('delete removes only that entry', () => {
  const { db, first, second } = threeEntries();
  const before = rows(db);

  deleteEntry(db, first.exerciseId, second.entryId);

  expect(rows(db)).toEqual({
    exercises: before.exercises,
    entries: before.entries.filter((row) => (row as { id: number }).id !== second.entryId),
  });
});

test('deleting the last entry removes its exercise and nothing else', () => {
  const { db, first, other } = threeEntries();
  const before = rows(db);

  deleteEntry(db, other.exerciseId, other.entryId);

  expect(rows(db)).toEqual({
    exercises: before.exercises.filter((row) => (row as { id: number }).id === first.exerciseId),
    entries: before.entries.filter((row) => (row as { id: number }).id !== other.entryId),
  });
});

test.each([
  ['an unknown entry', 0, 99],
  ["another exercise's entry", 1, 0],
])('refuses to delete %s', (_, exerciseOffset, entryOffset) => {
  const { db, first } = threeEntries();
  const before = rows(db);

  expect(() =>
    deleteEntry(db, first.exerciseId + exerciseOffset, first.entryId + entryOffset),
  ).toThrow();

  expect(rows(db)).toEqual(before);
});

test('a delete that fails part way keeps the entry', () => {
  const { db, other } = threeEntries();
  db.execSync(`CREATE TRIGGER keep BEFORE DELETE ON exercises
    BEGIN SELECT RAISE(ABORT, 'no'); END`);
  const before = rows(db);

  expect(() => deleteEntry(db, other.exerciseId, other.entryId)).toThrow();

  expect(rows(db)).toEqual(before);
});

const rankingOf = (db: ReturnType<typeof emptyDatabase>, id: number) =>
  loadExercise(db, id)!.ranking;

test('changing the ranking changes only that, and no entry', () => {
  const { db, first } = threeEntries();
  const before = rows(db);

  changeRanking(db, first.exerciseId, { measure: 'reps', timeDirection: 'faster' });

  expect(rankingOf(db, first.exerciseId)).toEqual({ measure: 'reps', timeDirection: 'faster' });
  // Whole rows, so `saved_at` is compared too.
  expect(rows(db)).toEqual({
    entries: before.entries,
    exercises: before.exercises.map((row) =>
      (row as { id: number }).id === first.exerciseId
        ? { ...(row as object), ranking_measure: 'reps' }
        : row,
    ),
  });

  changeRanking(db, first.exerciseId, byWeight);

  expect(rows(db)).toEqual(before);
});

test("another exercise's entries don't stop a change of ranking", () => {
  const db = emptyDatabase();
  const { exerciseId } = saveEntry(db, squat({}, { ranking: { ...byWeight, measure: 'reps' } }));
  // No weight, so it would block the change if its entry counted.
  saveEntry(db, {
    name: 'Run',
    entry: { ...blank, time: 600 },
    measures: ['time'],
    ranking: { measure: 'time', timeDirection: 'faster' },
  });

  changeRanking(db, exerciseId, byWeight);

  expect(rankingOf(db, exerciseId)).toEqual(byWeight);
});

test('changing the ranking keeps the time direction picked', () => {
  const db = emptyDatabase();
  const { exerciseId } = saveEntry(db, {
    name: 'Plank',
    entry: { ...blank, time: 60 },
    measures: ['time'],
    ranking: { measure: 'time', timeDirection: 'faster' },
  });

  changeRanking(db, exerciseId, { measure: 'time', timeDirection: 'longer' });

  expect(rankingOf(db, exerciseId)).toEqual({ measure: 'time', timeDirection: 'longer' });
});

test.each<[string, number, Measure]>([
  ['to a measure no entry has', 0, 'calories'],
  ['to a measure one entry lacks', 0, 'time'],
  ['of an unknown exercise', 99, 'reps'],
])('refuses to change the ranking %s', (_, offset, measure) => {
  const { db, first } = threeEntries();
  // One entry with a time, the others without.
  db.runSync('UPDATE entries SET time = 60 WHERE id = ?', first.entryId);
  const before = rows(db);

  expect(() =>
    changeRanking(db, first.exerciseId + offset, { measure, timeDirection: 'longer' }),
  ).toThrow();

  // The exercise rows too, so the ranking is as it was.
  expect(rows(db)).toEqual(before);
});
