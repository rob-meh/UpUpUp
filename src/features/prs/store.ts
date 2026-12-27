// Saving and loading exercises and their entries (SPEC.md 4.4 and 7).

import type { Database } from '../../db/migrate';
import { cleanName, nameKey } from './names';
import type { Entry, Measure, Ranking } from './ranking';

export type NewEntry = Omit<Entry, 'savedAt'> & { notes: string | null };

export type StoredEntry = Entry & { id: number; notes: string | null };

export type Exercise = {
  id: number;
  /** As first typed. */
  name: string;
  ranking: Ranking;
  /** The measures that were on at the last save. */
  lastMeasures: Measure[];
  /** Newest date first, then last saved. */
  entries: StoredEntry[];
};

export type Save = {
  name: string;
  entry: NewEntry;
  /** The measures that are on, including ones left blank. */
  measures: readonly Measure[];
  /** Only used when the exercise is new. */
  ranking: Ranking;
};

type ExerciseRow = {
  id: number;
  name: string;
  ranking_measure: Measure;
  time_direction: Ranking['timeDirection'];
  last_measures: string;
};

type EntryRow = StoredEntry & { exerciseId: number };

const EXERCISES = 'SELECT id, name, ranking_measure, time_direction, last_measures FROM exercises';

// Named for `Entry` in `ranking.ts`, which is camelCase.
const ENTRIES = `SELECT id, exercise_id AS exerciseId, date, weight, reps, time, calories, distance,
  distance_unit AS distanceUnit, notes, saved_at AS savedAt
  FROM entries`;

const NEWEST_FIRST = 'ORDER BY date DESC, saved_at DESC, id DESC';

function checkFinite(entry: NewEntry) {
  // SQLite would store NaN as null, and Infinity would be the best forever.
  if (Object.values(entry).some((value) => typeof value === 'number' && !Number.isFinite(value))) {
    throw new Error('The entry has a number that is not finite');
  }
}

function checkRanked(entry: NewEntry, rankedBy: Measure) {
  if (entry[rankedBy] === null) {
    throw new Error(`The entry has no ${rankedBy}, which the exercise is ranked by`);
  }
}

/**
 * Saves a new entry, creating the exercise if its name is new. It all happens or none of it does.
 * Throws if the measure the exercise is ranked by is off or has no value, or a number isn't finite.
 */
export function saveEntry(
  db: Database,
  { name, entry, measures, ranking }: Save,
  now = Date.now(),
): { exerciseId: number; entryId: number } {
  checkFinite(entry);
  const saved = { exerciseId: 0, entryId: 0 };
  db.withTransactionSync(() => {
    const key = nameKey(name);
    const existing = db.getFirstSync<{ id: number; ranking_measure: Measure }>(
      'SELECT id, ranking_measure FROM exercises WHERE name_key = ?',
      key,
    );
    const rankedBy = existing?.ranking_measure ?? ranking.measure;
    if (!measures.includes(rankedBy)) {
      throw new Error(`The ranking measure, ${rankedBy}, is not turned on`);
    }
    checkRanked(entry, rankedBy);

    const lastMeasures = JSON.stringify(measures);
    if (existing) {
      db.runSync('UPDATE exercises SET last_measures = ? WHERE id = ?', lastMeasures, existing.id);
      saved.exerciseId = existing.id;
    } else {
      saved.exerciseId = db.runSync(
        `INSERT INTO exercises (name, name_key, ranking_measure, time_direction, last_measures)
          VALUES (?, ?, ?, ?, ?)`,
        cleanName(name),
        key,
        ranking.measure,
        ranking.timeDirection,
        lastMeasures,
      ).lastInsertRowId;
    }

    saved.entryId = db.runSync(
      `INSERT INTO entries (exercise_id, date, weight, reps, time, calories, distance,
        distance_unit, notes, saved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      saved.exerciseId,
      entry.date,
      entry.weight,
      entry.reps,
      entry.time,
      entry.calories,
      entry.distance,
      entry.distanceUnit,
      entry.notes,
      now,
    ).lastInsertRowId;
  });
  return saved;
}

/**
 * Replaces the values of one of the exercise's entries. The exercise itself is not changed, so the
 * next New PR starts with the same measures (SPEC.md 4.3). Throws if the entry isn't the
 * exercise's, the measure it is ranked by has no value, or a number isn't finite.
 */
export function updateEntry(
  db: Database,
  exerciseId: number,
  entryId: number,
  entry: NewEntry,
  now = Date.now(),
): void {
  checkFinite(entry);
  db.withTransactionSync(() => {
    const existing = db.getFirstSync<{ ranking_measure: Measure }>(
      `SELECT ranking_measure FROM entries JOIN exercises ON exercises.id = entries.exercise_id
        WHERE entries.id = ? AND exercise_id = ?`,
      entryId,
      exerciseId,
    );
    if (!existing) throw new Error('The exercise has no such entry');
    checkRanked(entry, existing.ranking_measure);

    db.runSync(
      `UPDATE entries SET date = ?, weight = ?, reps = ?, time = ?, calories = ?, distance = ?,
        distance_unit = ?, notes = ?, saved_at = ? WHERE id = ? AND exercise_id = ?`,
      entry.date,
      entry.weight,
      entry.reps,
      entry.time,
      entry.calories,
      entry.distance,
      entry.distanceUnit,
      entry.notes,
      now,
      entryId,
      exerciseId,
    );
  });
}

/**
 * Deletes one of the exercise's entries, and the exercise too if that was its last one. It all
 * happens or none of it does. Throws if the entry isn't the exercise's.
 */
export function deleteEntry(db: Database, exerciseId: number, entryId: number): void {
  db.withTransactionSync(() => {
    const existing = db.getFirstSync(
      'SELECT id FROM entries WHERE id = ? AND exercise_id = ?',
      entryId,
      exerciseId,
    );
    if (!existing) throw new Error('The exercise has no such entry');

    // The entry first: the exercise can't go while an entry points to it.
    db.runSync('DELETE FROM entries WHERE id = ? AND exercise_id = ?', entryId, exerciseId);
    db.runSync(
      `DELETE FROM exercises WHERE id = ?
        AND NOT EXISTS (SELECT 1 FROM entries WHERE exercise_id = ?)`,
      exerciseId,
      exerciseId,
    );
  });
}

// The column of `entries` that holds each measure. Only these go into the SQL below.
const MEASURE_COLUMNS: Record<Measure, string> = {
  weight: 'weight',
  reps: 'reps',
  time: 'time',
  calories: 'calories',
  distance: 'distance',
};

/**
 * Changes what the exercise is ranked by. No entry is changed. Throws, leaving the ranking as it
 * was, if there is no such exercise or one of its entries lacks the measure.
 */
export function changeRanking(
  db: Database,
  exerciseId: number,
  { measure, timeDirection }: Ranking,
): void {
  db.withTransactionSync(() => {
    if (!db.getFirstSync('SELECT id FROM exercises WHERE id = ?', exerciseId)) {
      throw new Error('There is no such exercise');
    }
    const lacking = db.getFirstSync(
      `SELECT id FROM entries WHERE exercise_id = ? AND ${MEASURE_COLUMNS[measure]} IS NULL`,
      exerciseId,
    );
    if (lacking) throw new Error(`Not every entry has ${measure}`);

    db.runSync(
      'UPDATE exercises SET ranking_measure = ?, time_direction = ? WHERE id = ?',
      measure,
      timeDirection,
      exerciseId,
    );
  });
}

function toExercise(row: ExerciseRow, entries: readonly EntryRow[]): Exercise {
  return {
    id: row.id,
    name: row.name,
    ranking: { measure: row.ranking_measure, timeDirection: row.time_direction },
    lastMeasures: JSON.parse(row.last_measures) as Measure[],
    entries: entries.map(({ exerciseId, ...entry }) => entry),
  };
}

const lastSaved = (exercise: Exercise) =>
  Math.max(0, ...exercise.entries.map((entry) => entry.savedAt));

/** Every exercise with its entries, the most recently saved first. */
export function loadExercises(db: Database): Exercise[] {
  const entries = new Map<number, EntryRow[]>();
  for (const entry of db.getAllSync<EntryRow>(`${ENTRIES} ${NEWEST_FIRST}`)) {
    const list = entries.get(entry.exerciseId);
    if (list) list.push(entry);
    else entries.set(entry.exerciseId, [entry]);
  }
  return db
    .getAllSync<ExerciseRow>(EXERCISES)
    .map((row) => toExercise(row, entries.get(row.id) ?? []))
    .sort((a, b) => lastSaved(b) - lastSaved(a) || b.id - a.id);
}

/** One exercise with its entries, or null if there is none with that id. */
export function loadExercise(db: Database, id: number): Exercise | null {
  const row = db.getFirstSync<ExerciseRow>(`${EXERCISES} WHERE id = ?`, id);
  if (!row) return null;
  const entries = db.getAllSync<EntryRow>(`${ENTRIES} WHERE exercise_id = ? ${NEWEST_FIRST}`, id);
  return toExercise(row, entries);
}

/** The exercise with this name, ignoring case and extra spaces. */
export function findExercise(db: Database, name: string): Exercise | null {
  const row = db.getFirstSync<{ id: number }>(
    'SELECT id FROM exercises WHERE name_key = ?',
    nameKey(name),
  );
  return row ? loadExercise(db, row.id) : null;
}
