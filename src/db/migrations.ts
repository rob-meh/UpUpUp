// Migration 1 is the first item, 2 the second, and so on.
// Never edit or remove one that has been merged; add a new one at the end.
export const migrations: readonly string[] = [
  `
CREATE TABLE exercises (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,             -- as first typed
  name_key TEXT NOT NULL UNIQUE CHECK (name_key <> ''),  -- trimmed, single spaces, lowercase
  ranking_measure TEXT NOT NULL
    CHECK (ranking_measure IN ('weight','reps','time','calories','distance')),
  time_direction TEXT NOT NULL DEFAULT 'faster'
    CHECK (time_direction IN ('faster','longer')),
  last_measures TEXT NOT NULL CHECK (json_valid(last_measures))
) STRICT;

CREATE TABLE entries (
  id INTEGER PRIMARY KEY,
  exercise_id INTEGER NOT NULL REFERENCES exercises (id),
  date TEXT NOT NULL CHECK (date IS date(date)),  -- YYYY-MM-DD
  weight REAL CHECK (weight > 0),                 -- lb
  reps INTEGER CHECK (reps > 0),
  time INTEGER CHECK (time > 0),                  -- seconds
  calories INTEGER CHECK (calories > 0),
  distance REAL CHECK (distance > 0),             -- as typed
  distance_unit TEXT CHECK (distance_unit IN ('m','km','mi')),
  notes TEXT,
  saved_at INTEGER NOT NULL,                      -- milliseconds, last saved
  CHECK (weight IS NULL OR reps IS NOT NULL),
  CHECK ((distance IS NULL) = (distance_unit IS NULL)),
  CHECK (coalesce(weight, reps, time, calories, distance) IS NOT NULL)
) STRICT;
  `,
];
