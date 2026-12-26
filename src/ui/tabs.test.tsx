import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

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

// The simulator flow in .maestro/tabs.yaml finds things by these ids.
test('has the ids the simulator flow looks for', async () => {
  await renderRouter('./src/app');

  expect(screen.getByTestId('screen-title')).toHaveTextContent('PRs');
  for (const id of ['tab-prs', 'tab-counter', 'tab-plates']) {
    expect(screen.getByTestId(id)).toBeOnTheScreen();
  }
});
