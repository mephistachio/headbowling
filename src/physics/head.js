import CANNON from '../lib/cannon.js';
import { HEAD_R, HEAD_START, COLLISION, TUNING } from '../config/constants.js';

export const NOSE_OFFSET = Object.freeze({ x: 0, y: -0.03, z: -0.5 });

export function createHeadBody(world, material, H) {
  const b = new CANNON.Body({ mass: H.mass, material, linearDamping: H.lin, angularDamping: H.ang });
  b.addShape(new CANNON.Sphere(HEAD_R));
  if (H.nose) b.addShape(new CANNON.Sphere(0.13), new CANNON.Vec3(NOSE_OFFSET.x, NOSE_OFFSET.y, NOSE_OFFSET.z)); // nose: bounce
  if (H.wig) b.addShape(new CANNON.Sphere(0.3), new CANNON.Vec3(0, 0.35, 0.12));                                  // wig
  b.addShape(new CANNON.Sphere(0.11), new CANNON.Vec3(0.48, 0, 0.02));                                            // ears
  b.addShape(new CANNON.Sphere(0.11), new CANNON.Vec3(-0.48, 0, 0.02));
  // prosthetic is always last: detachProsthetic removes the last shape
  if (H.prosthetic) b.addShape(new CANNON.Sphere(0.13), new CANNON.Vec3(NOSE_OFFSET.x, NOSE_OFFSET.y, NOSE_OFFSET.z));
  b.position.set(HEAD_START.x, HEAD_START.y, HEAD_START.z);
  world.addBody(b);
  return b;
}

/**
 * Launch impulse after the blade hits. lift 0..1.
 * speedMul: golden-zone bonus. wobble: signed -1..1, a sideways kick and twist from a strained or snapped rope.
 */
export function launchHead(body, lift, { speedMul = 1, wobble = 0 } = {}) {
  const V = (TUNING.launchBase + lift * TUNING.launchPerLift) * speedMul;
  body.velocity.set(wobble * TUNING.wobbleSideSpeed, TUNING.launchPop, -V);
  // rolls forward without slipping; wobble adds a twist around the vertical and forward axes
  body.angularVelocity.set(-V / HEAD_R, wobble * TUNING.wobbleSpin, wobble * TUNING.wobbleSpin * 0.5);
  return V;
}

/** Removes the prosthetic from the head body. Returns its world position. */
export function detachProsthetic(body) {
  const wp = body.quaternion.vmult(new CANNON.Vec3(NOSE_OFFSET.x, NOSE_OFFSET.y, NOSE_OFFSET.z)).vadd(body.position);
  body.shapes.pop(); body.shapeOffsets.pop(); body.shapeOrientations.pop();
  body.updateMassProperties(); body.updateBoundingRadius(); body.aabbNeedsUpdate = true;
  return wp;
}

/** Detached nose: a separate body that never collides with the head itself. */
export function createLooseNose(world, material, pos, headVel, rng = Math.random) {
  const nb = new CANNON.Body({ mass: 0.2, material, collisionFilterGroup: COLLISION.NOSE, collisionFilterMask: COLLISION.WORLD });
  nb.addShape(new CANNON.Sphere(0.12));
  nb.position.copy(pos);
  nb.velocity.set(headVel.x * 0.5 + (rng() - 0.5) * 3, 4.5, headVel.z * 0.5);
  nb.angularVelocity.set(rng() * 20, rng() * 20, rng() * 20);
  world.addBody(nb);
  return nb;
}

/** Listens for hard impacts. Calls onHardHit when the prosthetic should fall off. */
export function watchHardImpacts(body, onHardHit) {
  body.addEventListener('collide', e => {
    let iv = 0;
    try { iv = Math.abs(e.contact.getImpactVelocityAlongNormal()); } catch (_) { /* ignore */ }
    if (iv > TUNING.noseImpact) onHardHit(iv);
  });
}
