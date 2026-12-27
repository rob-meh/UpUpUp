import {
  addPlate,
  countOf,
  loadForTarget,
  removePlate,
  totalWeight,
  type Bar,
  type Plate,
} from './plateMath';

describe('totalWeight', () => {
  it('is the bar alone with no plates', () => {
    expect(totalWeight(45, [])).toBe(45);
    expect(totalWeight(35, [])).toBe(35);
  });

  it('counts each plate on both sides, 55s included', () => {
    expect(totalWeight(45, [55, 45, 2.5])).toBe(250);
  });
});

describe('adding and removing plates', () => {
  it('counts one plate size', () => {
    expect(countOf([45, 45, 5], 45)).toBe(2);
    expect(countOf([45, 45, 5], 25)).toBe(0);
  });

  it('keeps the heaviest first', () => {
    expect(addPlate([45, 5], 25)).toEqual([45, 25, 5]);
    expect(addPlate([45, 5], 55)).toEqual([55, 45, 5]);
  });

  it('stops at 10 of a plate', () => {
    const ten = Array<Plate>(10).fill(45);
    expect(addPlate(ten, 45)).toEqual(ten);
    expect(addPlate(ten, 5)).toEqual([...ten, 5]);
  });

  it('removes one plate, or nothing when there is none', () => {
    expect(removePlate([45, 45, 5], 45)).toEqual([45, 5]);
    expect(removePlate([45, 5], 25)).toEqual([45, 5]);
    expect(removePlate([], 25)).toEqual([]);
  });

  it('leaves the list it was given alone', () => {
    const perSide: Plate[] = [45, 5];
    addPlate(perSide, 25);
    removePlate(perSide, 5);
    expect(perSide).toEqual([45, 5]);
  });
});

describe('loadForTarget', () => {
  // The table in SPEC.md 6.2.
  it.each<[string, Bar, Plate[], number, string | null]>([
    ['135', 45, [45], 135, null],
    ['185', 45, [45, 25], 185, null],
    ['225', 45, [45, 45], 225, null],
    ['315', 45, [45, 45, 45], 315, null],
    ['227', 45, [45, 45], 225, 'Closest below: 225 lb'],
    ['135', 35, [45, 5], 135, null],
  ])('loads %s on a %s bar', (text, bar, perSide, total, message) => {
    expect(loadForTarget(text, bar)).toEqual({ perSide, total, message });
  });

  it.each<[string, Bar]>([
    ['44.9', 45],
    ['0', 45],
    ['34', 35],
  ])('shows the empty bar for %s, below the %s bar', (text, bar) => {
    expect(loadForTarget(text, bar)).toEqual({
      perSide: [],
      total: bar,
      message: `Below the ${bar} lb bar`,
    });
  });

  it.each<[string, Bar]>([
    ['45', 45],
    ['35', 35],
  ])('loads nothing for exactly the bar (%s)', (text, bar) => {
    expect(loadForTarget(text, bar)).toEqual({ perSide: [], total: bar, message: null });
  });

  it('accepts decimals', () => {
    expect(loadForTarget('227.5', 45)).toEqual({
      perSide: [45, 45],
      total: 225,
      message: 'Closest below: 225 lb',
    });
    expect(loadForTarget('50.0', 45)).toEqual({ perSide: [2.5], total: 50, message: null });
    expect(loadForTarget('49.9', 45)?.total).toBe(45);
    expect(loadForTarget('135.', 45)?.total).toBe(135);
  });

  it('loads 1,000 exactly', () => {
    expect(loadForTarget('1000', 45)).toEqual({
      perSide: [45, 45, 45, 45, 45, 45, 45, 45, 45, 45, 25, 2.5],
      total: 1000,
      message: null,
    });
  });

  it.each(['1000.1', '1500', '99999999999'])('refuses %s, above 1,000', (text) => {
    expect(loadForTarget(text, 45)).toEqual({
      perSide: [],
      total: 45,
      message: 'More than the bar can hold',
    });
  });

  it.each(['', '   ', '.', 'abc', '-5', '1e3', '225.55'])('gives nothing for "%s"', (text) => {
    expect(loadForTarget(text, 45)).toBeNull();
  });

  it('never uses 55s, and stays within 5 lb below any target', () => {
    for (const bar of [45, 35] as const) {
      for (let target = bar; target <= 1000; target++) {
        const load = loadForTarget(String(target), bar);
        expect(load?.perSide).not.toContain(55);
        expect(target - (load?.total ?? 0)).toBeGreaterThanOrEqual(0);
        expect(target - (load?.total ?? 0)).toBeLessThan(5);
      }
    }
  });
});
