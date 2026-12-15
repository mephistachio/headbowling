// Design promises for rope tension and spin (GDD → "Rope tension", "Spin"), verified by physics with a bot player.
// Kept apart from balance.test.js so the two slow files run in parallel.
import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/config/levels.js';
import { HEADS } from '../src/config/heads.js';
import { simulateRun } from '../src/sim/simulate.js';
import { headName } from '../src/i18n/index.js';

const GOLDEN = 0.8;   // inside the default golden zone
const FULL = 1;       // full pull, released before the rope snaps
const cache = new Map();
const run = opts => {
  const key = JSON.stringify(opts);
  if (!cache.has(key)) cache.set(key, simulateRun(opts));
  return cache.get(key);
};
const combos = HEADS.flatMap(h => LEVELS.map((_, li) => [headName(h), li + 1, h.id, li]));

describe('rope tension', () => {
  it.each(combos)('%s, track %i: whenever both reach the pins, a golden release beats a full pull', (_n, _t, headId, li) => {
    const golden = run({ levelIdx: li, headId, lift: GOLDEN });
    const full = run({ levelIdx: li, headId, lift: FULL });
    expect(golden.release).toBe('golden');
    expect(full.release).toBe('strained');
    if (golden.outcome === 'reached' && full.outcome === 'reached') expect(golden.time).toBeLessThan(full.time);
  });

  it('the golden zone is a real decision: somewhere a softer pull reaches the pins when a golden release loses control', () => {
    const tradeOff = combos.some(([, , headId, li]) =>
      run({ levelIdx: li, headId, lift: GOLDEN }).outcome !== 'reached' &&
      run({ levelIdx: li, headId, lift: 0.3 }).outcome === 'reached');
    expect(tradeOff).toBe(true);
  });

  it.each([[1, 0], [3, 2]])('a snapped rope never beats a golden release (Peasant, track %i)', (_t, li) => {
    const golden = run({ levelIdx: li, headId: 'peasant', lift: GOLDEN });
    const snap = run({ levelIdx: li, headId: 'peasant', lift: FULL, snapped: true });
    expect(snap.release).toBe('snap');
    expect(golden.outcome).toBe('reached');
    if (snap.outcome === 'reached') expect(snap.time).toBeGreaterThan(golden.time);
  });
});

describe('spin', () => {
  it.each(HEADS.map(h => [headName(h), h.id]))('%s: the hook curves the head towards the spin side (track 1)', (_n, headId) => {
    const x = s => run({ levelIdx: 0, headId, lift: 0.5, spin: s }).xAtPins;
    const [l, c, r] = [x(-1), x(0), x(1)];
    expect(l).toBeLessThan(c);
    expect(r).toBeGreaterThan(c);
  });

  // D-006 / D-007: at full spin the hook must be impossible to miss, by the first pin row on track 1
  it.each(HEADS.map(h => [headName(h), h.id, h.id === 'peasant' ? 1.0 : 0.4]))('full spin moves %s sideways by at least %s m by the first pin row on both sides (track 1)', (_n, headId, minShift) => {
    const c = run({ levelIdx: 0, headId, lift: 0.5, spin: 0 }).xAtPins;
    expect(Math.abs(run({ levelIdx: 0, headId, lift: 0.5, spin: 1 }).xAtPins - c)).toBeGreaterThanOrEqual(minShift);
    expect(Math.abs(run({ levelIdx: 0, headId, lift: 0.5, spin: -1 }).xAtPins - c)).toBeGreaterThanOrEqual(minShift);
  });

  it('a hooked throw knocks down a different set of pins than a straight one (Peasant, track 1)', () => {
    const straight = run({ levelIdx: 0, headId: 'peasant', lift: 0.5, spin: 0 }).pinsDown.join(',');
    const hooked = run({ levelIdx: 0, headId: 'peasant', lift: 0.5, spin: 1 }).pinsDown.join(',');
    expect(hooked).not.toBe(straight);
  });

  it('spin does nothing while rolling: same lane entry with or without spin', () => {
    const a = simulateRun({ levelIdx: 1, headId: 'peasant', lift: 0.5, spin: 0, maxTime: 90 });
    const b = simulateRun({ levelIdx: 1, headId: 'peasant', lift: 0.5, spin: 1, maxTime: 90 });
    expect(b.time).toBeCloseTo(a.time, 6);
    // the hook acts on the lane, so xAtPins may differ; the lane-entry state must not
    expect(a.laneEntry).not.toBeNull();
    expect(b.laneEntry.x).toBeCloseTo(a.laneEntry.x, 6);
    expect(b.laneEntry.vx).toBeCloseTo(a.laneEntry.vx, 6);
    expect(b.laneEntry.vz).toBeCloseTo(a.laneEntry.vz, 6);
  });
});
