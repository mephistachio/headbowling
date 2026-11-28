import { describe, it, expect } from 'vitest';
import { loadUnlocked, saveUnlocked } from '../src/game/progress.js';

const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

describe('progress', () => {
  it('defaults to the first track unlocked', () => {
    expect(loadUnlocked(memory())).toBe(1);
    expect(loadUnlocked(null)).toBe(1);
  });

  it('saves and loads', () => {
    const s = memory();
    saveUnlocked(s, 3);
    expect(loadUnlocked(s)).toBe(3);
  });

  it('survives broken storage and garbage data', () => {
    const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
    expect(loadUnlocked(broken)).toBe(1);
    expect(() => saveUnlocked(broken, 2)).not.toThrow();
    expect(loadUnlocked({ getItem: () => 'abc' })).toBe(1);
  });
});
