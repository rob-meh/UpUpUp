/** Grid's column widths (SPEC.md 5.2). */

import { sizes } from '../../ui/theme';

const { grid: size, screenPadding } = sizes;

/** The room for the columns: what the round numbers and round totals leave of the window. */
export function columnsViewport(windowWidth: number): number {
  const sides = size.roundWidth + size.totalWidth + 2 * size.columnGap;
  return windowWidth - 2 * screenPadding - sides;
}

/** Up to 4 columns share the room. More keep the 4-column width. */
export function columnWidth(windowWidth: number, count: number): number {
  const shown = Math.min(count, size.visibleColumns);
  const width = (columnsViewport(windowWidth) - (shown - 1) * size.columnGap) / shown;
  return Math.max(size.minColumnWidth, width);
}

/** All the columns and the gaps between them. */
export function columnsWidth(windowWidth: number, count: number): number {
  return count * columnWidth(windowWidth, count) + (count - 1) * size.columnGap;
}
