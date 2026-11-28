import { describe, it, expect } from 'vitest';
import { evaluateAttempt, stars, winTitleKey } from '../src/game/scoring.js';

const base = { knockedNow: 3, used: 1, totalHeads: 3, levelIdx: 0, levelCount: 3, unlocked: 1 };

describe('scoring', () => {
  it('stars depend on how many heads were used', () => {
    expect(stars(1, 3)).toBe('★★★');
    expect(stars(2, 3)).toBe('★★☆');
    expect(stars(3, 3)).toBe('★☆☆');
  });

  it('win titles follow bowling', () => {
    expect(winTitleKey(1)).toBe('result.strike');
    expect(winTitleKey(2)).toBe('result.spare');
    expect(winTitleKey(3)).toBe('result.cleared');
  });

  it('all pins down: win and unlock the next track', () => {
    const r = evaluateAttempt({ ...base, standing: 0, headsLeft: 2 });
    expect(r.type).toBe('win');
    expect(r.hasNext).toBe(true);
    expect(r.unlocked).toBe(2);
  });

  it('winning the last track unlocks nothing', () => {
    const r = evaluateAttempt({ ...base, standing: 0, headsLeft: 0, levelIdx: 2, unlocked: 3 });
    expect(r.hasNext).toBe(false);
    expect(r.unlocked).toBe(3);
  });

  it('replaying an earlier track never reduces progress', () => {
    const r = evaluateAttempt({ ...base, standing: 0, headsLeft: 1, levelIdx: 0, unlocked: 3 });
    expect(r.unlocked).toBe(3);
  });

  it('out of heads: lose with a score', () => {
    const r = evaluateAttempt({ ...base, standing: 4, headsLeft: 0, used: 3 });
    expect(r).toMatchObject({ type: 'lose', titleKey: 'result.headsOut', score: 6, standing: 4 });
  });

  it('intermediate attempt: title depends on what happened', () => {
    expect(evaluateAttempt({ ...base, standing: 7, headsLeft: 2 })).toMatchObject({ titleKey: 'result.knocked', titleParams: { n: 3 } });
    expect(evaluateAttempt({ ...base, standing: 10, knockedNow: 0, headsLeft: 2 }).titleKey).toBe('result.missed');
    expect(evaluateAttempt({ ...base, standing: 10, headsLeft: 2, reason: 'fell' }).titleKey).toBe('result.didNotMakeIt');
  });
});
