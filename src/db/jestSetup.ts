// Runs before every test file. Rendering the app opens the database, and `expo-sqlite` only works
// on a phone, so tests get an in-memory one. A test file's own `jest.mock` replaces this.

jest.mock('expo-sqlite', () => {
  const { openTestDatabase } =
    jest.requireActual<typeof import('./testDatabase')>('./testDatabase');
  const { db } = openTestDatabase();
  return { openDatabaseSync: () => db };
});
