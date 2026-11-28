import CANNON from '../lib/cannon.js';
import { COLLISION } from '../config/constants.js';

/** Classic 1-2-3-4 triangle, apex towards the head. */
export function pinLayout(laneStart) {
  const out = [];
  for (let r = 0; r < 4; r++) {
    for (let k = 0; k <= r; k++) {
      out.push({ x: laneStart.x + (k - r / 2) * 0.62, y: laneStart.y + 0.46, z: laneStart.z - 6 - r * 0.54 });
    }
  }
  return out;
}

const PIN_ORIENT = new CANNON.Quaternion();
PIN_ORIENT.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2); // cannon cylinders lie along Z

export function createPinBody(world, material, pos) {
  const body = new CANNON.Body({ mass: 0.35, material, angularDamping: 0.2, linearDamping: 0.05, collisionFilterMask: COLLISION.WORLD_MASK });
  body.addShape(new CANNON.Cylinder(0.13, 0.15, 0.9, 12), new CANNON.Vec3(), PIN_ORIENT);
  body.position.set(pos.x, pos.y, pos.z);
  world.addBody(body);
  return body;
}

const UP = new CANNON.Vec3(0, 1, 0);
/** A pin counts as knocked once it tilts past ~41° or falls off the lane. */
export function isKnocked(body, baseY) {
  const u = body.quaternion.vmult(UP);
  return u.y < 0.75 || body.position.y < baseY - 0.8;
}
