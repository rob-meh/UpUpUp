// Temporary: proves that a failing check shows red. Reverted in the next commit.
const unused: number = 'not a number';

test('fails on purpose', () => {
  expect(1).toBe(2);
});
