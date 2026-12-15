import CANNON from '../lib/cannon.js';
import { COLLISION, TUNING } from '../config/constants.js';

export function createPhysics() {
  const world = new CANNON.World();
  world.gravity.set(0, -9.82, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.solver.iterations = 12;

  const mats = {
    track: new CANNON.Material('track'),
    head: new CANNON.Material('head'),
    pin: new CANNON.Material('pin'),
    wall: new CANNON.Material('wall')       // outer wall of a gutter: bouncier than the lane, so a head can ricochet back
  };
  const cm = (a, b, friction, restitution) =>
    world.addContactMaterial(new CANNON.ContactMaterial(a, b, { friction, restitution }));
  cm(mats.track, mats.head, 0.35, 0.08);
  cm(mats.head, mats.pin, 0.2, 0.35);
  cm(mats.track, mats.pin, 0.45, 0.1);
  cm(mats.pin, mats.pin, 0.2, 0.3);
  cm(mats.wall, mats.head, TUNING.gutterWallFriction, TUNING.gutterWallBounce);
  return { world, mats };
}

/** box: { size:[w,h,d], pos:{x,y,z}, quat:{x,y,z,w}|null } */
export function addStaticBox(world, material, box) {
  const [w, h, d] = box.size;
  const b = new CANNON.Body({ mass: 0, material, collisionFilterMask: COLLISION.WORLD_MASK });
  b.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)));
  b.position.set(box.pos.x, box.pos.y, box.pos.z);
  if (box.quat) b.quaternion.set(box.quat.x, box.quat.y, box.quat.z, box.quat.w);
  world.addBody(b);
  return b;
}

/** Adds every block of a track layout; gutter walls get their own, bouncier material. */
export function addLayoutBoxes(world, mats, boxes) {
  return boxes.map(b => addStaticBox(world, b.kind === 'gutterWall' ? mats.wall : mats.track, b));
}
