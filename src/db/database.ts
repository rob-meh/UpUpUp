import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import { migrate } from './migrate';
import { migrations } from './migrations';

let database: SQLiteDatabase | undefined;

/** The app's one database connection, opened and migrated on first use. */
export function openAppDatabase(): SQLiteDatabase {
  if (!database) {
    // Never change this name: the data lives in this file, and a new name starts an empty one.
    const opened = openDatabaseSync('upupup.db');
    migrate(opened, migrations);
    // Kept only now, so a database that failed to migrate is never handed out.
    database = opened;
  }
  return database;
}
