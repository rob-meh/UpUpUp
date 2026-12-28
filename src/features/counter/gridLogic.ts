/** The Grid (digital whiteboard) rules from SPEC.md 5.2. Every function returns a new grid. */

export const MAX_VALUE = 999;

export type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** `null` is a blank cell. It counts as 0. */
export type Cell = number | null;

export type Grid = {
  /** One name per column. An empty string is a blank name. */
  columns: string[];
  /** `rounds[round][column]` */
  rounds: Cell[][];
  selected: { round: number; column: number };
  /** True right after a cell is selected: the next digit replaces its value. */
  replaceOnDigit: boolean;
};

const START_COLUMNS = 2;

function emptyRound(columnCount: number): Cell[] {
  return Array<Cell>(columnCount).fill(null);
}

function gridWithColumns(columns: string[]): Grid {
  return {
    columns,
    rounds: [emptyRound(columns.length)],
    selected: { round: 0, column: 0 },
    replaceOnDigit: true,
  };
}

export function createGrid(): Grid {
  return gridWithColumns(Array<string>(START_COLUMNS).fill(''));
}

/** Clears the numbers and goes back to round 1. Columns and names stay. */
export function resetGrid(grid: Grid): Grid {
  return gridWithColumns(grid.columns);
}

export function selectCell(grid: Grid, round: number, column: number): Grid {
  if (grid.rounds[round]?.[column] === undefined) return grid;
  return { ...grid, selected: { round, column }, replaceOnDigit: true };
}

function selectedValue(grid: Grid): Cell {
  return grid.rounds[grid.selected.round]?.[grid.selected.column] ?? null;
}

function setSelected(grid: Grid, value: Cell): Grid {
  const { round, column } = grid.selected;
  const rounds = grid.rounds.map((cells, r) =>
    r === round ? cells.map((cell, c) => (c === column ? value : cell)) : cells,
  );
  return { ...grid, rounds, replaceOnDigit: false };
}

/** A digit that would take the cell over the maximum is ignored. */
export function typeDigit(grid: Grid, digit: Digit): Grid {
  const before = grid.replaceOnDigit ? 0 : (selectedValue(grid) ?? 0);
  const value = before * 10 + digit;
  return value > MAX_VALUE ? grid : setSelected(grid, value);
}

export function backspace(grid: Grid): Grid {
  const value = selectedValue(grid);
  return setSelected(grid, value === null || value < 10 ? null : Math.floor(value / 10));
}

/** The +1 and +5 keys. They stop at the maximum. */
export function addToCell(grid: Grid, amount: 1 | 5): Grid {
  return setSelected(grid, Math.min(MAX_VALUE, (selectedValue(grid) ?? 0) + amount));
}

/** Moves across, then to the start of the following round, adding it if needed. */
export function next(grid: Grid): Grid {
  let { round, column } = grid.selected;
  column += 1;
  if (column === grid.columns.length) {
    column = 0;
    round += 1;
  }
  const rounds =
    round === grid.rounds.length ? [...grid.rounds, emptyRound(grid.columns.length)] : grid.rounds;
  return { ...grid, rounds, selected: { round, column }, replaceOnDigit: true };
}

export function addColumn(grid: Grid): Grid {
  return {
    ...grid,
    columns: [...grid.columns, ''],
    rounds: grid.rounds.map((cells) => [...cells, null]),
  };
}

/**
 * Drops the column and its numbers. The last column can't be removed.
 * The same cell stays selected; if it was in the removed column, the selection moves to the
 * column that takes its place, or the one before when the last column is removed.
 */
export function removeColumn(grid: Grid, column: number): Grid {
  if (grid.columns.length === 1 || grid.columns[column] === undefined) return grid;

  const { selected } = grid;
  const columns = grid.columns.filter((_, c) => c !== column);
  const shifted = selected.column > column ? selected.column - 1 : selected.column;
  return {
    columns,
    rounds: grid.rounds.map((cells) => cells.filter((_, c) => c !== column)),
    selected: { round: selected.round, column: Math.min(shifted, columns.length - 1) },
    replaceOnDigit: selected.column === column || grid.replaceOnDigit,
  };
}

/**
 * Drops the round and its numbers, and later rounds move up. The last round can't be removed.
 * The same cell stays selected; if it was in the removed round, the selection moves to the round
 * that takes its place, or the one before when the last round is removed.
 */
export function removeRound(grid: Grid, round: number): Grid {
  if (grid.rounds.length === 1 || grid.rounds[round] === undefined) return grid;

  const { selected } = grid;
  const rounds = grid.rounds.filter((_, r) => r !== round);
  const shifted = selected.round > round ? selected.round - 1 : selected.round;
  return {
    ...grid,
    rounds,
    selected: { round: Math.min(shifted, rounds.length - 1), column: selected.column },
    replaceOnDigit: selected.round === round || grid.replaceOnDigit,
  };
}

export function renameColumn(grid: Grid, column: number, name: string): Grid {
  return { ...grid, columns: grid.columns.map((old, c) => (c === column ? name : old)) };
}

/** What a column is called: its name, or the grey hint's text if that is blank. */
export function displayName(name: string, column: number): string {
  return name.trim() || `Ex ${column + 1}`;
}

/** The text that is saved: the whole grid. */
export function serializeGrid(grid: Grid): string {
  return JSON.stringify(grid);
}

const isWholeFrom0 = (value: unknown, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;

const isCell = (value: unknown): value is Cell => value === null || isWholeFrom0(value, MAX_VALUE);

/** A saved grid read back, or a new one if the text is missing or unreadable in any part. */
export function parseGrid(text: string | null): Grid {
  if (text === null) return createGrid();

  let saved: unknown;
  try {
    saved = JSON.parse(text);
  } catch {
    return createGrid();
  }
  if (typeof saved !== 'object' || saved === null) return createGrid();

  const { columns, rounds, selected, replaceOnDigit } = saved as {
    columns?: unknown;
    rounds?: unknown;
    selected?: unknown;
    replaceOnDigit?: unknown;
  };
  if (
    !Array.isArray(columns) ||
    columns.length === 0 ||
    !columns.every((name): name is string => typeof name === 'string')
  ) {
    return createGrid();
  }
  const isRound = (cells: unknown): cells is Cell[] =>
    Array.isArray(cells) && cells.length === columns.length && cells.every(isCell);
  if (!Array.isArray(rounds) || rounds.length === 0 || !rounds.every(isRound)) return createGrid();
  if (typeof selected !== 'object' || selected === null) return createGrid();
  const { round, column } = selected as { round?: unknown; column?: unknown };
  if (!isWholeFrom0(round, rounds.length - 1) || !isWholeFrom0(column, columns.length - 1)) {
    return createGrid();
  }
  if (typeof replaceOnDigit !== 'boolean') return createGrid();

  return {
    // A name being typed when the app closed is saved as typed, so trim it as Done would have.
    columns: columns.map((name) => name.trim()),
    rounds,
    selected: { round, column },
    replaceOnDigit,
  };
}

function sum(cells: Cell[]): number {
  return cells.reduce<number>((total, cell) => total + (cell ?? 0), 0);
}

export function roundTotal(grid: Grid, round: number): number {
  return sum(grid.rounds[round] ?? []);
}

export function columnTotal(grid: Grid, column: number): number {
  return sum(grid.rounds.map((cells) => cells[column] ?? null));
}

export function grandTotal(grid: Grid): number {
  return sum(grid.rounds.flat());
}
