/** Where Grid's rounds have to scroll to. All rows are one height, with the same gap between. */

type View = {
  rowHeight: number;
  gap: number;
  /** How far the rounds are scrolled. */
  offset: number;
  /** The visible height. 0 until it is measured. */
  height: number;
};

/** The offset that brings the whole row into view, or null if there is nothing to do. */
export function offsetToReveal(row: number, { rowHeight, gap, offset, height }: View) {
  if (height === 0) return null;
  const top = row * (rowHeight + gap);
  if (top < offset) return top;
  const bottom = top + rowHeight;
  return bottom > offset + height ? bottom - height : null;
}
