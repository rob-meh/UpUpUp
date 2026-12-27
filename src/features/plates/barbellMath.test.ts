import { sizes } from '../../ui/theme';
import { barbellLayout } from './barbellMath';
import { MAX_PER_SIDE, PLATES } from './plateMath';

// A 390 pt screen less 20 of padding on each side.
const WIDTH = 350;

test.each([0, 1, 2, 3])('%i plates per side fit at full size', (plates) => {
  const { naturalWidth, scale } = barbellLayout(plates, WIDTH);

  expect(naturalWidth).toBe(WIDTH);
  expect(scale).toBe(1);
});

test('plates take their room from the sleeve ends, not the shaft', () => {
  expect(barbellLayout(0, WIDTH).sleeveWidth).toBe(101);
  expect(barbellLayout(1, WIDTH).sleeveWidth).toBe(76);
  expect(barbellLayout(3, WIDTH).sleeveWidth).toBe(26);
});

test.each([
  [4, 384],
  [5, 434],
])('%i plates per side are too wide, so everything scales', (plates, width) => {
  const layout = barbellLayout(plates, WIDTH);

  expect(layout.sleeveWidth).toBe(sizes.plates.barbell.sleeveMinWidth);
  expect(layout.naturalWidth).toBe(width);
  expect(layout.scale).toBeCloseTo(WIDTH / width);
});

test('10 of every plate scales down to fit', () => {
  const layout = barbellLayout(PLATES.length * MAX_PER_SIDE, WIDTH);

  expect(layout.naturalWidth).toBe(4184);
  expect(layout.naturalWidth * layout.scale).toBeCloseTo(WIDTH);
});

test('3 plates per side still fit on a 375 pt screen', () => {
  expect(barbellLayout(3, 335).scale).toBe(1);
});
