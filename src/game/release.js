import { TUNING } from '../config/constants.js';
import { clamp } from '../core/math.js';

/**
 * Releasing the rope: golden zone, strain, snap and spin (GDD → "Rope tension", "Spin").
 * Pure functions: no physics, no rendering, no DOM.
 */

export const DEFAULT_ZONE = Object.freeze({ min: TUNING.goldenZoneMin, max: TUNING.goldenZoneMax });

/** Golden zone for one attempt, shifted a little so it stays a skill rather than muscle memory. */
export function rollZone(rng = Math.random, T = TUNING) {
  const width = T.goldenZoneMax - T.goldenZoneMin;
  const j = (rng() * 2 - 1) * T.zoneJitter;
  const min = clamp(T.goldenZoneMin + j, 0, 1 - width);   // shift the zone as a pair so its width never changes
  return { min, max: min + width };
}

/** 'below' | 'golden' | 'above' */
export function classifyPull(lift, zone) {
  if (lift < zone.min) return 'below';
  if (lift <= zone.max) return 'golden';
  return 'above';
}

/** Strain timer: grows while the pull is above the zone, decays otherwise. The rope snaps at strainTime. */
export function stepStrain(strainT, lift, zone, dt, T = TUNING) {
  const next = lift > zone.max ? strainT + dt : Math.max(0, strainT - dt * T.strainDecay);
  return { strainT: next, snapped: next >= T.strainTime };
}

/** Strain as 0..1, for the meter and the rope shake. */
export function strainLevel(strainT, T = TUNING) {
  return clamp(strainT / T.strainTime, 0, 1);
}

/**
 * What a release does to the launch.
 * - golden:   a clean drop, as if from the top of the zone, plus the golden bonus, no wobble
 * - normal:   below the zone, exactly as before
 * - strained: above the zone; extra pull adds no speed and the frayed rope adds wobble
 * - snap:     the rope gave way; no bonus, full wobble
 * Returns { kind, launchLift, speedMul, wobble } where wobble is signed, -1..1 scale.
 */
export function releaseOutcome({ lift, zone = DEFAULT_ZONE, strainT = 0, snapped = false, rng = Math.random }, T = TUNING) {
  const side = rng() < 0.5 ? -1 : 1;
  if (snapped) return { kind: 'snap', launchLift: Math.min(lift, zone.max), speedMul: 1, wobble: side * T.snapWobble };
  const zoneKind = classifyPull(lift, zone);
  if (zoneKind === 'golden') return { kind: 'golden', launchLift: zone.max, speedMul: 1 + T.goldenBonus, wobble: 0 };
  if (zoneKind === 'above') {
    return { kind: 'strained', launchLift: zone.max, speedMul: 1, wobble: side * T.strainWobble * strainLevel(strainT, T) };
  }
  return { kind: 'normal', launchLift: lift, speedMul: 1, wobble: 0 };
}

/** Spin from the horizontal drag offset in pixels. Small drift inside the deadzone gives no spin. */
export function spinFromDrag(dx, width, T = TUNING) {
  if (!(width > 0)) return 0;
  const raw = clamp(dx / (width * T.spinScreenFraction), -1, 1);
  const a = Math.abs(raw);
  if (a <= T.spinDeadzone) return 0;
  return Math.sign(raw) * (a - T.spinDeadzone) / (1 - T.spinDeadzone);
}

/** Desktop: hold ← or → while releasing Space. */
export function spinFromKeys(input) {
  if (input.left && !input.right) return -1;
  if (input.right && !input.left) return 1;
  return 0;
}
