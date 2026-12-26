import { openDatabaseSync } from 'expo-sqlite';

import { openAppDatabase } from './database';
import { openTestDatabase } from './testDatabase';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

test('keeps the connection only once it has migrated', () => {
  const open = jest.mocked(openDatabaseSync);
  const failing = {
    execSync: () => {
      throw new Error('disk full');
    },
  };
  const { db } = openTestDatabase();
  open.mockReturnValueOnce(failing as never).mockReturnValue(db as never);

  expect(() => openAppDatabase()).toThrow('disk full');
  expect(openAppDatabase()).toBe(db);
  expect(openAppDatabase()).toBe(db);
  expect(open).toHaveBeenCalledTimes(2);
  // A different name would open an empty database.
  expect(open).toHaveBeenCalledWith('upupup.db');
});
