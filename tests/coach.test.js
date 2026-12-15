import { describe, it, expect } from 'vitest';
import { TUNING } from '../src/config/constants.js';
import { COACH_KEY, loadCoachCount, saveCoachCount, shouldCoach } from '../src/game/coach.js';

const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };

describe('spin coach counter', () => {
  it('coaches exactly the first coachAttempts attempts', () => {
    expect(TUNING.coachAttempts).toBe(2);
    expect(shouldCoach(0)).toBe(true);
    expect(shouldCoach(1)).toBe(true);
    expect(shouldCoach(2)).toBe(false);
    expect(shouldCoach(50)).toBe(false);
  });

  it('starts at zero and round-trips', () => {
    const s = memory();
    expect(loadCoachCount(s)).toBe(0);
    saveCoachCount(s, 2);
    expect(loadCoachCount(s)).toBe(2);
  });

  it('uses its own key, not the unlock save', () => {
    expect(COACH_KEY).not.toBe('headbowl-unlocked');
    const s = memory();
    saveCoachCount(s, 1);
    expect(s.getItem('headbowl-unlocked')).toBeNull();
  });

  it('survives missing storage, throwing storage and garbage', () => {
    expect(loadCoachCount(null)).toBe(0);
    expect(loadCoachCount(broken)).toBe(0);
    expect(() => saveCoachCount(broken, 1)).not.toThrow();
    expect(() => saveCoachCount(null, 1)).not.toThrow();
    for (const bad of ['abc', '-3', 'NaN', '']) expect(loadCoachCount({ getItem: () => bad })).toBe(0);
  });
});
