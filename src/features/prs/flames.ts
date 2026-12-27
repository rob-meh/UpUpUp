/**
 * The fire behind "HELL YEA!" (SPEC.md 4.5). `fire.webp` holds its frames in a grid, like a strip
 * of film: a blast, then a burn whose end runs into its start. It is a simulation we made for this
 * app. Nothing here is random, so every show is the same and tests are too.
 */
export const SHEET = {
  columns: 8,
  rows: 8,
  /** One frame, in the picture's pixels, and the gutter around it that is never shown. */
  frame: { width: 270, height: 350 },
  gutter: 4,
} as const;

export const FRAME_COUNT = SHEET.columns * SHEET.rows;
export const FRAME_MS = 1000 / 30;
/** The frame that comes after the last one. */
export const LOOP_TO = 36;
/** The one that Reduce Motion shows. */
export const STILL_FRAME = 45;
/**
 * Longer than "HELL YEA!" shows, because it stays on screen while the exercise slides in. The fire
 * must not freeze then.
 */
export const FIRE_MS = 3000;
/** How much of the screen's height a frame covers. The blast nearly fills it. */
export const FIRE_HEIGHT = 0.6;

type Size = { width: number; height: number };

/** The fire's size on the screen, and the size of the whole sheet at that scale, in points. */
export function fireSize(screen: Size) {
  const fire = { width: screen.width, height: screen.height * FIRE_HEIGHT };
  const { columns, rows, frame, gutter } = SHEET;
  return {
    fire,
    sheet: {
      width: (columns * (frame.width + 2 * gutter) * fire.width) / frame.width,
      height: (rows * (frame.height + 2 * gutter) * fire.height) / frame.height,
    },
  };
}

/** How far to move the sheet so that only this frame shows. */
export function frameOffset(index: number, fire: Size) {
  const { columns, frame, gutter } = SHEET;
  const column = index % columns;
  const row = Math.floor(index / columns);
  return {
    x: (-(column * (frame.width + 2 * gutter) + gutter) * fire.width) / frame.width,
    y: (-(row * (frame.height + 2 * gutter) + gutter) * fire.height) / frame.height,
  };
}

/** The frame that shows at each tick of `FRAME_MS`. */
export const PLAYED = Array.from({ length: Math.round(FIRE_MS / FRAME_MS) }, (_, tick) =>
  tick < FRAME_COUNT ? tick : LOOP_TO + ((tick - FRAME_COUNT) % (FRAME_COUNT - LOOP_TO)),
);

// Animations glide between two points. Here every frame holds until just before the next one.
const JUMP_MS = 0.01;
/**
 * How long before the screen's refresh a jump falls: half the time between two at 120 Hz. On the
 * refresh itself, the screen could catch the sheet halfway through its jump.
 */
const EARLY_MS = 1000 / 240;

/** The sheet's movement. It jumps from frame to frame. */
export function fireKeyframes(fire: Size) {
  const offsets = PLAYED.map((frame) => frameOffset(frame, fire));
  const startOf = (tick: number) => (tick === 0 ? 0 : tick * FRAME_MS - EARLY_MS);
  return {
    times: offsets.flatMap((_, tick) => [startOf(tick), startOf(tick + 1) - JUMP_MS]),
    x: offsets.flatMap(({ x }) => [x, x]),
    y: offsets.flatMap(({ y }) => [y, y]),
  };
}

/** A spark that flies up out of the fire. */
export type Ember = {
  /** Where it starts, from the left, and how far it flies: fractions of the screen. */
  x: number;
  rise: number;
  /** Points. */
  size: number;
  drift: number;
  delayMs: number;
  lifeMs: number;
};

// Many in the blast, then a few at a time.
export const EMBERS: readonly Ember[] = [
  { x: 0.08, rise: 0.78, size: 6, drift: 26, delayMs: 60, lifeMs: 900 },
  { x: 0.2, rise: 0.62, size: 4, drift: -18, delayMs: 120, lifeMs: 800 },
  { x: 0.33, rise: 0.7, size: 4, drift: 22, delayMs: 90, lifeMs: 1000 },
  { x: 0.47, rise: 0.55, size: 6, drift: -24, delayMs: 160, lifeMs: 850 },
  { x: 0.61, rise: 0.72, size: 4, drift: 16, delayMs: 70, lifeMs: 950 },
  { x: 0.74, rise: 0.6, size: 6, drift: -20, delayMs: 140, lifeMs: 900 },
  { x: 0.86, rise: 0.82, size: 4, drift: -28, delayMs: 50, lifeMs: 1000 },
  { x: 0.95, rise: 0.66, size: 6, drift: -14, delayMs: 180, lifeMs: 850 },
  { x: 0.14, rise: 0.7, size: 4, drift: 20, delayMs: 620, lifeMs: 1200 },
  { x: 0.68, rise: 0.64, size: 4, drift: 24, delayMs: 760, lifeMs: 1100 },
  { x: 0.4, rise: 0.58, size: 6, drift: -16, delayMs: 980, lifeMs: 1200 },
  { x: 0.9, rise: 0.74, size: 4, drift: -22, delayMs: 1120, lifeMs: 1200 },
  { x: 0.26, rise: 0.66, size: 4, drift: 18, delayMs: 1380, lifeMs: 1200 },
  { x: 0.55, rise: 0.6, size: 6, drift: 14, delayMs: 1560, lifeMs: 1200 },
  { x: 0.8, rise: 0.7, size: 4, drift: -18, delayMs: 1700, lifeMs: 1200 },
];

const EMBER_POINTS = Array.from({ length: 13 }, (_, i) => i / 12);

/** An ember's flight: fast at first, swaying, and gone by the end. */
export function emberKeyframes({ rise, drift, delayMs, lifeMs }: Ember, screen: Size) {
  return {
    times: EMBER_POINTS.map((part) => delayMs + part * lifeMs),
    x: EMBER_POINTS.map((part) => drift * (part + 0.35 * Math.sin(part * 9))),
    y: EMBER_POINTS.map((part) => -rise * screen.height * (1 - (1 - part) ** 1.8)),
    opacity: EMBER_POINTS.map((part) => (part === 0 ? 0 : 1 - part ** 2)),
  };
}
