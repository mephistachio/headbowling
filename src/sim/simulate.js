import * as THREE from 'three';
import { LEVELS } from '../config/levels.js';
import { HEADS } from '../config/heads.js';
import { TUNING, PIN_COUNT } from '../config/constants.js';
import { clamp } from '../core/math.js';
import { createPhysics, addStaticBox } from '../physics/world.js';
import { generateTrackPoints, trackLayout, trackDir } from '../physics/track.js';
import { pinLayout, createPinBody, isKnocked } from '../physics/pins.js';
import { createHeadBody, launchHead, detachProsthetic, watchHardImpacts } from '../physics/head.js';
import { applySteering, applyAssist, headParam } from '../physics/control.js';
import { rollStep } from '../physics/rules.js';

/** Simple bot: aims a little ahead along the track and damps sideways speed. */
export function autopilot({ pos, vel, pts, idx, fwd, phase, laneStart }) {
  const speed = Math.hypot(vel.x, vel.z);
  const tgt = phase === 'bowl'
    ? { x: laneStart.x, z: pos.z - 4 }
    : pts[Math.min(idx + 2 + Math.round(speed / 4), pts.length - 1)];
  const rx = -fwd.z, rz = fwd.x;
  const off = (tgt.x - pos.x) * rx + (tgt.z - pos.z) * rz;
  const vl = vel.x * rx + vel.z * rz;
  return { s: clamp(off * 1.2 - vl * 0.5, -1, 1), f: speed < 3 ? 1 : 0 };
}

/**
 * Runs one attempt without rendering, using the same rules as the game.
 * Returns { outcome: 'reached'|'fell'|'stopped'|'timeout', time, knocked, noseDropped }.
 */
export function simulateRun({ levelIdx, headId, lift, noseAt = 0.5, maxTime = 90, bot = autopilot }) {
  const level = LEVELS[levelIdx];
  const H = HEADS.find(h => h.id === headId);
  const { world, mats } = createPhysics();
  const pts = generateTrackPoints(level);
  const { boxes, laneStart } = trackLayout(level, pts);
  boxes.forEach(b => addStaticBox(world, mats.track, b));
  const pins = pinLayout(laneStart).map(p => ({ body: createPinBody(world, mats.pin, p), baseY: p.y }));

  const head = createHeadBody(world, mats.head, H);
  launchHead(head, lift);

  const dt = TUNING.physicsStep;
  const fwd = new THREE.Vector3(0, 0, -1);
  const lanes = new THREE.Vector3(0, 0, -1);
  let t = 0, idx = 0, stopT = 0, rollT = 0, bowlT = 0, reachedAt = 0;
  let phase = 'roll', noseOff = !H.prosthetic, nosePending = false, noseDropped = false;
  if (H.prosthetic) watchHardImpacts(head, () => { if (!noseOff && rollT >= TUNING.noseMinTime) nosePending = true; });

  while (t < maxTime) {
    t += dt;
    fwd.lerp(phase === 'roll' ? trackDir(pts, idx) : lanes, 1 - Math.pow(0.03, dt)).normalize();
    const { s, f } = bot({ pos: head.position, vel: head.velocity, pts, idx, fwd, phase, laneStart });
    applySteering(head, fwd, s, f, headParam(H, noseOff, 'steer'));
    if (phase === 'roll') applyAssist(head, trackDir(pts, idx), lift, H, noseOff);
    world.step(dt);

    if (phase === 'roll') {
      rollT += dt;
      const r = rollStep({ pos: head.position, speed: head.velocity.length(), pts, laneStart, idx, stopT, dt });
      idx = r.idx; stopT = r.stopT;
      if (!noseOff && (nosePending || idx > (pts.length - 1) * noseAt)) {
        detachProsthetic(head); noseOff = true; noseDropped = true;
      }
      if (r.outcome === 'fell' || r.outcome === 'stopped') return { outcome: r.outcome, time: t, knocked: 0, idx, noseDropped };
      if (r.outcome === 'lane') { phase = 'bowl'; reachedAt = t; }
    } else {
      bowlT += dt;
      const n = pins.filter(p => isKnocked(p.body, p.baseY)).length;
      if (bowlT > TUNING.bowlTime || (n === PIN_COUNT && bowlT > TUNING.bowlEarly)) {
        return { outcome: 'reached', time: reachedAt, knocked: n, idx, noseDropped };
      }
    }
  }
  return { outcome: 'timeout', time: t, knocked: 0, idx, noseDropped };
}
