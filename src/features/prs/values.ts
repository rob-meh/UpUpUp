// Parsing and display of weights, counts, times and distances (SPEC.md 4.3).
// Parsers return null for invalid input. Values are kept as plain numbers.

export type DistanceUnit = 'm' | 'km' | 'mi';

const METERS_PER_UNIT: Record<DistanceUnit, number> = { m: 1, km: 1000, mi: 1609.344 };

/**
 * A number above zero with at most `maxDecimals` decimal places. A comma is a decimal point,
 * never a thousands separator: some regions' decimal keypad has no point.
 */
function parsePositive(text: string, maxDecimals: number): number | null {
  const typed = text.trim().replace(',', '.');
  const match = /^(\d*)(?:\.(\d*))?$/.exec(typed);
  if (!match || (match[2] ?? '').length > maxDecimals) return null;
  const value = Number(typed);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function parseWeight(text: string): number | null {
  return parsePositive(text, 1);
}

/** Reps and calories: a whole number above zero. */
export function parseCount(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const value = Number(text);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function formatWeight(pounds: number): string {
  return String(pounds);
}

function joinTime(hours: number, minutes: number, seconds: number): string {
  const ss = String(seconds).padStart(2, '0');
  if (hours === 0) return `${minutes}:${ss}`;
  return `${hours}:${String(minutes).padStart(2, '0')}:${ss}`;
}

/** Splits typed digits from the right into hours, minutes and seconds. */
function splitTimeDigits(digits: string) {
  const significant = digits.replace(/^0+/, '');
  if (!/^\d+$/.test(digits) || significant.length > 6) return null;
  const value = Number(significant);
  return {
    hours: Math.floor(value / 10000),
    minutes: Math.floor(value / 100) % 100,
    seconds: value % 100,
  };
}

/** What to show while typing: `175` reads `1:75`, because the next digit may fix it. */
export function formatTimeDigits(digits: string): string {
  const parts = splitTimeDigits(digits);
  return parts ? joinTime(parts.hours, parts.minutes, parts.seconds) : '';
}

/** Typed digits to seconds. Without hours, minutes may go up to 99. */
export function parseTimeDigits(digits: string): number | null {
  const parts = splitTimeDigits(digits);
  if (!parts) return null;
  const { hours, minutes, seconds } = parts;
  if (seconds > 59 || (hours > 0 && minutes > 59)) return null;
  const total = hours * 3600 + minutes * 60 + seconds;
  return total > 0 ? total : null;
}

export function formatTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  return joinTime(hours, minutes, totalSeconds % 60);
}

/** The number as typed. The unit is chosen and stored separately. */
export function parseDistance(text: string): number | null {
  return parsePositive(text, 2);
}

export function formatDistance(value: number, unit: DistanceUnit): string {
  return `${value} ${unit}`;
}

/** For comparing and grouping only. Rounded so that float error can't split equal lengths. */
export function distanceInMeters(value: number, unit: DistanceUnit): number {
  return Math.round(value * METERS_PER_UNIT[unit] * 1e5) / 1e5;
}
