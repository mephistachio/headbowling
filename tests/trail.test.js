import { describe, it, expect } from 'vitest';
import { TUNING } from '../src/config/constants.js';
import * as THREE from 'three';
import { createTrail } from '../src/render/trail.js';
import { M } from '../src/render/materials.js';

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

  describe('cream core with a red edge', () => {
    const lum = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

    it('uses the GDD palette: cream #f3e9d6 core, red #c0342b edge', () => {
      expect(TUNING.trailCoreColor).toBe(0xf3e9d6);
      expect(TUNING.trailEdgeColor).toBe(0xc0342b);
    });

    it('every point has four vertices across: red outside, cream in the middle, mirrored', () => {
      const tr = createTrail(fakeScene());
      feed(tr, 30);
      const core = new THREE.Color(TUNING.trailCoreColor), edge = new THREE.Color(TUNING.trailEdgeColor);
      for (const i of [1, 10, tr.count - 1]) {
        const [oL, iL, iR, oR] = tr.sectionAt(i);
        for (const [v, c] of [[oL, edge], [iL, core], [iR, core], [oR, edge]]) {
          expect(v.r).toBeCloseTo(c.r, 5); expect(v.g).toBeCloseTo(c.g, 5); expect(v.b).toBeCloseTo(c.b, 5);
        }
      }
    });

    it('is as wide as TUNING says: whole ribbon trailEdgeWidth, cream core trailWidth', () => {
      const tr = createTrail(fakeScene());
      feed(tr, 30);
      const [oL, iL, iR, oR] = tr.sectionAt(10);
      const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
      expect(d(oL, oR)).toBeCloseTo(TUNING.trailEdgeWidth, 4);
      expect(d(iL, iR)).toBeCloseTo(TUNING.trailWidth, 4);
      expect(TUNING.trailEdgeWidth).toBeGreaterThan(TUNING.trailWidth);
      // symmetric about the path: the middle of the core is the middle of the ribbon
      expect((iL.x + iR.x) / 2).toBeCloseTo((oL.x + oR.x) / 2, 5);
      expect((iL.z + iR.z) / 2).toBeCloseTo((oL.z + oR.z) / 2, 5);
    });

    it('all four vertices of a point share one alpha, so the fade runs along the tail only', () => {
      const tr = createTrail(fakeScene());
      feed(tr, 30);
      const a = tr.sectionAt(tr.count - 1).map(v => v.a);
      expect(new Set(a.map(x => x.toFixed(5))).size).toBe(1);
      expect(a[0]).toBeCloseTo(tr.alphaAt(tr.count - 1), 5);
    });

    it('reads against the lane: the core is much brighter than the lane and the edge is clearly red', () => {
      const lane = M.lane.color, core = new THREE.Color(TUNING.trailCoreColor), edge = new THREE.Color(TUNING.trailEdgeColor);
      expect(lum(core) - lum(lane)).toBeGreaterThan(0.2);
      expect(edge.r).toBeGreaterThan(2 * edge.g);
      expect(edge.r).toBeGreaterThan(2 * edge.b);
    });

    it('stays inside the 16-bit index range at full buffer', () => {
      expect(TUNING.trailMaxPoints * 4).toBeLessThan(65536);
    });
  });
});
