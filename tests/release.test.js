import { describe, it, expect } from 'vitest';
import { TUNING } from '../src/config/constants.js';
import {
  DEFAULT_ZONE, rollZone, classifyPull, stepStrain, strainLevel, releaseOutcome, spinFromDrag, spinFromKeys
} from '../src/game/release.js';

const launchSpeed = o => (TUNING.launchBase + o.launchLift * TUNING.launchPerLift) * o.speedMul;
const left = () => 0.1, right = () => 0.9;

describe('golden zone', () => {
  it('default zone matches TUNING', () => {
    expect(DEFAULT_ZONE).toEqual({ min: TUNING.goldenZoneMin, max: TUNING.goldenZoneMax });
  });

  it('rollZone shifts by at most zoneJitter and keeps its width', () => {
    const width = TUNING.goldenZoneMax - TUNING.goldenZoneMin;
    expect(rollZone(() => 0.5)).toEqual(DEFAULT_ZONE);
    const low = rollZone(() => 0), high = rollZone(() => 0.999999);
    expect(low.min).toBeCloseTo(TUNING.goldenZoneMin - TUNING.zoneJitter, 5);
    expect(high.max).toBeCloseTo(TUNING.goldenZoneMax + TUNING.zoneJitter, 4);
    expect(low.max - low.min).toBeCloseTo(width, 6);
    expect(high.max - high.min).toBeCloseTo(width, 4);
  });

  it('rollZone keeps its width and stays inside 0..1 even with a wide zone and big jitter', () => {
    const T = { ...TUNING, goldenZoneMin: 0.5, goldenZoneMax: 0.95, zoneJitter: 0.1 };
    for (const r of [0, 0.25, 0.5, 0.75, 0.999999]) {
      const z = rollZone(() => r, T);
      expect(z.max - z.min).toBeCloseTo(0.45, 9);
      expect(z.min).toBeGreaterThanOrEqual(0);
      expect(z.max).toBeLessThanOrEqual(1 + 1e-12);
    }
  });

  it('classifies the pull, zone edges count as golden', () => {
    const z = { min: 0.7, max: 0.9 };
    expect(classifyPull(0.69, z)).toBe('below');
    expect(classifyPull(0.7, z)).toBe('golden');
    expect(classifyPull(0.9, z)).toBe('golden');
    expect(classifyPull(0.91, z)).toBe('above');
  });
});

describe('strain and snap', () => {
  const z = { min: 0.7, max: 0.9 };

  it('grows only above the zone and snaps at strainTime', () => {
    let s = 0, snapped = false;
    for (let i = 0; i < 59 && !snapped; i++) ({ strainT: s, snapped } = stepStrain(s, 1, z, 1 / 60));
    expect(snapped).toBe(false);
    ({ strainT: s, snapped } = stepStrain(s, 1, z, 2 / 60));
    expect(snapped).toBe(true);
    expect(stepStrain(0, 0.8, z, 1).strainT).toBe(0);
  });

  it('decays below the zone and never goes negative', () => {
    expect(stepStrain(0.5, 0.8, z, 0.1).strainT).toBeCloseTo(0.5 - 0.1 * TUNING.strainDecay, 6);
    expect(stepStrain(0.05, 0.5, z, 1).strainT).toBe(0);
  });

  it('strainLevel is clamped to 0..1', () => {
    expect(strainLevel(0)).toBe(0);
    expect(strainLevel(TUNING.strainTime / 2)).toBeCloseTo(0.5, 6);
    expect(strainLevel(99)).toBe(1);
  });
});

describe('release outcome', () => {
  const z = DEFAULT_ZONE;

  it('golden: clean drop from the top of the zone with the bonus and no wobble', () => {
    expect(releaseOutcome({ lift: 0.75, zone: z, rng: left })).toEqual({
      kind: 'golden', launchLift: z.max, speedMul: 1 + TUNING.goldenBonus, wobble: 0
    });
  });

  it('below the zone: exactly as before the rope tension feature', () => {
    expect(releaseOutcome({ lift: 0.4, zone: z, rng: left })).toEqual({ kind: 'normal', launchLift: 0.4, speedMul: 1, wobble: 0 });
  });

  it('above the zone: extra pull adds no speed, wobble grows with strain', () => {
    const quick = releaseOutcome({ lift: 1, zone: z, strainT: 0, rng: right });
    expect(quick).toMatchObject({ kind: 'strained', launchLift: z.max, speedMul: 1, wobble: 0 });
    const late = releaseOutcome({ lift: 1, zone: z, strainT: TUNING.strainTime, rng: right });
    expect(late.wobble).toBeCloseTo(TUNING.strainWobble, 6);
  });

  it('snap: no bonus, full wobble to a random side', () => {
    expect(releaseOutcome({ lift: 1, zone: z, snapped: true, rng: left })).toEqual({
      kind: 'snap', launchLift: z.max, speedMul: 1, wobble: -TUNING.snapWobble
    });
    expect(releaseOutcome({ lift: 1, zone: z, snapped: true, rng: right }).wobble).toBe(TUNING.snapWobble);
  });

  it('design promise: a golden release launches faster than any other release', () => {
    const golden = launchSpeed(releaseOutcome({ lift: z.min, zone: z, rng: left }));
    for (let lift = 0; lift <= 1.0001; lift += 0.02) {
      for (const strainT of [0, TUNING.strainTime / 2, TUNING.strainTime]) {
        for (const snapped of [false, true]) {
          const o = releaseOutcome({ lift, zone: z, strainT, snapped, rng: left });
          if (o.kind !== 'golden') expect(launchSpeed(o)).toBeLessThan(golden);
        }
      }
    }
  });
});

describe('spin', () => {
  it('a nearly vertical drag gives no spin', () => {
    const w = 400, fullSpinPx = w * TUNING.spinScreenFraction;
    expect(spinFromDrag(0, w)).toBe(0);
    expect(spinFromDrag(fullSpinPx * TUNING.spinDeadzone, w)).toBe(0);
    expect(spinFromDrag(-fullSpinPx * TUNING.spinDeadzone, w)).toBe(0);
  });

  it('a quarter-screen drag is full spin, clamped beyond that, signed by direction', () => {
    const w = 400, fullSpinPx = w * TUNING.spinScreenFraction;
    expect(spinFromDrag(fullSpinPx, w)).toBeCloseTo(1, 6);
    expect(spinFromDrag(-fullSpinPx * 3, w)).toBeCloseTo(-1, 6);
    const mid = spinFromDrag(fullSpinPx * 0.6, w);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
  });

  it('survives a zero-width viewport', () => {
    expect(spinFromDrag(50, 0)).toBe(0);
  });

  it('desktop keys: ← is left, → is right, both or none is no spin', () => {
    expect(spinFromKeys({ left: true, right: false })).toBe(-1);
    expect(spinFromKeys({ left: false, right: true })).toBe(1);
    expect(spinFromKeys({ left: true, right: true })).toBe(0);
    expect(spinFromKeys({ left: false, right: false })).toBe(0);
  });
});
