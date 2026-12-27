import {
  addColumn,
  addToCell,
  backspace,
  columnTotal,
  createGrid,
  displayName,
  Digit,
  grandTotal,
  Grid,
  next,
  parseGrid,
  removeColumn,
  removeRound,
  renameColumn,
  resetGrid,
  roundTotal,
  serializeGrid,
  selectCell,
  typeDigit,
} from './gridLogic';

function type(grid: Grid, ...digits: Digit[]): Grid {
  return digits.reduce(typeDigit, grid);
}

function firstCell(grid: Grid) {
  return grid.rounds[0]?.[0];
}

/** Fills round after round using the digit keys and Next. */
function filled(...values: Digit[]): Grid {
  return values.reduce((grid, value, i) => typeDigit(i ? next(grid) : grid, value), createGrid());
}

describe('a new grid', () => {
  it('has 2 blank columns, 1 blank round and the first cell selected', () => {
    expect(createGrid()).toEqual({
      columns: ['', ''],
      rounds: [[null, null]],
      selected: { round: 0, column: 0 },
      replaceOnDigit: true,
    });
  });
});

describe('selecting a cell', () => {
  it('moves the selection', () => {
    expect(selectCell(createGrid(), 0, 1).selected).toEqual({ round: 0, column: 1 });
  });

  it('ignores a cell that does not exist', () => {
    const grid = createGrid();
    expect(selectCell(grid, 1, 0)).toBe(grid);
    expect(selectCell(grid, 0, 2)).toBe(grid);
  });
});

describe('digits', () => {
  it('append to each other', () => {
    expect(firstCell(type(createGrid(), 1, 0, 5))).toBe(105);
  });

  it('replace the value when typed first after selecting', () => {
    const grid = selectCell(type(createGrid(), 2, 2), 0, 0);
    expect(firstCell(type(grid, 7))).toBe(7);
    expect(firstCell(type(grid, 7, 1))).toBe(71);
  });

  it('are ignored when they would take the cell over 999', () => {
    expect(firstCell(type(createGrid(), 9, 9, 9, 9))).toBe(999);
    expect(firstCell(type(createGrid(), 1, 0, 0, 0))).toBe(100);
  });

  it('can enter a zero', () => {
    expect(firstCell(type(createGrid(), 0))).toBe(0);
    expect(firstCell(type(createGrid(), 0, 5))).toBe(5);
  });

  it('do not change the grid passed in', () => {
    const grid = createGrid();
    type(grid, 4);
    expect(grid).toEqual(createGrid());
  });
});

describe('+1 and +5', () => {
  it('add to a blank cell', () => {
    expect(firstCell(addToCell(createGrid(), 5))).toBe(5);
  });

  it('add to the value of a cell just selected', () => {
    const grid = selectCell(type(createGrid(), 1, 2), 0, 0);
    expect(firstCell(addToCell(grid, 1))).toBe(13);
  });

  it('are followed by appending digits', () => {
    expect(firstCell(type(addToCell(createGrid(), 5), 3))).toBe(53);
  });

  it('stop at 999', () => {
    const grid = type(createGrid(), 9, 9, 7);
    expect(firstCell(addToCell(grid, 5))).toBe(999);
    expect(firstCell(addToCell(addToCell(grid, 5), 1))).toBe(999);
  });
});

describe('backspace', () => {
  it('deletes the last digit, even right after selecting', () => {
    const grid = selectCell(type(createGrid(), 1, 2, 3), 0, 0);
    expect(firstCell(backspace(grid))).toBe(12);
    expect(firstCell(type(backspace(grid), 4))).toBe(124);
  });

  it('leaves the cell blank after the only digit, and stays blank', () => {
    const grid = backspace(type(createGrid(), 4));
    expect(firstCell(grid)).toBeNull();
    expect(firstCell(backspace(grid))).toBeNull();
  });

  it('turns 10 into 1', () => {
    expect(firstCell(backspace(type(createGrid(), 1, 0)))).toBe(1);
  });
});

describe('Next', () => {
  it('moves across', () => {
    const grid = next(createGrid());
    expect(grid.selected).toEqual({ round: 0, column: 1 });
    expect(grid.rounds).toHaveLength(1);
  });

  it('starts a new round after the last column', () => {
    const grid = next(next(createGrid()));
    expect(grid.selected).toEqual({ round: 1, column: 0 });
    expect(grid.rounds).toEqual([
      [null, null],
      [null, null],
    ]);
  });

  it('moves into an existing round without adding one', () => {
    const grid = next(selectCell(filled(1, 2, 3, 4), 0, 1));
    expect(grid.selected).toEqual({ round: 1, column: 0 });
    expect(grid.rounds).toHaveLength(2);
  });

  it('makes the next digit replace the value', () => {
    const grid = next(selectCell(filled(1, 2), 0, 0));
    expect(type(grid, 8).rounds[0]).toEqual([1, 8]);
  });
});

describe('totals', () => {
  const grid = filled(1, 2, 3);

  it('adds up each round, counting blanks as 0', () => {
    expect(roundTotal(grid, 0)).toBe(3);
    expect(roundTotal(grid, 1)).toBe(3);
  });

  it('adds up each exercise', () => {
    expect(columnTotal(grid, 0)).toBe(4);
    expect(columnTotal(grid, 1)).toBe(2);
  });

  it('adds up everything', () => {
    expect(grandTotal(grid)).toBe(6);
    expect(grandTotal(createGrid())).toBe(0);
  });
});

describe('columns', () => {
  it('can be added, with a blank name and blank cells in every round', () => {
    const grid = addColumn(filled(1, 2, 3));
    expect(grid.columns).toEqual(['', '', '']);
    expect(grid.rounds).toEqual([
      [1, 2, null],
      [3, null, null],
    ]);
  });

  it('can be renamed', () => {
    expect(renameColumn(createGrid(), 1, 'HPC').columns).toEqual(['', 'HPC']);
  });

  it('are removed with their name and numbers', () => {
    const grid = removeColumn(renameColumn(filled(1, 2, 3, 4), 1, 'HPC'), 0);
    expect(grid.columns).toEqual(['HPC']);
    expect(grid.rounds).toEqual([[2], [4]]);
  });

  it('cannot go below 1', () => {
    const grid = removeColumn(createGrid(), 0);
    expect(removeColumn(grid, 0)).toBe(grid);
  });

  it('ignores a column that does not exist', () => {
    const grid = createGrid();
    expect(removeColumn(grid, 2)).toBe(grid);
  });

  const three = addColumn(filled(1, 2));

  it('keeps the same cell selected when an earlier column is removed', () => {
    const grid = removeColumn(selectCell(three, 0, 2), 0);
    expect(grid.selected).toEqual({ round: 0, column: 1 });
  });

  it('keeps the same cell selected when a later column is removed', () => {
    const grid = removeColumn(type(selectCell(three, 0, 0), 4), 2);
    expect(grid.selected).toEqual({ round: 0, column: 0 });
    expect(firstCell(type(grid, 5))).toBe(45);
  });

  it('selects the neighbour that takes the place of a removed selected column', () => {
    const grid = removeColumn(selectCell(three, 0, 0), 0);
    expect(grid.selected).toEqual({ round: 0, column: 0 });
    expect(firstCell(type(grid, 5))).toBe(5);
  });

  it('selects the column before when the selected last column is removed', () => {
    const grid = removeColumn(selectCell(three, 0, 2), 2);
    expect(grid.selected).toEqual({ round: 0, column: 1 });
    expect(grid.replaceOnDigit).toBe(true);
  });

  it('keeps the selected round when a column is removed', () => {
    const grid = removeColumn(selectCell(filled(1, 2, 3), 1, 1), 0);
    expect(grid.selected).toEqual({ round: 1, column: 0 });
  });

  it('replaces the value of the neighbour that takes over the selection', () => {
    const typed = type(selectCell(filled(1, 2), 0, 0), 4);
    expect(firstCell(type(removeColumn(typed, 0), 5))).toBe(5);
  });
});

describe('removing a round', () => {
  // Three rounds: 1 2 / 3 4 / 5 6.
  const three = filled(1, 2, 3, 4, 5, 6);

  it.each([
    [
      0,
      [
        [3, 4],
        [5, 6],
      ],
    ],
    [
      1,
      [
        [1, 2],
        [5, 6],
      ],
    ],
    [
      2,
      [
        [1, 2],
        [3, 4],
      ],
    ],
  ])('drops round %i and its numbers', (round, rounds) => {
    expect(removeRound(three, round).rounds).toEqual(rounds);
    expect(three.rounds).toHaveLength(3);
  });

  it('cannot remove the only round, or one that does not exist', () => {
    const one = createGrid();
    expect(removeRound(one, 0)).toBe(one);
    expect(removeRound(three, 3)).toBe(three);
  });

  it('keeps the same cell selected when an earlier round is removed', () => {
    const grid = removeRound(type(selectCell(three, 2, 1), 7), 0);
    expect(grid.selected).toEqual({ round: 1, column: 1 });
    expect(type(grid, 8).rounds[1]).toEqual([5, 78]);
  });

  it('keeps the same cell selected when a later round is removed', () => {
    const grid = removeRound(selectCell(three, 0, 1), 2);
    expect(grid.selected).toEqual({ round: 0, column: 1 });
  });

  it('selects the round that takes the place of a removed selected round', () => {
    const grid = removeRound(type(selectCell(three, 1, 1), 7), 1);
    expect(grid.selected).toEqual({ round: 1, column: 1 });
    expect(type(grid, 8).rounds[1]).toEqual([5, 8]);
  });

  it('selects the round before when the selected last round is removed', () => {
    const grid = removeRound(selectCell(three, 2, 1), 2);
    expect(grid.selected).toEqual({ round: 1, column: 1 });
    expect(grid.replaceOnDigit).toBe(true);
  });
});

describe('reset', () => {
  it('clears the numbers and goes back to round 1, keeping columns and names', () => {
    const grid = renameColumn(addColumn(filled(1, 2, 3)), 0, 'WB');
    expect(resetGrid(grid)).toEqual({
      columns: ['WB', '', ''],
      rounds: [[null, null, null]],
      selected: { round: 0, column: 0 },
      replaceOnDigit: true,
    });
  });
});

test('a blank or spaces-only name is shown as the hint text', () => {
  expect(displayName('', 0)).toBe('Ex 1');
  expect(displayName('   ', 1)).toBe('Ex 2');
  expect(displayName(' WB ', 0)).toBe('WB');
});

const saved = {
  columns: ['WB', ''],
  rounds: [
    [0, null],
    [null, 999],
  ],
  selected: { round: 1, column: 1 },
  replaceOnDigit: false,
};

test('a grid reads back as it was saved', () => {
  const columns = ['A', '', 'C', 'D', 'E'];
  const grid: Grid = {
    columns,
    rounds: [[0, null, 999, 1, 2]],
    selected: { round: 0, column: 4 },
    replaceOnDigit: false,
  };

  expect(parseGrid(serializeGrid(grid))).toEqual(grid);
});

test('names are trimmed and unknown fields ignored', () => {
  const text = JSON.stringify({ ...saved, columns: [' WB ', '  '], later: true });

  expect(parseGrid(text)).toEqual(saved);
});

test.each([
  ['nothing', null],
  ['not JSON', '{oops'],
  ['null', 'null'],
  ['a number', '7'],
  ['a string', '"grid"'],
  ['an array', '[]'],
])('%s gives a new grid', (_, text) => {
  expect(parseGrid(text)).toEqual(createGrid());
});

test.each<[string, object]>([
  ['columns missing', { columns: undefined }],
  ['no columns', { columns: [], rounds: [[]] }],
  ['a name that is not text', { columns: ['WB', 2] }],
  ['no rounds', { rounds: [] }],
  ['a short round', { rounds: [[1, 2], [3]] }],
  ['a long round', { rounds: [[1, 2, 3]] }],
  ['a round that is not a list', { rounds: [null] }],
  ['a cell below 0', { rounds: [[-1, null]] }],
  ['a cell over 999', { rounds: [[1000, null]] }],
  ['a cell with a fraction', { rounds: [[1.5, null]] }],
  ['a cell that is text', { rounds: [['1', null]] }],
  ['selection missing', { selected: undefined }],
  ['selected round outside', { selected: { round: 2, column: 0 } }],
  ['selected column outside', { selected: { round: 0, column: 2 } }],
  ['selected round below 0', { selected: { round: -1, column: 0 } }],
  ['selected column with a fraction', { selected: { round: 0, column: 0.5 } }],
  ['replaceOnDigit missing', { replaceOnDigit: undefined }],
  ['replaceOnDigit as text', { replaceOnDigit: 'true' }],
])('%s gives a new grid', (_, wrong) => {
  expect(parseGrid(JSON.stringify({ ...saved, ...wrong }))).toEqual(createGrid());
});
