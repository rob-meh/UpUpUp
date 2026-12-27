// For tests only: Node's SQLite in the shape of `expo-sqlite`. The app must not import this,
// because `node:sqlite` doesn't exist on a phone.

import { DatabaseSync } from 'node:sqlite';

import type { Database, SqlValue } from './migrate';

export function openTestDatabase(): { db: Database; sqlite: DatabaseSync } {
  // Off, as on a phone; Node turns them on by default.
  const sqlite = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
  const db: Database = {
    execSync: (sql) => sqlite.exec(sql),
    runSync: (sql, ...params) => {
      const { lastInsertRowid } = sqlite.prepare(sql).run(...params);
      return { lastInsertRowId: Number(lastInsertRowid) };
    },
    getFirstSync: <T>(sql: string, ...params: SqlValue[]) =>
      (sqlite.prepare(sql).get(...params) as T | undefined) ?? null,
    getAllSync: <T>(sql: string, ...params: SqlValue[]) =>
      sqlite.prepare(sql).all(...params) as T[],
    // The same steps as `expo-sqlite`'s.
    withTransactionSync: (task) => {
      try {
        sqlite.exec('BEGIN');
        task();
        sqlite.exec('COMMIT');
      } catch (error) {
        try {
          sqlite.exec('ROLLBACK');
        } catch {
          // SQLite may already have rolled back. Keep the original error.
        }
        throw error;
      }
    },
  };
  return { db, sqlite };
}
