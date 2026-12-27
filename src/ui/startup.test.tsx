import { openDatabaseSync } from 'expo-sqlite';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

// Its own file: the app keeps its database once opened, so here it must not have opened yet.
jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

test('shows the error when the database fails to open, and Retry tries again', async () => {
  const { openTestDatabase } =
    jest.requireActual<typeof import('../db/testDatabase')>('../db/testDatabase');
  const open = jest.mocked(openDatabaseSync);
  open.mockImplementation(() => {
    throw new Error('disk full');
  });
  // React logs every error that a boundary catches.
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});

  await renderRouter('./src/app');

  expect(screen.getByText(/disk full/)).toBeOnTheScreen();
  expect(screen.queryByRole('header', { name: 'PRs' })).not.toBeOnTheScreen();

  open.mockReturnValue(openTestDatabase().db as never);
  await fireEvent.press(screen.getByText('Retry'));

  expect(screen.getByRole('header', { name: 'PRs' })).toBeOnTheScreen();
  log.mockRestore();
});
