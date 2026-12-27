/** `YYYY-MM-DD` in the phone's time zone. `toISOString` would give the date in UTC. */
export function localDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Noon on a `YYYY-MM-DD` day in the phone's time zone. `new Date(text)` would read it as UTC. */
export function parseLocalDate(text: string): Date {
  const [year, month, day] = text.split('-').map(Number);
  return new Date(year!, month! - 1, day!, 12);
}

export function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

// Not `toLocaleDateString`, so the text doesn't change with the phone's language.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `YYYY-MM-DD` as `Dec 20, 2026`. */
export function formatDay(date: string): string {
  const day = parseLocalDate(date);
  return `${MONTHS[day.getMonth()]} ${day.getDate()}, ${day.getFullYear()}`;
}

/** `Today, Dec 24, 2026`, or `Dec 20, 2026` for any other day. Both arguments are `YYYY-MM-DD`. */
export function formatDate(date: string, today: string): string {
  const text = formatDay(date);
  return date === today ? `Today, ${text}` : text;
}
