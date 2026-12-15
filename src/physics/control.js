import CANNON from '../lib/cannon.js';
import { TUNING } from '../config/constants.js';
import { clamp } from '../core/math.js';

/** The marquis behaves like a normal head until his prosthetic nose falls off. */
export function headParam(H, noseOff, key) {
  return (H.prosthetic && !noseOff) ? 1 : H[key];
}

/** Turns gyro / finger / keys into s (sideways) and f (forward), both in -1..1. */
export function readSteering({ gyro, input, width }) {
  let s = 0, f = 0;
  if (gyro && gyro.on) {
    s = clamp((gyro.g - gyro.g0) / TUNING.gyroRange, -1, 1);
    f = clamp((gyro.b0 - gyro.b) / TUNING.gyroRange, -1, 1);
  }
  if (input.touch) s = clamp((input.touchX - width / 2) / (width * 0.3), -1, 1);
  if (input.left) s = -1;
  if (input.right) s = 1;
  if (input.up) f = 1;
  if (input.down) f = -1;
  return { s, f };
}

/** fwd: horizontal camera direction {x,z}. */
export function applySteering(body, fwd, s, f, steerMul) {
  const rx = -fwd.z, rz = fwd.x;
  const k = s * TUNING.steerForce * steerMul;
  body.applyForce(new CANNON.Vec3(rx * k + fwd.x * f * TUNING.pushForce, 0, rz * k + fwd.z * f * TUNING.pushForce), body.position);
}

/**
 * Keeps the head above a minimum speed that depends on how high the blade was raised.
 * speedMul carries the golden-zone bonus through the whole run.
 */
export function applyAssist(body, tf, dropLift, H, noseOff, speedMul = 1) {
  const v = body.velocity;
  const vf = v.x * tf.x + v.z * tf.z;
  const target = (TUNING.assistBase + dropLift * TUNING.assistPerLift) * headParam(H, noseOff, 'speed') * speedMul;
  if (vf < target) {
    const k = TUNING.assistForce * H.mass / 4;
    body.applyForce(new CANNON.Vec3(tf.x * k, 0, tf.z * k), body.position);
  }
}

/**
 * Hook on the bowling lane: a sideways force from the spin set at release.
 * The lane runs along -z, so +x is the player's right. Acts only on the first hookZone metres of the lane.
 * hookMul is the head's `hook` multiplier from config/heads.js.
 */
export function applyHook(body, spin, laneStart, hookMul = 1) {
  if (!spin) return;
  if (body.position.z < laneStart.z - TUNING.hookZone) return;
  body.applyForce(new CANNON.Vec3(spin * TUNING.hookForce * hookMul, 0, 0), body.position);
}
