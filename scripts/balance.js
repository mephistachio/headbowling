// Balance table: every head × every track × release, steered by the bot.
// Releases: a careful pull (0.3), a golden-zone release (0.8) and a full pull released before the rope snaps (1).
// Run: npm run balance
import { LEVELS } from '../src/config/levels.js';
import { HEADS } from '../src/config/heads.js';
import { headName } from '../src/i18n/index.js';
import { simulateRun, autopilot } from '../src/sim/simulate.js';

const rows = [];
for (const H of HEADS) {
  for (let li = 0; li < LEVELS.length; li++) {
    for (const lift of [0.3, 0.8, 1]) {
      const r = simulateRun({ levelIdx: li, headId: H.id, lift });
      rows.push({
        head: headName(H), track: li + 1, pull: lift, release: r.release,
        outcome: r.outcome, 'time, s': r.time.toFixed(1), pins: r.knocked,
        ...(H.prosthetic ? { 'nose dropped': r.noseDropped ? 'yes' : 'no' } : {})
      });
    }
  }
}
console.table(rows);

// Hook: where the head crosses the first pin row on track 1, by spin (metres from the lane centre).
const hook = [];
for (const H of HEADS) {
  const row = { head: headName(H) };
  for (const spin of [-1, -0.5, 0, 0.5, 1]) {
    const r = simulateRun({ levelIdx: 0, headId: H.id, lift: 0.5, spin });
    row[`spin ${spin}`] = r.xAtPins == null ? '—' : `${r.xAtPins.toFixed(2)} m / ${r.knocked}`;
  }
  hook.push(row);
}
console.log('\nHook on track 1 (x at the first pin row / pins knocked):');
console.table(hook);

// Lane edges (D-008): how often a head drops into a gutter, and how often it bounces back out. Numbers only, no pass or fail:
// whether bounce-outs feel right (uncommon for the Peasant, rare for round heads) is a playtest question.
// Every combination of spin and lane aim on the gutter tracks, pull 0.5.
const SPINS = [-1, -0.5, 0, 0.5, 1];
const AIMS = [-1, -0.5, 0, 0.5, 1];
const edge = [];
for (const H of HEADS) {
  for (let li = 0; li < LEVELS.length; li++) {
    if (LEVELS[li].laneEdge !== 'gutter') continue;
    let runs = 0, gutter = 0, bounceOut = 0, fell = 0, ranOut = 0;
    for (const spin of SPINS) {
      for (const laneAim of AIMS) {
        const r = simulateRun({ levelIdx: li, headId: H.id, lift: 0.5, spin, laneAim });
        if (r.outcome !== 'reached') continue;
        runs++;
        const types = r.laneEvents.map(e => e.type);
        if (types.includes('gutterIn')) gutter++;
        if (types.includes('gutterOut')) bounceOut++;
        if (types.includes('fell')) fell++;
        if (types.includes('ranOut')) ranOut++;
      }
    }
    edge.push({ head: headName(H), track: li + 1, runs, 'in gutter': gutter, 'bounced out': bounceOut, 'fell off': fell, 'ran off the end': ranOut });
  }
}
console.log('\nLane edges on gutter tracks (runs = spin × lane aim, pull 0.5; counts are runs with at least one such event):');
console.table(edge);

// Open lane: steered to the lane like a player, then hands off. Falling ends the head's run; pins already down still count.
const handsOff = a => (a.phase === 'bowl' ? { s: 0, f: 0 } : autopilot(a));
const open = [];
for (const H of HEADS) {
  for (let li = 0; li < LEVELS.length; li++) {
    if (LEVELS[li].laneEdge !== 'open') continue;
    for (const spin of [-1, 0, 1]) {
      const r = simulateRun({ levelIdx: li, headId: H.id, lift: 0.5, spin, bot: handsOff });
      const fell = r.laneEvents.find(e => e.type === 'fell');
      open.push({ head: headName(H), track: li + 1, spin, outcome: r.outcome, pins: r.knocked, 'fell at, s': fell ? fell.time.toFixed(2) : '—' });
    }
  }
}
console.log('\nOpen lane, hands off the steering on the lane:');
console.table(open);
