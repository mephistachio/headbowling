// Lane edges (D-008, GDD → "Lane edges"): the pure rules, the layout, the camera and the bot on the real tracks.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { LEVELS } from '../src/config/levels.js';
import { HEADS } from '../src/config/heads.js';
import { TUNING, HEAD_R } from '../src/config/constants.js';
import { generateTrackPoints, trackLayout, laneHalfWidth } from '../src/physics/track.js';
import { createLaneEdgeState, laneEdgeStep, bowlEnded } from '../src/physics/rules.js';
import { simulateRun, autopilot } from '../src/sim/simulate.js';
import { createCameraRig } from '../src/render/cameraRig.js';
import { headName } from '../src/i18n/index.js';
import { hasKey } from '../src/i18n/index.js';

const LS = { x: 1, y: -20, z: -100 };                       // a lane start, anywhere
const half = 1.8;
const step = (st, p, edge = 'gutter', time = 0) => laneEdgeStep(st, { pos: p, laneStart: LS, half, edge, time });
const at = (dx, dy, dz = -3) => ({ x: LS.x + dx, y: LS.y + dy, z: LS.z + dz });
const types = ev => ev.map(e => e.type);

describe('level data', () => {
  it('every track declares its lane edge as gutter or open; tracks 1 and 2 are gutters, track 3 is open', () => {
    for (const l of LEVELS) expect(['gutter', 'open']).toContain(l.laneEdge);
    expect(LEVELS.map(l => l.laneEdge)).toEqual(['gutter', 'gutter', 'open']);
  });

  it('every open track can have its own fall line; a default exists as the fallback', () => {
    expect(hasKey('laneEdge.fell.default')).toBe(true);
    for (const l of LEVELS.filter(l => l.laneEdge === 'open')) expect(hasKey(`laneEdge.fell.${l.id}`)).toBe(true);
  });
});

describe('lane layout', () => {
  const layout = level => trackLayout(level, generateTrackPoints(level));
  const lanes = LEVELS.map(l => [l.id, l]);

  it.each(lanes)('%s: the lane block is as wide as laneHalfWidth says and still the last block', (_n, level) => {
    const { boxes } = layout(level);
    const lane = boxes.at(-1);
    expect(lane.kind).toBe('lane');
    expect(lane.size[0]).toBeCloseTo(2 * laneHalfWidth(level), 6);
    expect(lane.size[2]).toBe(TUNING.laneLength);
  });

  it('gutter tracks have a channel on each side: a floor below the lane and an outer wall above it', () => {
    for (const level of LEVELS.filter(l => l.laneEdge === 'gutter')) {
      const { boxes, laneStart } = layout(level);
      const floors = boxes.filter(b => b.kind === 'gutter'), walls = boxes.filter(b => b.kind === 'gutterWall');
      expect(floors).toHaveLength(2);
      expect(walls).toHaveLength(2);
      for (const f of floors) {
        expect(f.pos.y + f.size[1] / 2).toBeCloseTo(laneStart.y - TUNING.gutterDepth, 6);        // floor surface
        expect(f.size[0]).toBeGreaterThan(2 * HEAD_R);                                             // a head fits
      }
      for (const w of walls) expect(w.pos.y + w.size[1] / 2).toBeCloseTo(laneStart.y + TUNING.gutterWallHeight, 6);
      // mirrored about the lane centre
      expect(floors[0].pos.x - laneStart.x).toBeCloseTo(-(floors[1].pos.x - laneStart.x), 6);
      expect(walls[0].pos.x - laneStart.x).toBeCloseTo(-(walls[1].pos.x - laneStart.x), 6);
      // the lane block is thick enough to be the inner wall of the channel
      expect(boxes.at(-1).size[1]).toBeGreaterThan(TUNING.gutterDepth);
    }
  });

  it('open tracks have no rails at all', () => {
    for (const level of LEVELS.filter(l => l.laneEdge === 'open')) {
      const { boxes } = layout(level);
      expect(boxes.filter(b => b.kind === 'gutter' || b.kind === 'gutterWall')).toHaveLength(0);
    }
  });

  it('a gutter is deep enough to notice but shallow enough that a hopping head can pop out', () => {
    expect(TUNING.gutterDepth).toBeGreaterThan(0.1);
    expect(TUNING.gutterDepth).toBeLessThan(HEAD_R);
    expect(TUNING.gutterWidth).toBeGreaterThan(2 * HEAD_R);
  });
});

describe('laneEdgeStep', () => {
  it('on the lane: nothing happens', () => {
    const st = createLaneEdgeState();
    expect(step(st, at(0, HEAD_R))).toEqual([]);
    expect(step(st, at(half - 0.1, HEAD_R))).toEqual([]);
    expect(st.lostAt).toBeNull();
  });

  it('gutterIn fires once when the head drops into a channel, gutterOut once when it is back over the lane', () => {
    const st = createLaneEdgeState();
    const low = HEAD_R - TUNING.gutterDepth;
    expect(types(step(st, at(half + 0.3, low), 'gutter', 1))).toEqual(['gutterIn']);
    expect(step(st, at(half + 0.4, low))).toEqual([]);                      // still in: no repeat
    expect(types(step(st, at(half - 0.1, HEAD_R), 'gutter', 2))).toEqual(['gutterOut']);
    expect(step(st, at(0, HEAD_R))).toEqual([]);
    expect(types(step(st, at(half + 0.3, low), 'gutter', 3))).toEqual(['gutterIn']);   // it can drop in again
    expect(st.lostAt).toBeNull();                                           // the run goes on
  });

  it('an event carries its time and the head position relative to the lane start', () => {
    const [e] = step(createLaneEdgeState(), at(2.2, HEAD_R - TUNING.gutterDepth, -7), 'gutter', 1.5);
    expect(e).toMatchObject({ type: 'gutterIn', time: 1.5 });
    expect(e.x).toBeCloseTo(2.2, 6);
    expect(e.z).toBeCloseTo(-7, 6);
  });

  it('hopping on the lane edge is not a gutter: the head centre must be past the edge', () => {
    const st = createLaneEdgeState();
    expect(step(st, at(half - 0.2, HEAD_R - TUNING.gutterDepth))).toEqual([]);
  });

  it('hysteresis: a small hop inside the channel does not count as popping out', () => {
    const st = createLaneEdgeState();
    step(st, at(half + 0.4, HEAD_R - TUNING.gutterDepth));
    expect(step(st, at(half + 0.4, HEAD_R - TUNING.gutterDepth * 0.1))).toEqual([]);    // higher, but not over the lane
    expect(st.inGutter).toBe(true);
  });

  it('open lane: no gutter events, only the fall', () => {
    const st = createLaneEdgeState();
    expect(step(st, at(half + 0.4, HEAD_R - TUNING.gutterDepth), 'open')).toEqual([]);
    expect(types(step(st, at(half + 1, -TUNING.laneFallDepth - 0.1), 'open', 2))).toEqual(['fell']);
  });

  it('a head that drops away beside the lane has fallen; past the far end it has run out; then no more events', () => {
    const side = createLaneEdgeState();
    expect(types(step(side, at(4, -TUNING.laneFallDepth - 0.1, -5), 'gutter', 1))).toEqual(['fell']);
    expect(side.lostAt).toBe(1);
    expect(step(side, at(0, HEAD_R, -5), 'gutter', 2)).toEqual([]);
    const end = createLaneEdgeState();
    expect(types(step(end, at(0, -TUNING.laneFallDepth - 0.1, -TUNING.laneLength - 1), 'open', 1))).toEqual(['ranOut']);
  });
});

describe('bowlEnded', () => {
  const base = { bowlT: 0, allDown: false, lostAt: null };
  it('keeps the old rules: time up, or all pins down after the early limit', () => {
    expect(bowlEnded({ ...base, bowlT: TUNING.bowlTime - 0.1 })).toBe(false);
    expect(bowlEnded({ ...base, bowlT: TUNING.bowlTime + 0.1 })).toBe(true);
    expect(bowlEnded({ ...base, bowlT: TUNING.bowlEarly - 0.1, allDown: true })).toBe(false);
    expect(bowlEnded({ ...base, bowlT: TUNING.bowlEarly + 0.1, allDown: true })).toBe(true);
  });

  it('once the head is lost the attempt ends after the pins have had fellSettleTime to settle', () => {
    expect(bowlEnded({ ...base, bowlT: 1 + TUNING.fellSettleTime - 0.1, lostAt: 1 })).toBe(false);
    expect(bowlEnded({ ...base, bowlT: 1 + TUNING.fellSettleTime + 0.1, lostAt: 1 })).toBe(true);
    expect(TUNING.fellSettleTime).toBeGreaterThan(0.5);        // long enough for pins to topple
  });
});

describe('camera once the head is lost', () => {
  const fakeBody = y => ({ position: { x: 3, y, z: -20 }, velocity: { x: 0, y: 0, z: 0 } });
  const pts = generateTrackPoints(LEVELS[0]);

  it('stops following a head that falls into the void and frames the pins instead', () => {
    const cam = new THREE.PerspectiveCamera();
    const rig = createCameraRig(cam, () => 0.5);
    const focus = { x: 0, y: -10, z: -70 };
    const body = fakeBody(-10);
    for (let i = 0; i < 120; i++) { body.position.y -= 0.2; rig.update(1 / 60, { headBody: body, phase: 'bowl', pts, idx: 50, t: i / 60, focus }); }
    for (let i = 0; i < 180; i++) { body.position.y -= 0.2; rig.update(1 / 60, { headBody: body, phase: 'bowl', pts, idx: 50, t: 4 + i / 60, focus }); }
    expect(body.position.y).toBeLessThan(-70);                       // the head is far below
    expect(cam.position.y).toBeGreaterThan(focus.y);                  // the camera did not follow it down
    expect(cam.position.x).toBeCloseTo(focus.x, 0);
    expect(cam.position.y).toBeCloseTo(focus.y + TUNING.pinCamUp, 0);
    expect(cam.position.z).toBeCloseTo(focus.z + TUNING.pinCamBack, 0);
  });

  it('without a focus it still chases the head (no regression)', () => {
    const cam = new THREE.PerspectiveCamera();
    const rig = createCameraRig(cam, () => 0.5);
    const body = fakeBody(-10);
    for (let i = 0; i < 240; i++) rig.update(1 / 60, { headBody: body, phase: 'bowl', pts, idx: 50, t: i / 60 });
    expect(cam.position.x).toBeCloseTo(3, 0);
    expect(cam.position.z).toBeCloseTo(-20 + 6.5, 0);
  });
});

/* ---------- the bot on the real tracks ---------- */

const GUTTER = LEVELS.map((l, i) => [i + 1, i]).filter(([, i]) => LEVELS[i].laneEdge === 'gutter');
const grid = HEADS.flatMap(h => GUTTER.map(([n, li]) => [headName(h), n, h.id, li]));
const SPINS = [-1, 0, 1];
const PULLS = [0.3, 0.8, 1];

describe('gutter tracks keep every head on the world', () => {
  it.each(grid)('%s, track %i: no head ever falls off the side, over every spin and pull', (_n, _t, headId, li) => {
    for (const spin of SPINS) for (const lift of PULLS) {
      const r = simulateRun({ levelIdx: li, headId, lift, spin });
      if (r.outcome !== 'reached') continue;                      // did not make it to the lane: no lane events to check
      expect(r.laneEvents.filter(e => e.type === 'fell'), `${headId} spin ${spin} pull ${lift}`).toEqual([]);
    }
  }, 240_000);

  it('a full hook into the wall drops the Peasant into a gutter and the result is still returned', () => {
    const r = simulateRun({ levelIdx: 0, headId: 'peasant', lift: 0.5, spin: 1 });
    expect(r.outcome).toBe('reached');
    expect(types(r.laneEvents)).toContain('gutterIn');
    expect(r.knocked).toBeGreaterThanOrEqual(0);
  });
});

describe('the open track (track 3)', () => {
  // steered to the lane like a player, then hands off with full spin
  const handsOff = a => (a.phase === 'bowl' ? { s: 0, f: 0 } : autopilot(a));
  const LI = LEVELS.findIndex(l => l.laneEdge === 'open');

  it('full spin and no steering on the lane can fall off, and the attempt still ends cleanly with a result', () => {
    const falls = [];
    for (const spin of [-1, 1]) {
      const r = simulateRun({ levelIdx: LI, headId: 'peasant', lift: 0.5, spin, bot: handsOff });
      expect(r.outcome).toBe('reached');                          // it did get to the lane, and the attempt ended: no hang, no throw
      expect(Number.isInteger(r.knocked)).toBe(true);
      expect(r.knocked).toBeLessThanOrEqual(10);
      expect(r.time).toBeLessThan(35);
      falls.push(r.laneEvents.find(e => e.type === 'fell'));
    }
    expect(falls.some(Boolean)).toBe(true);
    for (const e of falls.filter(Boolean)) expect(e.time).toBeGreaterThan(0);
  }, 120_000);

  it('after a fall the run ends once the pins settle, not at the full bowl time', () => {
    for (const spin of [-1, 1]) {
      const r = simulateRun({ levelIdx: LI, headId: 'peasant', lift: 0.5, spin, bot: handsOff });
      const fell = r.laneEvents.find(e => e.type === 'fell');
      if (!fell) continue;
      expect(fell.time).toBeLessThan(TUNING.bowlTime);
      expect(types(r.laneEvents).filter(x => x === 'fell')).toHaveLength(1);
    }
  }, 120_000);

  it('a head that never leaves the lane produces no edge events at all', () => {
    const r = simulateRun({ levelIdx: LI, headId: 'peasant', lift: 0.5, spin: 0 });
    expect(r.outcome).toBe('reached');
    expect(r.laneEvents.filter(e => e.type === 'gutterIn' || e.type === 'gutterOut')).toEqual([]);
  }, 60_000);
});
