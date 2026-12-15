import { describe, it, expect } from 'vitest';
import { TUNING } from '../src/config/constants.js';
import { createTrail } from '../src/render/trail.js';

const fakeScene = () => { const kids = new Set(); return { add: o => kids.add(o), remove: o => kids.delete(o), kids }; };
const feed = (trail, n, step = 0.2, dt = 1 / 60) => {
  for (let i = 0; i < n; i++) trail.update(dt, { x: Math.sin(i * 0.1) * 0.5, z: -i * step }, 0.05);
};

describe('hook trail', () => {
  it('is hidden until fed, then shows a ribbon', () => {
    const scene = fakeScene();
    const tr = createTrail(scene);
    expect(scene.kids.has(tr.mesh)).toBe(true);
    expect(tr.mesh.visible).toBe(false);
    feed(tr, 10);
    expect(tr.mesh.visible).toBe(true);
    expect(tr.count).toBeGreaterThan(2);
  });

  it('fades along its length: newest point is the most opaque, oldest the faintest', () => {
    const tr = createTrail(fakeScene());
    feed(tr, 40);
    const n = tr.count;
    expect(tr.alphaAt(n - 1)).toBeGreaterThan(tr.alphaAt(0));
    expect(tr.alphaAt(n - 1)).toBeLessThanOrEqual(TUNING.trailOpacity + 1e-9);
    expect(tr.alphaAt(0)).toBeGreaterThanOrEqual(0);
  });

  it('keeps only about trailSeconds of tail', () => {
    const tr = createTrail(fakeScene());
    feed(tr, Math.round(TUNING.trailSeconds * 60 * 3));       // three times the tail length
    // the head moves 0.2 m per frame, so every committed point is a new one: expect roughly trailSeconds * 60
    expect(tr.count).toBeLessThanOrEqual(Math.ceil(TUNING.trailSeconds * 60) + 2);
    expect(tr.count).toBeGreaterThan(TUNING.trailSeconds * 60 * 0.8);
  });

  it('never grows past its buffer, even at very high point density', () => {
    const tr = createTrail(fakeScene());
    for (let i = 0; i < 3000; i++) tr.update(0.0001, { x: 0, z: -i }, 0.05);
    expect(tr.count).toBeLessThanOrEqual(TUNING.trailMaxPoints);
  });

  it('reset clears the ribbon and hides it', () => {
    const tr = createTrail(fakeScene());
    feed(tr, 20);
    tr.reset();
    expect(tr.count).toBe(0);
    expect(tr.mesh.visible).toBe(false);
  });

  it('a curved path leaves a curved ribbon (x varies along it)', () => {
    const tr = createTrail(fakeScene());
    feed(tr, 30);
    const xs = Array.from({ length: tr.count }, (_, i) => tr.pointAt(i).x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.2);
  });

  it('dispose removes it from the scene', () => {
    const scene = fakeScene();
    const tr = createTrail(scene);
    tr.dispose();
    expect(scene.kids.size).toBe(0);
  });
});
