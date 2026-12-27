// Runs before every test file. Rendering the app opens the database, and `expo-sqlite` only works
// on a phone, so tests get an in-memory one. A test file's own `jest.mock` replaces this.
// Each file has one database: rows saved in one test are still there in the file's later tests.

jest.mock('expo-sqlite', () => {
  const { openTestDatabase } =
    jest.requireActual<typeof import('./testDatabase')>('./testDatabase');
  const { db } = openTestDatabase();
  return { openDatabaseSync: () => db };
});

// The key-value store, kept in memory. Like the database, it lasts for the whole test file.
jest.mock('expo-sqlite/kv-store', () => {
  const items = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => items.get(key) ?? null,
      setItemSync: (key: string, value: string) => void items.set(key, value),
      removeItemSync: (key: string) => items.delete(key),
      clearSync: () => {
        items.clear();
        return true;
      },
    },
  };
});
