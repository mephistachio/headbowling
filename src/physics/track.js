import * as THREE from 'three';
import { STEP, Y0, TUNING } from '../config/constants.js';
import { smoothstep } from '../core/math.js';

/** Track centreline points. Start and end are smoothly straightened. */
export function generateTrackPoints(level) {
  const pts = [];
  for (let i = 0; i <= level.segs; i++) {
    const fade = smoothstep(Math.min(1, i / 8, (level.segs - i) / 12));
    const x = level.amp * (Math.sin(i * level.freq) + 0.4 * Math.sin(i * level.freq * 2.3 + 1) - 0.4 * Math.sin(1)) * fade;
    const y = Y0 - i * STEP * level.slope + level.bump * Math.sin(i * 0.15) * fade;
    pts.push(new THREE.Vector3(x, y, -i * STEP));
  }
  return pts;
}

/** Half the width of the lane's playing surface: gutter tracks have a narrower one (the channels take the rest). */
export function laneHalfWidth(level, T = TUNING) {
  return (level.laneEdge === 'gutter' ? T.laneWidthGutter : T.laneWidthOpen) / 2;
}

/** Every static block of a level: start pad, track segments, bowling lane. */
export function trackLayout(level, pts) {
  const boxes = [];
  boxes.push({ kind: 'start', size: [3.6, 0.6, 3.6], pos: new THREE.Vector3(0, Y0 - 0.3, 1.8), quat: null });

  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const fwd = new THREE.Vector3().subVectors(b, a);
    const len = fwd.length();
    fwd.normalize();
    const side = new THREE.Vector3().crossVectors(up, fwd).normalize();
    const upv = new THREE.Vector3().crossVectors(fwd, side).normalize();
    const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, upv, fwd));
    const pos = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5).addScaledVector(upv, -0.3);
    boxes.push({ kind: 'segment', index: i, size: [level.width, 0.6, len + 0.4], pos, quat, from: a, side });
  }

  const laneStart = pts[pts.length - 1].clone();
  const L = TUNING.laneLength, half = laneHalfWidth(level);
  const zMid = laneStart.z - L / 2;
  if (level.laneEdge === 'gutter') {
    // a channel on each side: floor, and an outer wall that rises above the lane surface. The lane block's own side is the inner wall.
    const { gutterWidth: gw, gutterDepth: gd, gutterFloorThick: ft, gutterWallThick: wt, gutterWallHeight: wh } = TUNING;
    for (const sgn of [-1, 1]) {
      boxes.push({ kind: 'gutter', size: [gw, ft, L], pos: new THREE.Vector3(laneStart.x + sgn * (half + gw / 2), laneStart.y - gd - ft / 2, zMid), quat: null });
      const wallH = gd + ft + wh;
      boxes.push({ kind: 'gutterWall', size: [wt, wallH, L], pos: new THREE.Vector3(laneStart.x + sgn * (half + gw + wt / 2), laneStart.y + wh - wallH / 2, zMid), quat: null });
    }
  }
  boxes.push({ kind: 'lane', size: [half * 2, 0.6, L], pos: new THREE.Vector3(laneStart.x, laneStart.y - 0.3, zMid), quat: null });
  return { boxes, laneStart };
}

/** Nearest track point, searched only near the current one so we never skip across a loop. */
export function nearestIndex(pts, idx, p) {
  let best = idx, bd = Infinity;
  for (let i = Math.max(0, idx - 3); i < Math.min(pts.length, idx + 8); i++) {
    const dx = pts[i].x - p.x, dz = pts[i].z - p.z, d = dx * dx + dz * dz;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/** Horizontal track direction near point i. */
export function trackDir(pts, i) {
  const a = pts[Math.min(i, pts.length - 1)], b = pts[Math.min(i + 3, pts.length - 1)];
  const v = new THREE.Vector3(b.x - a.x, 0, b.z - a.z);
  return v.lengthSq() > 0.01 ? v.normalize() : new THREE.Vector3(0, 0, -1);
}
