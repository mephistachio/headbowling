// Balance table: every head × every track × release, steered by the bot.
// Releases: a careful pull (0.3), a golden-zone release (0.8) and a full pull released before the rope snaps (1).
// Run: npm run balance
import { LEVELS } from '../src/config/levels.js';
import { HEADS } from '../src/config/heads.js';
import { headName } from '../src/i18n/index.js';
import { simulateRun } from '../src/sim/simulate.js';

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
