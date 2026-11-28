import { TUNING } from '../config/constants.js';
import { nearestIndex } from './track.js';

/**
 * One rule check while the head is rolling.
 * Returns the new idx, stopT and outcome: null | 'fell' | 'stopped' | 'lane'.
 */
export function rollStep({ pos, speed, pts, laneStart, idx, stopT, dt }) {
  const nIdx = nearestIndex(pts, idx, pos);
  if (pos.y < pts[nIdx].y - TUNING.fallDepth) return { idx: nIdx, stopT, outcome: 'fell' };
  const nStop = speed < TUNING.stopSpeed ? stopT + dt : 0;
  if (nStop > TUNING.stopTime) return { idx: nIdx, stopT: nStop, outcome: 'stopped' };
  if (pos.z < laneStart.z - 0.3 && pos.y > laneStart.y - 1) return { idx: nIdx, stopT: nStop, outcome: 'lane' };
  return { idx: nIdx, stopT: nStop, outcome: null };
}

export function progressPct(idx, pts) {
  return (idx / (pts.length - 1)) * 100;
}
