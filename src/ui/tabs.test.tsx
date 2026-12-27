import { openDatabaseSync } from 'expo-sqlite';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { migrations } from '../db/migrations';

// The root layout opens the database, and `expo-sqlite` only works on a phone.
jest.mock('expo-sqlite', () => {
  const { openTestDatabase } =
    jest.requireActual<typeof import('../db/testDatabase')>('../db/testDatabase');
  const { db } = openTestDatabase();
  return { openDatabaseSync: () => db };
});

const header = (name: string) => screen.getByRole('header', { name });
const tab = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });

test('opens on PRs with three tabs', async () => {
  const app = await renderRouter('./src/app');

  expect(app.getPathname()).toBe('/');
  expect(header('PRs')).toBeOnTheScreen();
  for (const name of ['PRs', 'Counter', 'Plates']) {
    expect(tab(name)).toBeOnTheScreen();
  }
});

test.each([
  ['Counter', '/counter'],
  ['Plates', '/plates'],
])('the %s tab shows its title', async (name, path) => {
  const app = await renderRouter('./src/app');

  await fireEvent.press(tab(name));

  expect(app.getPathname()).toBe(path);
  expect(header(name)).toBeOnTheScreen();
});

test('migrates the database at startup', async () => {
  await renderRouter('./src/app');

  const database = openDatabaseSync('upupup.db');
  expect(database.getFirstSync('PRAGMA user_version')).toEqual({
    user_version: migrations.length,
  });
});
