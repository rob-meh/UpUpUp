import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { colors, sizes } from '../../ui/theme';
import {
  EMBERS,
  emberKeyframes,
  FIRE_HEIGHT,
  FIRE_MS,
  fireKeyframes,
  fireSize,
  FRAME_COUNT,
  FRAME_MS,
  frameOffset,
  LOOP_TO,
  PLAYED,
  SHEET,
  STILL_FRAME,
} from './flames';

const SCREENS = [
  { width: 375, height: 667 },
  { width: 390, height: 844 },
];
const ascending = (times: number[]) => times.every((time, i) => i === 0 || time > times[i - 1]!);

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

test('the picture has the size that the frames are cut from', () => {
  const file = readFileSync(join(__dirname, 'fire.webp'));
  expect(file.toString('latin1', 8, 16)).toBe('WEBPVP8X');
  const { columns, rows, frame, gutter } = SHEET;
  expect(file.readUIntLE(24, 3) + 1).toBe(columns * (frame.width + 2 * gutter));
  expect(file.readUIntLE(27, 3) + 1).toBe(rows * (frame.height + 2 * gutter));
  // It ships with the app.
  expect(file.length).toBeLessThan(1.5 * 1024 * 1024);
});

test('it plays every frame once, then repeats the burn without the blast', () => {
  expect(PLAYED.slice(0, FRAME_COUNT)).toEqual(Array.from({ length: FRAME_COUNT }, (_, i) => i));
  expect(PLAYED[FRAME_COUNT]).toBe(LOOP_TO);
  expect(PLAYED.every((frame) => frame >= 0 && frame < FRAME_COUNT)).toBe(true);
  expect(STILL_FRAME).toBeLessThan(FRAME_COUNT);
});

test('the fire outlasts the "HELL YEA!" it is behind', () => {
  expect(FIRE_MS).toBeGreaterThan(sizes.hellYea.showMs);
  expect(PLAYED.length * FRAME_MS).toBeCloseTo(FIRE_MS);
});

test.each(SCREENS)('on $width × $height, every frame fills the window exactly', (screen) => {
  const { fire, sheet } = fireSize(screen);
  expect(fire).toEqual({ width: screen.width, height: screen.height * FIRE_HEIGHT });
  for (let index = 0; index < FRAME_COUNT; index++) {
    const { x, y } = frameOffset(index, fire);
    // The window never shows past the sheet's edges.
    expect(x).toBeLessThan(0);
    expect(y).toBeLessThan(0);
    expect(x + sheet.width).toBeGreaterThan(fire.width);
    expect(y + sheet.height).toBeGreaterThan(fire.height);
  }
  // The next frame is one frame and two gutters further, or on the next row.
  const pixel = fire.width / SHEET.frame.width;
  expect(frameOffset(0, fire).x - frameOffset(1, fire).x).toBeCloseTo(278 * pixel);
  expect(frameOffset(SHEET.columns, fire).x).toBe(frameOffset(0, fire).x);
});

test('a frame holds still until the next one', () => {
  const { fire } = fireSize(SCREENS[0]!);
  const { times, x, y } = fireKeyframes(fire);
  expect(ascending(times)).toBe(true);
  expect(times[0]).toBe(0);
  expect(times.at(-1)).toBeLessThanOrEqual(FIRE_MS);
  expect([x.length, y.length]).toEqual([times.length, times.length]);
  PLAYED.forEach((frame, tick) => {
    const at = frameOffset(frame, fire);
    expect([x[2 * tick], x[2 * tick + 1]]).toEqual([at.x, at.x]);
    expect([y[2 * tick], y[2 * tick + 1]]).toEqual([at.y, at.y]);
    // The jump is far shorter than the 8 ms that a screen shows one picture.
    if (tick > 0) expect(times[2 * tick]! - times[2 * tick - 1]!).toBeLessThan(0.1);
  });
});

test.each([60, 120])('at %d Hz, the screen never refreshes near a jump', (hz) => {
  const { times } = fireKeyframes(fireSize(SCREENS[0]!).fire);
  const refresh = 1000 / hz;
  for (let next = 2; next < times.length; next += 2) {
    const [from, to] = [times[next - 1]!, times[next]!];
    const before = Math.floor(from / refresh) * refresh;
    expect(from - before).toBeGreaterThan(1);
    // The first refresh after `before` is also the first one after the jump.
    expect(before + refresh - to).toBeGreaterThan(1);
  }
  // And each frame shows for equally many refreshes.
  const shown = PLAYED.map(() => 0);
  for (let tick = 0; tick * refresh < FIRE_MS - 1; tick++) {
    shown[times.findLastIndex((time) => time <= tick * refresh) >> 1]! += 1;
  }
  expect(new Set(shown)).toEqual(new Set([hz / 30]));
});

test('embers start out of sight, fly up and are gone by the end', () => {
  for (const ember of EMBERS) {
    const { times, x, y, opacity } = emberKeyframes(ember, SCREENS[1]!);
    expect(ascending(times)).toBe(true);
    expect([x.length, y.length, opacity.length]).toEqual(Array(3).fill(times.length));
    expect(times.at(-1)).toBeLessThanOrEqual(FIRE_MS);
    expect(opacity[0]).toBe(0);
    expect(opacity.at(-1)).toBe(0);
    expect(y.every((up, i) => i === 0 || up < y[i - 1]!)).toBe(true);
  }
  // Their delays are used as React keys.
  expect(new Set(EMBERS.map(({ delayMs }) => delayMs)).size).toBe(EMBERS.length);
});

test('the text can be read over anything', () => {
  const { hellYeaText, hellYeaOutline, steel } = colors;
  // Whatever is behind it, a color can't be within 3:1 of both when they are 9:1 apart.
  expect(contrast(hellYeaText, hellYeaOutline)).toBeGreaterThanOrEqual(9);
  expect(contrast(hellYeaText, steel)).toBeGreaterThanOrEqual(3);
});
