// Runs the numbered migrations. It imports nothing from Expo, so tests can run it on Node's SQLite.

export type SqlValue = string | number | null;

/** The part of a database that the app uses. `expo-sqlite`'s database fits it as it is. */
export type Database = {
  execSync(sql: string): void;
  runSync(sql: string, ...params: SqlValue[]): { lastInsertRowId: number };
  getFirstSync<T>(sql: string, ...params: SqlValue[]): T | null;
  getAllSync<T>(sql: string, ...params: SqlValue[]): T[];
  /** Commits what `task` did, or rolls all of it back if it throws. */
  withTransactionSync(task: () => void): void;
};

/**
 * Brings the database up to date. The migration at index 0 is number 1, and the database keeps
 * the last number it ran in `user_version`. A database from a newer app is left untouched.
 */
export function migrate(db: Database, migrations: readonly string[]): void {
  // Off while migrating, so a migration can rebuild a table that other rows point to.
  // SQLite ignores this pragma inside a transaction, so it is set outside.
  db.execSync('PRAGMA foreign_keys = OFF');
  try {
    const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
    const done = row?.user_version ?? 0;
    for (const [index, sql] of migrations.entries()) {
      if (index >= done) run(db, sql, index + 1);
    }
  } finally {
    db.execSync('PRAGMA foreign_keys = ON');
  }
}

/** Runs one migration fully or not at all. */
function run(db: Database, sql: string, version: number): void {
  db.execSync('BEGIN');
  try {
    db.execSync(sql);
    if (db.getAllSync('PRAGMA foreign_key_check').length > 0) {
      throw new Error(`Migration ${version} leaves rows that point to nothing`);
    }
    db.execSync(`PRAGMA user_version = ${version}`);
    db.execSync('COMMIT');
  } catch (error) {
    try {
      db.execSync('ROLLBACK');
    } catch {
      // SQLite may already have rolled back. Keep the original error.
    }
    throw error;
  }
}
