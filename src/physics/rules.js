import { TUNING, HEAD_R } from '../config/constants.js';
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

/* ---------- lane edges (GDD → "Lane edges", D-008) ---------- */

export function createLaneEdgeState() { return { inGutter: false, lostAt: null }; }

/**
 * Watches the head on the bowling lane and reports edge events, once each:
 *  gutterIn / gutterOut (gutter lanes: the head dropped into a channel, or came back onto the lane),
 *  fell (left the side of the lane and dropped away), ranOut (dropped off the far end, past the pins).
 * After fell or ranOut the head is lost: no more events. state is mutated; time is stamped on each event.
 * pos: head centre; laneStart: where the lane begins; half: half the playing width; edge: 'gutter' | 'open'.
 */
export function laneEdgeStep(state, { pos, laneStart, half, edge, time }, T = TUNING) {
  if (state.lostAt !== null) return [];
  const out = [];
  const dx = Math.abs(pos.x - laneStart.x), dy = pos.y - laneStart.y;
  const ev = type => out.push({ type, time, x: pos.x - laneStart.x, z: pos.z - laneStart.z });

  if (dy < -T.laneFallDepth) {
    ev(pos.z < laneStart.z - T.laneLength ? 'ranOut' : 'fell');
    state.lostAt = time;
  } else if (edge === 'gutter') {
    const restY = HEAD_R;                                   // head centre height on the lane surface
    if (!state.inGutter && dx > half && dy < restY - T.gutterDepth * T.gutterInFrac) { state.inGutter = true; ev('gutterIn'); }
    else if (state.inGutter && dx < half && dy > restY - T.gutterDepth * T.gutterOutFrac) { state.inGutter = false; ev('gutterOut'); }
  }
  return out;
}

/** True when the attempt on the lane is over: time up, all pins down, or the head was lost and the pins had time to settle. */
export function bowlEnded({ bowlT, allDown, lostAt }, T = TUNING) {
  return bowlT > T.bowlTime
    || (allDown && bowlT > T.bowlEarly)
    || (lostAt !== null && lostAt !== undefined && bowlT - lostAt > T.fellSettleTime);
}
