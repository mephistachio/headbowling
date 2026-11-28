// Game-design promises, verified by physics with a bot player.
// If tuning breaks the design, these tests say so. Full table: npm run balance
import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/config/levels.js';
import { HEADS } from '../src/config/heads.js';
import { simulateRun } from '../src/sim/simulate.js';
import { headName } from '../src/i18n/index.js';

const levels = LEVELS.map((_, i) => [i + 1, i]); // [number for the title, index]

describe('balance', () => {
  describe.each(HEADS.map(h => [headName(h), h.id]))('%s', (_, headId) => {
    it.each(levels)('a careful throw reaches the pins on track %i', (_, li) => {
      const r = simulateRun({ levelIdx: li, headId, lift: 0.3 });
      expect(r.outcome).toBe('reached');
    });
  });

  it.each(levels)('Marie Antoinette stays on track even at full blade height (track %i)', (_, li) => {
    expect(simulateRun({ levelIdx: li, headId: 'antoinette', lift: 1 }).outcome).toBe('reached');
  });

  it("the marquis's prosthetic falls off mid-track", () => {
    const r = simulateRun({ levelIdx: 0, headId: 'marquis', lift: 0.5 });
    expect(r.noseDropped).toBe(true);
  });

  it('the noseless marquis is faster than the wig', () => {
    const m = simulateRun({ levelIdx: 0, headId: 'marquis', lift: 0.3 });
    const w = simulateRun({ levelIdx: 0, headId: 'antoinette', lift: 0.3 });
    expect(m.time).toBeLessThan(w.time);
  });

  it('a higher blade means a faster run', () => {
    const low = simulateRun({ levelIdx: 0, headId: 'peasant', lift: 0.3 });
    const high = simulateRun({ levelIdx: 0, headId: 'peasant', lift: 1 });
    expect(high.time).toBeLessThan(low.time);
  });

  it('without steering the head does not reach the pins on a curvy track', () => {
    const r = simulateRun({ levelIdx: 2, headId: 'peasant', lift: 1, bot: () => ({ s: 0, f: 0 }) });
    expect(r.outcome).not.toBe('reached');
  });

  it.each(levels)('no track takes longer than 35 seconds (track %i)', (_, li) => {
    for (const h of HEADS) {
      const r = simulateRun({ levelIdx: li, headId: h.id, lift: 0.3 });
      expect(r.time).toBeLessThan(35);
    }
  });
});
