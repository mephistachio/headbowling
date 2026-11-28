import { describe, it, expect } from 'vitest';
import CANNON from '../src/lib/cannon.js';
import { HEADS } from '../src/config/heads.js';
import { COLLISION } from '../src/config/constants.js';
import { createPhysics, addStaticBox } from '../src/physics/world.js';
import { pinLayout, createPinBody, isKnocked } from '../src/physics/pins.js';
import { createHeadBody, detachProsthetic, createLooseNose, NOSE_OFFSET } from '../src/physics/head.js';
import { headParam, readSteering } from '../src/physics/control.js';

const head = id => HEADS.find(h => h.id === id);
const canCollide = (a, b) => (a.collisionFilterGroup & b.collisionFilterMask) !== 0 && (b.collisionFilterGroup & a.collisionFilterMask) !== 0;

describe('pins', () => {
  it('10 pins in a 1-2-3-4 triangle', () => {
    const pins = pinLayout({ x: 0, y: 0, z: 0 });
    expect(pins).toHaveLength(10);
    const rows = new Map();
    pins.forEach(p => rows.set(p.z.toFixed(2), (rows.get(p.z.toFixed(2)) || 0) + 1));
    expect([...rows.values()]).toEqual([1, 2, 3, 4]);
  });

  it('isKnocked: standing / tilted / fallen', () => {
    const { world, mats } = createPhysics();
    const b = createPinBody(world, mats.pin, { x: 0, y: 1, z: 0 });
    expect(isKnocked(b, 1)).toBe(false);
    b.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), Math.PI / 3);
    expect(isKnocked(b, 1)).toBe(true);
    b.quaternion.set(0, 0, 0, 1);
    b.position.y = -1;
    expect(isKnocked(b, 1)).toBe(true);
  });
});

describe('heads', () => {
  it('shape count matches the anatomy', () => {
    const { world, mats } = createPhysics();
    expect(createHeadBody(world, mats.head, head('peasant')).shapes).toHaveLength(4);    // skull, nose, 2 ears
    expect(createHeadBody(world, mats.head, head('antoinette')).shapes).toHaveLength(5); // + wig
    expect(createHeadBody(world, mats.head, head('marquis')).shapes).toHaveLength(4);    // skull, 2 ears, prosthetic
  });

  it('detaching removes the prosthetic, not an ear', () => {
    const { world, mats } = createPhysics();
    const b = createHeadBody(world, mats.head, head('marquis'));
    const last = b.shapeOffsets.at(-1);
    expect([last.x, last.y, last.z]).toEqual([NOSE_OFFSET.x, NOSE_OFFSET.y, NOSE_OFFSET.z]);
    detachProsthetic(b);
    expect(b.shapes).toHaveLength(3);
    const ears = b.shapeOffsets.filter(o => Math.abs(o.x) === 0.48);
    expect(ears).toHaveLength(2);
  });

  it('the detached nose hits the track and pins but not the head', () => {
    const { world, mats } = createPhysics();
    const h = createHeadBody(world, mats.head, head('marquis'));
    const track = addStaticBox(world, mats.track, { size: [1, 1, 1], pos: { x: 0, y: -5, z: 0 }, quat: null });
    const pin = createPinBody(world, mats.pin, { x: 3, y: 0, z: 0 });
    const nose = createLooseNose(world, mats.pin, new CANNON.Vec3(0, 2, 0), new CANNON.Vec3(), () => 0.5);
    expect(canCollide(nose, h)).toBe(false);
    expect(canCollide(nose, track)).toBe(true);
    expect(canCollide(nose, pin)).toBe(true);
    expect(canCollide(h, track)).toBe(true);
    expect(nose.collisionFilterGroup).toBe(COLLISION.NOSE);
  });

  it('the marquis with his prosthetic uses normal parameters', () => {
    const m = head('marquis');
    expect(headParam(m, false, 'speed')).toBe(1);
    expect(headParam(m, true, 'speed')).toBe(m.speed);
    expect(headParam(head('antoinette'), false, 'speed')).toBe(0.9);
  });
});

describe('steering', () => {
  const idle = { left: false, right: false, up: false, down: false, touch: false, touchX: 0 };

  it('gyro is measured from the calibration point', () => {
    const gyro = { on: true, g: 11, b: 40, g0: 0, b0: 40 };
    expect(readSteering({ gyro, input: idle, width: 400 }).s).toBeCloseTo(0.5, 5);
  });

  it('finger overrides gyro, keys override everything', () => {
    const gyro = { on: true, g: -30, b: 0, g0: 0, b0: 0 };
    expect(readSteering({ gyro, input: { ...idle, touch: true, touchX: 400 }, width: 400 }).s).toBe(1);
    expect(readSteering({ gyro, input: { ...idle, touch: true, touchX: 400, left: true }, width: 400 }).s).toBe(-1);
  });
});
