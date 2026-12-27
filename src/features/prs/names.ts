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
