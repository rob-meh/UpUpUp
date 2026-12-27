import { colors, sizes } from '../../ui/theme';
import { FLAMES, FLAMES_MS, flameKeyframes, LAYERS, placeFlame, REST, RISE_MS } from './flames';

const SCREENS = [
  { width: 375, height: 667 },
  { width: 390, height: 844 },
];
// Every flame in every layer on every screen, with its movement.
const all = SCREENS.flatMap((screen) =>
  Object.values(LAYERS).flatMap((layer) =>
    FLAMES.map((flame) => {
      const place = placeFlame(flame, layer, screen);
      const moves = flameKeyframes(flame, layer, place.height);
      // How far each moment's tip is above the bottom edge. A lean only lowers it.
      const below = place.height - flame.peak * layer.height * screen.height;
      const tips = moves.times.map((_, i) => place.height * moves.stretch[i]! - moves.down[i]!);
      return { screen, layer, flame, place, moves, tips: tips.map((tip) => tip - below), below };
    }),
  ),
);

/** WCAG contrast of two hex colors. */
function contrast(a: string, b: string) {
  const luminance = (hex: string) => {
    const [red, green, blue] = [1, 3, 5].map((at) => {
      const part = parseInt(hex.slice(at, at + 2), 16) / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
  };
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light! + 0.05) / (dark! + 0.05);
}

test('the times go up from 0 to the end, with a value for each', () => {
  for (const { moves } of all) {
    expect(moves.times[0]).toBe(0);
    expect(moves.times.at(-1)).toBe(FLAMES_MS);
    expect(moves.times.every((time, i) => i === 0 || time > moves.times[i - 1]!)).toBe(true);
    for (const values of [moves.down, moves.stretch, moves.lean]) {
      expect(values).toHaveLength(moves.times.length);
      expect(values.every(Number.isFinite)).toBe(true);
    }
  }
});

test('the flames outlast the "HELL YEA!" they are behind', () => {
  expect(FLAMES_MS).toBeGreaterThan(sizes.hellYea.showMs);
});

test('every flame starts out of sight and has shot up within half a second', () => {
  for (const { flame, moves, tips } of all) {
    expect(tips[0]).toBeLessThanOrEqual(0);
    const up = moves.times.findIndex((time) => time >= flame.delayMs + RISE_MS);
    expect(moves.times[up]).toBeLessThanOrEqual(500);
    expect(moves.down.slice(up).every((down) => down === 0)).toBe(true);
  }
});

test('they keep moving to the end', () => {
  for (const { moves } of all) {
    const last = moves.stretch.slice(-10);
    expect(Math.max(...last) - Math.min(...last)).toBeGreaterThan(0.02);
  }
});

test('a tip never passes half the screen, or a third in the middle, flicker included', () => {
  for (const { screen, flame, tips } of all) {
    const middle = flame.x > 0.25 && flame.x < 0.75;
    expect(Math.max(...tips)).toBeLessThanOrEqual(screen.height * (middle ? 0.33 : 0.5) + 0.001);
  }
});

test('a base never shows above the bottom edge once its flame is up', () => {
  for (const { place, moves, below } of all) {
    // Leaning lifts one corner of the base.
    const lift = moves.lean.map(
      (lean) => (place.width / 2) * Math.sin((Math.abs(lean) * Math.PI) / 180),
    );
    expect(Math.max(...lift)).toBeLessThan(below);
    expect(Math.min(...moves.down)).toBe(0);
  }
});

test('the outer flames cover the full width', () => {
  for (const screen of SCREENS) {
    let covered = 0;
    for (const flame of FLAMES) {
      const { left, width } = placeFlame(flame, LAYERS.flameOuter, screen);
      expect(left).toBeLessThanOrEqual(covered);
      covered = left + width;
    }
    expect(covered).toBeGreaterThanOrEqual(screen.width);
  }
});

test('standing still, they are up and no taller than when they move', () => {
  expect(REST.down).toBe(0);
  expect(REST.stretch).toBeGreaterThan(0.8);
  expect(REST.stretch).toBeLessThanOrEqual(1);
});

test.each(['flameOuter', 'flameInner', 'flameCore'] as const)(
  'the text can be read on %s',
  (name) => {
    expect(contrast(colors[name], colors.onAccent)).toBeGreaterThanOrEqual(3);
  },
);
