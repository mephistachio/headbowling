import * as THREE from 'three';
import { LEVELS } from '../config/levels.js';
import { HEADS } from '../config/heads.js';
import { TUNING, PIN_COUNT } from '../config/constants.js';
import { clamp } from '../core/math.js';
import { seededRandom } from '../core/random.js';
import { createPhysics, addLayoutBoxes } from '../physics/world.js';
import { generateTrackPoints, trackLayout, trackDir, laneHalfWidth } from '../physics/track.js';
import { pinLayout, createPinBody, isKnocked } from '../physics/pins.js';
import { createHeadBody, launchHead, detachProsthetic, watchHardImpacts } from '../physics/head.js';
import { applySteering, applyAssist, applyHook, headParam } from '../physics/control.js';
import { rollStep, createLaneEdgeState, laneEdgeStep, bowlEnded } from '../physics/rules.js';
import { releaseOutcome, DEFAULT_ZONE } from '../game/release.js';

/**
 * Simple bot: aims a little ahead along the track and damps sideways speed.
 * On the lane it aims at laneStart.x + laneAim (0 = centre, negative = left).
 */
export function autopilot({ pos, vel, pts, idx, fwd, phase, laneStart, laneAim = 0 }) {
  const speed = Math.hypot(vel.x, vel.z);
  const tgt = phase === 'bowl'
    ? { x: laneStart.x + laneAim, z: pos.z - 4 }
    : pts[Math.min(idx + 2 + Math.round(speed / 4), pts.length - 1)];
  const rx = -fwd.z, rz = fwd.x;
  const off = (tgt.x - pos.x) * rx + (tgt.z - pos.z) * rz;
  const vl = vel.x * rx + vel.z * rz;
  return { s: clamp(off * 1.2 - vl * 0.5, -1, 1), f: speed < 3 ? 1 : 0 };
}

/**
 * Runs one attempt without rendering, using the same rules as the game.
 * lift is the raw pull at release; zone, strainT and snapped go through the same release rules as the game.
 * spin -1..1 hooks the head on the lane. laneAim shifts where the bot aims on the lane.
 * Returns { outcome: 'reached'|'fell'|'stopped'|'timeout', release, time, knocked, pinsDown, xAtPins, laneEntry, idx, noseDropped, laneEvents }.
 * laneEvents: [{ type: 'gutterIn'|'gutterOut'|'fell'|'ranOut', time, x, z }] from the bowling lane; time is seconds since lane entry,
 * x and z are relative to the start of the lane. 'fell' and 'ranOut' end the head's run: the attempt carries on only until the pins settle.
 */
export function simulateRun({
  levelIdx, headId, lift,
  spin = 0, zone = DEFAULT_ZONE, strainT = 0, snapped = false, laneAim = 0,
  noseAt = 0.5, maxTime = 90, bot = autopilot, seed = 1
}) {
  const level = LEVELS[levelIdx];
  const H = HEADS.find(h => h.id === headId);
  const rng = seededRandom(seed);
  const { world, mats } = createPhysics();
  const pts = generateTrackPoints(level);
  const { boxes, laneStart } = trackLayout(level, pts);
  addLayoutBoxes(world, mats, boxes);
  const pins = pinLayout(laneStart).map(p => ({ body: createPinBody(world, mats.pin, p), baseY: p.y }));

  const release = releaseOutcome({ lift, zone, strainT, snapped, rng });
  const head = createHeadBody(world, mats.head, H);
  launchHead(head, release.launchLift, { speedMul: release.speedMul, wobble: release.wobble });

  const dt = TUNING.physicsStep;
  const fwd = new THREE.Vector3(0, 0, -1);
  const lanes = new THREE.Vector3(0, 0, -1);
  const firstPinZ = laneStart.z - 6;
  let t = 0, idx = 0, stopT = 0, rollT = 0, bowlT = 0, reachedAt = 0, xAtPins = null, laneEntry = null;
  const laneEvents = [];
  const laneEdge = createLaneEdgeState(), half = laneHalfWidth(level);
  let phase = 'roll', noseOff = !H.prosthetic, nosePending = false, noseDropped = false;
  if (H.prosthetic) watchHardImpacts(head, () => { if (!noseOff && rollT >= TUNING.noseMinTime) nosePending = true; });

  const done = (outcome, extra = {}) => ({
    outcome, release: release.kind, time: t, knocked: 0, pinsDown: [], xAtPins, idx, noseDropped, laneEntry, laneEvents, ...extra
  });

  while (t < maxTime) {
    t += dt;
    fwd.lerp(phase === 'roll' ? trackDir(pts, idx) : lanes, 1 - Math.pow(0.03, dt)).normalize();
    const { s, f } = bot({ pos: head.position, vel: head.velocity, pts, idx, fwd, phase, laneStart, laneAim });
    const laneMul = phase === 'bowl' ? TUNING.laneSteerMul : 1;
    applySteering(head, fwd, s, f, headParam(H, noseOff, 'steer') * laneMul);
    if (phase === 'roll') applyAssist(head, trackDir(pts, idx), release.launchLift, H, noseOff, release.speedMul);
    else applyHook(head, spin, laneStart, H.hook);
    world.step(dt);

    if (phase === 'roll') {
      rollT += dt;
      const r = rollStep({ pos: head.position, speed: head.velocity.length(), pts, laneStart, idx, stopT, dt });
      idx = r.idx; stopT = r.stopT;
      if (!noseOff && (nosePending || idx > (pts.length - 1) * noseAt)) {
        detachProsthetic(head); noseOff = true; noseDropped = true;
      }
      if (r.outcome === 'fell' || r.outcome === 'stopped') return done(r.outcome);
      if (r.outcome === 'lane') {
        phase = 'bowl'; reachedAt = t;
        laneEntry = { x: head.position.x, vx: head.velocity.x, vz: head.velocity.z };
      }
    } else {
      bowlT += dt;
      laneEvents.push(...laneEdgeStep(laneEdge, { pos: head.position, laneStart, half, edge: level.laneEdge, time: bowlT }));
      if (xAtPins === null && head.position.z <= firstPinZ) xAtPins = head.position.x - laneStart.x;
      const down = pins.map((p, i) => (isKnocked(p.body, p.baseY) ? i : -1)).filter(i => i >= 0);
      if (bowlEnded({ bowlT, allDown: down.length === PIN_COUNT, lostAt: laneEdge.lostAt })) {
        return done('reached', { time: reachedAt, knocked: down.length, pinsDown: down });
      }
    }
  }
  return done('timeout');
}
