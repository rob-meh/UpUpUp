import { migrate, type Database } from './migrate';
import { migrations } from './migrations';
import { openTestDatabase } from './testDatabase';

const version = (db: Database) =>
  db.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version;
const foreignKeys = (db: Database) =>
  db.getFirstSync<{ foreign_keys: number }>('PRAGMA foreign_keys')?.foreign_keys;
const rows = (db: Database, table: string) => db.getAllSync(`SELECT * FROM ${table} ORDER BY id`);
const schema = (db: Database) => db.getAllSync('SELECT name, sql FROM sqlite_schema ORDER BY name');

const addSquat = `
  INSERT INTO exercises (id, name, name_key, ranking_measure, last_measures)
    VALUES (1, 'Back Squat', 'back squat', 'weight', '["weight","reps"]');
  INSERT INTO entries (id, exercise_id, date, weight, reps, notes, saved_at)
    VALUES (1, 1, '2026-01-02', 315, 1, 'belt', 1000),
           (2, 1, '2026-01-09', 275, 5, NULL, 2000);
`;

/** A database at the current version, with rows in both tables. */
function withData() {
  const { db } = openTestDatabase();
  migrate(db, migrations);
  db.execSync(addSquat);
  return db;
}

test('a new database gets every migration', () => {
  const { db } = openTestDatabase();

  migrate(db, migrations);

  expect(version(db)).toBe(migrations.length);
  expect(rows(db, 'exercises')).toEqual([]);
  expect(rows(db, 'entries')).toEqual([]);
  expect(foreignKeys(db)).toBe(1);
});

test('an up-to-date database is left as it is', () => {
  const db = withData();
  const before = [schema(db), rows(db, 'exercises'), rows(db, 'entries')];

  // Running migration 1 again would fail, because its tables exist.
  migrate(db, migrations);

  expect(version(db)).toBe(migrations.length);
  expect([schema(db), rows(db, 'exercises'), rows(db, 'entries')]).toEqual(before);
});

test('a database from a newer app is left untouched', () => {
  const db = withData();
  migrate(db, [...migrations, 'ALTER TABLE entries ADD COLUMN extra TEXT']);
  const before = [version(db), schema(db), rows(db, 'exercises'), rows(db, 'entries')];

  migrate(db, migrations);

  expect([version(db), schema(db), rows(db, 'exercises'), rows(db, 'entries')]).toEqual(before);
});

test('a migration that fails partway changes nothing', () => {
  const db = withData();
  const before = [version(db), schema(db), rows(db, 'exercises'), rows(db, 'entries')];
  const failing = 'ALTER TABLE entries ADD COLUMN extra TEXT; DELETE FROM entries; nonsense;';

  expect(() => migrate(db, [...migrations, failing])).toThrow('nonsense');

  expect([version(db), schema(db), rows(db, 'exercises'), rows(db, 'entries')]).toEqual(before);
  expect(foreignKeys(db)).toBe(1);
});

test('migrations before the failing one stay done, and none run after it', () => {
  const { db } = openTestDatabase();

  expect(() =>
    migrate(db, [
      'CREATE TABLE first (id INTEGER)',
      'CREATE TABLE second (id INTEGER); nonsense;',
      'CREATE TABLE third (id INTEGER)',
    ]),
  ).toThrow('nonsense');

  expect(version(db)).toBe(1);
  expect(db.getAllSync('SELECT name FROM sqlite_schema')).toEqual([{ name: 'first' }]);
});

test('a migration that orphans entries is rolled back', () => {
  const db = withData();

  expect(() => migrate(db, [...migrations, 'DELETE FROM exercises'])).toThrow('point to nothing');

  expect(version(db)).toBe(migrations.length);
  expect(rows(db, 'exercises')).toHaveLength(1);
});

test.each(['PRAGMA user_version = 1', 'COMMIT'])('nothing is kept when %s fails', (failing) => {
  const { db } = openTestDatabase();
  const broken: Database = {
    ...db,
    execSync: (sql) => {
      if (sql === failing) throw new Error('disk full');
      db.execSync(sql);
    },
  };

  expect(() => migrate(broken, ['CREATE TABLE first (id INTEGER)'])).toThrow('disk full');

  expect(version(db)).toBe(0);
  expect(schema(db)).toEqual([]);
});

test('the original error survives a failing rollback', () => {
  const { db } = openTestDatabase();
  const broken: Database = {
    ...db,
    execSync: (sql) => {
      if (sql === 'ROLLBACK') throw new Error('rollback failed');
      db.execSync(sql);
    },
  };

  expect(() => migrate(broken, ['nonsense'])).toThrow('syntax error');
});

test('existing rows survive a later migration that rebuilds their parent table', () => {
  const db = withData();
  const exercises = rows(db, 'exercises');
  const entries = rows(db, 'entries');
  // The same connection, which the first run left with foreign keys on.
  expect(foreignKeys(db)).toBe(1);
  const rebuild = `
    CREATE TABLE new_exercises (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      name_key TEXT NOT NULL UNIQUE,
      ranking_measure TEXT NOT NULL,
      time_direction TEXT NOT NULL,
      last_measures TEXT NOT NULL
    ) STRICT;
    INSERT INTO new_exercises SELECT * FROM exercises;
    DROP TABLE exercises;
    ALTER TABLE new_exercises RENAME TO exercises;
  `;

  migrate(db, [...migrations, rebuild]);

  expect(version(db)).toBe(migrations.length + 1);
  expect(rows(db, 'exercises')).toEqual(exercises);
  expect(rows(db, 'entries')).toEqual(entries);
});

test('an entry without an exercise is rejected', () => {
  const { db } = openTestDatabase();
  migrate(db, migrations);

  expect(() =>
    db.execSync(
      "INSERT INTO entries (exercise_id, date, reps, saved_at) VALUES (9, '2026-01-02', 1, 1)",
    ),
  ).toThrow('FOREIGN KEY');
});

test('a second exercise with the same name key is rejected', () => {
  const db = withData();

  expect(() =>
    db.execSync(`INSERT INTO exercises (name, name_key, ranking_measure, last_measures)
      VALUES ('BACK SQUAT', 'back squat', 'weight', '["weight","reps"]')`),
  ).toThrow('UNIQUE');
});

test('an exercise with entries cannot be deleted, so no entry is lost with it', () => {
  const db = withData();

  expect(() => db.execSync('DELETE FROM exercises')).toThrow('FOREIGN KEY');
  expect(rows(db, 'entries')).toHaveLength(2);
});

test.each([
  ['an impossible date', 'date, reps', "'2026-02-30', 1"],
  ['a badly written date', 'date, reps', "'2026-1-2', 1"],
  ['zero reps', 'date, reps', "'2026-01-02', 0"],
  ['a weight without reps', 'date, weight', "'2026-01-02', 100"],
  ['a distance without a unit', 'date, distance', "'2026-01-02', 500"],
  ['no measures', 'date', "'2026-01-02'"],
])('an entry with %s is rejected', (_, columns, values) => {
  const db = withData();

  expect(() =>
    db.execSync(`INSERT INTO entries (exercise_id, saved_at, ${columns}) VALUES (1, 1, ${values})`),
  ).toThrow('CHECK');
});
