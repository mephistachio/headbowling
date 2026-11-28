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

/** Keeps the head above a minimum speed that depends on how high the blade was raised. */
export function applyAssist(body, tf, dropLift, H, noseOff) {
  const v = body.velocity;
  const vf = v.x * tf.x + v.z * tf.z;
  const target = (TUNING.assistBase + dropLift * TUNING.assistPerLift) * headParam(H, noseOff, 'speed');
  if (vf < target) {
    const k = TUNING.assistForce * H.mass / 4;
    body.applyForce(new CANNON.Vec3(tf.x * k, 0, tf.z * k), body.position);
  }
}
