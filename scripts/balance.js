// Balance table: every head × every track × blade height, steered by the bot.
// Run: npm run balance
import { LEVELS } from '../src/config/levels.js';
import { HEADS } from '../src/config/heads.js';
import { headName } from '../src/i18n/index.js';
import { simulateRun } from '../src/sim/simulate.js';

const rows = [];
for (const H of HEADS) {
  for (let li = 0; li < LEVELS.length; li++) {
    for (const lift of [0.3, 1]) {
      const r = simulateRun({ levelIdx: li, headId: H.id, lift });
      rows.push({
        head: headName(H), track: li + 1, blade: lift,
        outcome: r.outcome, 'time, s': r.time.toFixed(1), pins: r.knocked,
        ...(H.prosthetic ? { 'nose dropped': r.noseDropped ? 'yes' : 'no' } : {})
      });
    }
  }
}
console.table(rows);
