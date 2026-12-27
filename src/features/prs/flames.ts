/**
 * The flames behind "HELL YEA!" (SPEC.md 4.5). They look random but are a fixed table, so every
 * show is the same and tests are too. Sizes are fractions of the screen.
 */
export type Flame = {
  /** The middle of its base, from the left. */
  x: number;
  width: number;
  /** The highest its tip ever gets, flicker included. */
  peak: number;
  delayMs: number;
  /** Flickers per second. */
  speed: number;
  /** Where in its flicker it starts, in turns, so neighbours are out of step. */
  phase: number;
  /** The picture's tip bends to the right. Mirrored, it bends to the left. */
  mirrored: boolean;
};

// Tall at the sides and low in the middle, which keeps most of the text on plain orange.
export const FLAMES: readonly Flame[] = [
  { x: 0.02, width: 0.4, peak: 0.5, delayMs: 40, speed: 2.1, phase: 0, mirrored: false },
  { x: 0.17, width: 0.32, peak: 0.36, delayMs: 0, speed: 2.8, phase: 0.45, mirrored: true },
  { x: 0.31, width: 0.32, peak: 0.27, delayMs: 110, speed: 2.4, phase: 0.8, mirrored: false },
  { x: 0.44, width: 0.3, peak: 0.33, delayMs: 60, speed: 3, phase: 0.2, mirrored: true },
  { x: 0.58, width: 0.32, peak: 0.24, delayMs: 140, speed: 2.6, phase: 0.6, mirrored: true },
  { x: 0.7, width: 0.3, peak: 0.32, delayMs: 20, speed: 2.3, phase: 0.05, mirrored: false },
  { x: 0.84, width: 0.32, peak: 0.39, delayMs: 90, speed: 2.9, phase: 0.35, mirrored: false },
  { x: 0.98, width: 0.4, peak: 0.48, delayMs: 30, speed: 2.2, phase: 0.7, mirrored: true },
];

/** One color of the fire. Each is every flame again, smaller and with its own flicker. */
export type Layer = { width: number; height: number; phase: number; speed: number };

// Back to front.
export const LAYERS = {
  flameOuter: { width: 1, height: 1, phase: 0, speed: 1 },
  flameInner: { width: 0.68, height: 0.66, phase: 0.3, speed: 1.2 },
  flameCore: { width: 0.4, height: 0.38, phase: 0.55, speed: 1.4 },
} as const satisfies Record<string, Layer>;

export const RISE_MS = 350;
/**
 * Longer than "HELL YEA!" shows, because it stays on screen while the exercise slides in. The
 * flames must not freeze then.
 */
export const FLAMES_MS = 3000;
/** Points below the screen's bottom edge, so a leaning flame never shows its base. */
export const BLEED = 24;

const STEP_MS = 50;
const REST_STRETCH = 0.88;
const FLICKER = 0.09;
const SWAY_DEGREES = 2.5;

const TIMES = Array.from({ length: FLAMES_MS / STEP_MS + 1 }, (_, i) => i * STEP_MS);

/** Where a flame is drawn, in points. Its size is the largest it gets. */
export function placeFlame(flame: Flame, layer: Layer, screen: { width: number; height: number }) {
  const width = flame.width * layer.width * screen.width;
  return {
    left: flame.x * screen.width - width / 2,
    width,
    height: flame.peak * layer.height * screen.height + BLEED,
  };
}

/**
 * The movement of a flame `height` points tall: at each of `times` (ms), how far down it is, how
 * stretched, and its lean. React Native draws straight lines between them.
 */
export function flameKeyframes(flame: Flame, layer: Layer, height: number) {
  const wave = (ms: number, speed: number) =>
    Math.sin(2 * Math.PI * ((ms / 1000) * speed * layer.speed + flame.phase + layer.phase));
  // 0 before it starts, 1 once it is up. Fast at first, like something thrown.
  const risen = (ms: number) => {
    const part = Math.min(Math.max((ms - flame.delayMs) / RISE_MS, 0), 1);
    return 1 - (1 - part) ** 3;
  };
  return {
    times: TIMES,
    down: TIMES.map((ms) => (1 - risen(ms)) * height),
    stretch: TIMES.map((ms) => {
      // It shoots up to its full height, then settles into the flicker.
      const settled = Math.min(Math.max((ms - flame.delayMs - RISE_MS) / RISE_MS, 0), 1);
      // Two waves that don't line up, so the flicker doesn't look like a pulse.
      const flicker = 0.65 * wave(ms, flame.speed) + 0.35 * wave(ms, flame.speed * 1.7);
      return 1 + settled * (REST_STRETCH - 1 + FLICKER * flicker);
    }),
    lean: TIMES.map((ms) => SWAY_DEGREES * wave(ms, flame.speed * 0.6)),
  };
}

/** How a flame stands with Reduce Motion on. */
export const REST = { down: 0, stretch: REST_STRETCH, lean: 0 } as const;
