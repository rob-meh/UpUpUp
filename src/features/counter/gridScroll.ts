/**
 * Where Grid has to scroll to. Down the rounds or across the columns, all items are one size,
 * with the same gap between.
 */

type View = {
  itemSize: number;
  gap: number;
  /** How far it is scrolled. */
  offset: number;
  /** The visible height or width. 0 until it is measured. */
  viewport: number;
};

/** The offset that brings the whole item into view, or null if there is nothing to do. */
export function offsetToReveal(index: number, { itemSize, gap, offset, viewport }: View) {
  if (viewport === 0) return null;
  const start = index * (itemSize + gap);
  if (start < offset) return start;
  const end = start + itemSize;
  return end > offset + viewport ? end - viewport : null;
}

/** The offset to keep after the content has shrunk: no further than its end. */
export function clampOffset(offset: number, contentLength: number, viewport: number): number {
  return Math.max(0, Math.min(offset, contentLength - viewport));
}
