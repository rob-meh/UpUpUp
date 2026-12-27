import {
  bestsByGroup,
  type Entry,
  headline,
  isNewBest,
  type Ranking,
  sharedMeasures,
} from './ranking';

let clock = 0;
function entry(fields: Partial<Entry>): Entry {
  clock += 1;
  return {
    date: '2026-01-01',
    savedAt: clock,
    weight: null,
    reps: null,
    time: null,
    calories: null,
    distance: null,
    distanceUnit: null,
    ...fields,
  };
}

function rank(measure: Ranking['measure'], timeDirection: Ranking['timeDirection'] = 'faster') {
  return { measure, timeDirection };
}

describe('weight', () => {
  const single = entry({ weight: 315, reps: 1 });
  const five = entry({ weight: 275, reps: 5 });
  const lighterFive = entry({ weight: 255, reps: 5 });
  const triple = entry({ weight: 295, reps: 3 });
  const all = [five, single, lighterFive, triple];

  it('groups by reps, lowest first', () => {
    expect(bestsByGroup(all, rank('weight'))).toEqual([
      { group: { kind: 'reps', reps: 1 }, entry: single },
      { group: { kind: 'reps', reps: 3 }, entry: triple },
      { group: { kind: 'reps', reps: 5 }, entry: five },
    ]);
  });

  it('headlines the heaviest at any rep count', () => {
    expect(headline(all, rank('weight'))).toEqual({
      group: { kind: 'reps', reps: 1 },
      entry: single,
    });
  });

  it('headlines the most reps when the heaviest weight is shared', () => {
    const double = entry({ weight: 315, reps: 2 });
    expect(headline([single, double], rank('weight'))?.entry).toBe(double);
    expect(headline([double, single], rank('weight'))?.entry).toBe(double);
  });
});

describe('time', () => {
  const slow = entry({ time: 300 });
  const fast = entry({ time: 272 });

  it('takes the lowest when faster wins', () => {
    expect(bestsByGroup([slow, fast], rank('time'))).toEqual([
      { group: { kind: 'all' }, entry: fast },
    ]);
    expect(headline([fast, slow], rank('time'))?.entry).toBe(fast);
  });

  it('takes the highest when longer wins', () => {
    expect(headline([slow, fast], rank('time', 'longer'))?.entry).toBe(slow);
  });

  const km = entry({ time: 200, distance: 1, distanceUnit: 'km', date: '2026-01-05' });
  const meters = entry({ time: 210, distance: 1000, distanceUnit: 'm', date: '2026-01-09' });
  const short = entry({ time: 94, distance: 500, distanceUnit: 'm', date: '2026-01-03' });
  const mile = entry({ time: 400, distance: 1, distanceUnit: 'mi', date: '2026-01-02' });
  const none = entry({ time: 60, date: '2026-01-01' });
  const all = [none, mile, meters, km, short];

  it('groups by length, shortest first, with "No distance" last', () => {
    expect(bestsByGroup(all, rank('time'))).toEqual([
      { group: { kind: 'distance', distance: 500, unit: 'm' }, entry: short },
      { group: { kind: 'distance', distance: 1, unit: 'km' }, entry: km },
      { group: { kind: 'distance', distance: 1, unit: 'mi' }, entry: mile },
      { group: { kind: 'noDistance' }, entry: none },
    ]);
  });

  it('takes the highest time in each distance group when longer wins', () => {
    expect(bestsByGroup([km, meters, short], rank('time', 'longer'))).toEqual([
      { group: { kind: 'distance', distance: 500, unit: 'm' }, entry: short },
      { group: { kind: 'distance', distance: 1000, unit: 'm' }, entry: meters },
    ]);
  });

  it('labels a mixed group with the unit of its best', () => {
    const better = entry({ time: 190, distance: 1000, distanceUnit: 'm' });
    expect(bestsByGroup([km, better], rank('time'))[0]?.group).toEqual({
      kind: 'distance',
      distance: 1000,
      unit: 'm',
    });
  });

  it('headlines the current best with the latest date', () => {
    // `meters` is later still, but it is not a current best.
    expect(headline(all, rank('time'))?.entry).toBe(km);
  });

  it('breaks a shared latest date by the one saved last', () => {
    const first = entry({ time: 94, distance: 500, distanceUnit: 'm' });
    const second = entry({ time: 200, distance: 1, distanceUnit: 'km' });
    expect(headline([first, second], rank('time'))?.entry).toBe(second);
    expect(headline([second, first], rank('time'))?.entry).toBe(second);
  });
});

describe.each(['reps', 'calories'] as const)('%s', (measure) => {
  it('is ungrouped and the highest wins', () => {
    const low = entry({ [measure]: 10 });
    const high = entry({ [measure]: 20 });
    expect(bestsByGroup([high, low], rank(measure))).toEqual([
      { group: { kind: 'all' }, entry: high },
    ]);
    expect(headline([low, high], rank(measure))?.entry).toBe(high);
  });
});

describe('distance', () => {
  it('compares lengths, not the typed numbers', () => {
    const meters = entry({ distance: 1600, distanceUnit: 'm' });
    const mile = entry({ distance: 1, distanceUnit: 'mi' });
    expect(headline([meters, mile], rank('distance'))?.entry).toBe(mile);
  });
});

describe('equal bests', () => {
  it('keeps the earliest date, then the earliest saved', () => {
    const later = entry({ reps: 10, date: '2026-02-01' });
    const earlier = entry({ reps: 10, date: '2026-01-01' });
    const savedAfter = entry({ reps: 10, date: '2026-01-01' });
    expect(headline([later, savedAfter, earlier], rank('reps'))?.entry).toBe(earlier);
  });
});

it('has nothing to show without entries', () => {
  expect(bestsByGroup([], rank('weight'))).toEqual([]);
  expect(headline([], rank('weight'))).toBeNull();
});

it('leaves out entries without the ranked measure', () => {
  expect(headline([entry({ reps: 5 })], rank('calories'))).toBeNull();
});

describe('isNewBest', () => {
  const squat = entry({ weight: 300, reps: 1, date: '2026-03-01' });

  it('needs to beat the best, not match it', () => {
    const weight = rank('weight');
    expect(isNewBest(entry({ weight: 305, reps: 1 }), [squat], weight)).toBe(true);
    expect(isNewBest(entry({ weight: 300, reps: 1 }), [squat], weight)).toBe(false);
    expect(isNewBest(entry({ weight: 295, reps: 1 }), [squat], weight)).toBe(false);
  });

  it('counts the first entry of a new group', () => {
    expect(isNewBest(entry({ weight: 100, reps: 8 }), [squat], rank('weight'))).toBe(true);
    const row = entry({ time: 100, distance: 500, distanceUnit: 'm' });
    expect(isNewBest(entry({ time: 500 }), [row], rank('time'))).toBe(true);
  });

  it('never counts the first entry of a new exercise', () => {
    expect(isNewBest(squat, [], rank('weight'))).toBe(false);
  });

  it('never counts an entry without the ranked measure', () => {
    expect(isNewBest(entry({ reps: 5 }), [squat], rank('weight'))).toBe(false);
  });

  it('judges a backdated entry against every date', () => {
    const backdated = (weight: number) => entry({ weight, reps: 1, date: '2025-01-01' });
    expect(isNewBest(backdated(305), [squat], rank('weight'))).toBe(true);
    expect(isNewBest(backdated(295), [squat], rank('weight'))).toBe(false);
  });

  it('follows the time direction', () => {
    const others = [entry({ time: 300 })];
    const quicker = entry({ time: 290 });
    expect(isNewBest(quicker, others, rank('time'))).toBe(true);
    expect(isNewBest(quicker, others, rank('time', 'longer'))).toBe(false);
  });

  it('compares lengths on a distance-ranked exercise', () => {
    const others = [entry({ distance: 1000, distanceUnit: 'm' })];
    const further = entry({ distance: 1.5, distanceUnit: 'km' });
    const same = entry({ distance: 1, distanceUnit: 'km' });
    expect(isNewBest(further, others, rank('distance'))).toBe(true);
    expect(isNewBest(same, others, rank('distance'))).toBe(false);
  });

  it('treats 1 km and 1000 m as one group', () => {
    const others = [entry({ time: 200, distance: 1, distanceUnit: 'km' })];
    const same = entry({ time: 200, distance: 1000, distanceUnit: 'm' });
    expect(isNewBest(same, others, rank('time'))).toBe(false);
  });
});

test('the shared measures are the ones every entry has', () => {
  expect(
    sharedMeasures([
      entry({ weight: 315, reps: 1, time: 60, distance: 5, distanceUnit: 'km' }),
      entry({ weight: 275, reps: 5, calories: 10 }),
    ]),
  ).toEqual(['weight', 'reps']);
});
