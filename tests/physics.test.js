import { describe, it, expect } from 'vitest';
import CANNON from '../src/lib/cannon.js';
import { HEADS } from '../src/config/heads.js';
import { COLLISION, TUNING } from '../src/config/constants.js';
import { createPhysics, addStaticBox } from '../src/physics/world.js';
import { pinLayout, createPinBody, isKnocked } from '../src/physics/pins.js';
import { createHeadBody, detachProsthetic, createLooseNose, launchHead, NOSE_OFFSET } from '../src/physics/head.js';
import { headParam, readSteering, applyHook } from '../src/physics/control.js';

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

describe('launch', () => {
  const fresh = () => { const { world, mats } = createPhysics(); return createHeadBody(world, mats.head, head('peasant')); };

  it('without options it launches straight, exactly as before', () => {
    const b = fresh();
    const V = launchHead(b, 0.5);
    expect(V).toBeCloseTo(TUNING.launchBase + 0.5 * TUNING.launchPerLift, 6);
    expect(b.velocity.x).toBe(0);
    expect(b.velocity.z).toBeCloseTo(-V, 6);
  });

  it('the golden bonus scales the forward speed', () => {
    const plain = launchHead(fresh(), 0.88);
    const golden = launchHead(fresh(), 0.88, { speedMul: 1 + TUNING.goldenBonus });
    expect(golden / plain).toBeCloseTo(1 + TUNING.goldenBonus, 6);
  });

  it('wobble kicks the head sideways to its side', () => {
    const l = fresh(); launchHead(l, 0.88, { wobble: -1 });
    const r = fresh(); launchHead(r, 0.88, { wobble: 1 });
    expect(l.velocity.x).toBeCloseTo(-TUNING.wobbleSideSpeed, 6);
    expect(r.velocity.x).toBeCloseTo(TUNING.wobbleSideSpeed, 6);
    expect(r.angularVelocity.y).toBeGreaterThan(0);
  });
});

describe('hook', () => {
  const laneStart = { x: 0, y: 0, z: -100 };
  const at = z => { const { world, mats } = createPhysics(); const b = createHeadBody(world, mats.head, head('peasant')); b.position.set(0, 0.5, z); return { world, b }; };

  it('pushes the head towards the spin side on the first metres of the lane', () => {
    for (const spin of [-1, 1]) {
      const { b } = at(-102);
      applyHook(b, spin, laneStart);
      expect(Math.sign(b.force.x)).toBe(spin);
      expect(Math.abs(b.force.x)).toBeCloseTo(TUNING.hookForce, 6);
      expect(b.force.z).toBe(0);
    }
  });

  it('scales the hook by the head multiplier, and every head defines one', () => {
    const { b } = at(-102);
    applyHook(b, 1, laneStart, 2);
    expect(b.force.x).toBeCloseTo(TUNING.hookForce * 2, 6);
    HEADS.forEach(h => expect(h.hook).toBeGreaterThan(0));
  });

  it('does nothing without spin or past the hook zone', () => {
    const a = at(-102); applyHook(a.b, 0, laneStart); expect(a.b.force.x).toBe(0);
    const c = at(laneStart.z - TUNING.hookZone - 0.1); applyHook(c.b, 1, laneStart); expect(c.b.force.x).toBe(0);
  });
});
