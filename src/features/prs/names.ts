// Exercise names (SPEC.md 4.4): matched ignoring case and extra spaces.

/** A name as it is stored and shown: trimmed, with single spaces. */
export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/**
 * Two names with the same key are the same exercise. Built here because SQLite only ignores the
 * case of A to Z. NFC makes an accented letter the same however it was typed or pasted.
 */
export function nameKey(name: string): string {
  return cleanName(name).normalize('NFC').toLowerCase();
}

const MOST_SUGGESTIONS = 4;

/**
 * The past names to offer for what is typed: those containing it, in the order given, leaving out
 * the exercise already named. Nothing until something is typed.
 */
export function suggestNames(names: readonly string[], typed: string): string[] {
  const wanted = nameKey(typed);
  if (wanted === '') return [];
  return names
    .filter((name) => nameKey(name) !== wanted && nameKey(name).includes(wanted))
    .slice(0, MOST_SUGGESTIONS);
}
