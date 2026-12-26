// For tests only: Node's SQLite in the shape of `expo-sqlite`. The app must not import this,
// because `node:sqlite` doesn't exist on a phone.

import { DatabaseSync } from 'node:sqlite';

import type { Database } from './migrate';

export function openTestDatabase(): { db: Database; sqlite: DatabaseSync } {
  // Off, as on a phone; Node turns them on by default.
  const sqlite = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
  const db: Database = {
    execSync: (sql) => sqlite.exec(sql),
    getFirstSync: <T>(sql: string) => (sqlite.prepare(sql).get() as T | undefined) ?? null,
    getAllSync: <T>(sql: string) => sqlite.prepare(sql).all() as T[],
  };
  return { db, sqlite };
}
