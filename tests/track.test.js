import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/config/levels.js';
import { generateTrackPoints, trackLayout, nearestIndex, trackDir } from '../src/physics/track.js';

describe.each(LEVELS.map((l, i) => [i + 1, l]))('track %i', (_, level) => {
  const pts = generateTrackPoints(level);

  it('has segs + 1 points and starts at the origin', () => {
    expect(pts).toHaveLength(level.segs + 1);
    expect(pts[0].x).toBeCloseTo(0, 6);
    expect(pts[0].y).toBeCloseTo(0, 6);
    expect(pts[0].z).toBeCloseTo(0, 6);
  });

  it('always moves forward (z decreases)', () => {
    for (let i = 1; i < pts.length; i++) expect(pts[i].z).toBeLessThan(pts[i - 1].z);
  });

  it('ends centred, entering the lane at less than 3°', () => {
    const n = pts.length - 1;
    expect(Math.abs(pts[n].x)).toBeLessThan(1e-6);
    expect(Math.abs(pts[n].x - pts[n - 1].x)).toBeLessThan(2 * Math.tan(3 * Math.PI / 180));
  });

  it('goes downhill overall', () => {
    expect(pts[pts.length - 1].y).toBeLessThan(-level.segs * 2 * level.slope * 0.9);
  });

  it('layout: start pad, one block per segment, lane', () => {
    const { boxes, laneStart } = trackLayout(level, pts);
    expect(boxes).toHaveLength(level.segs + 2 + (level.laneEdge === 'gutter' ? 4 : 0));   // gutter lanes add a floor and an outer wall per side
    expect(boxes[0].kind).toBe('start');
    expect(boxes.at(-1).kind).toBe('lane');
    expect(laneStart.z).toBe(pts.at(-1).z);
  });
});

describe('track navigation', () => {
  const pts = generateTrackPoints(LEVELS[1]);

  it('nearestIndex finds the closest point near the current one', () => {
    expect(nearestIndex(pts, 10, pts[12])).toBe(12);
    expect(nearestIndex(pts, 0, { x: 0, z: 0.5 })).toBe(0);
  });

  it('trackDir is always a unit vector pointing forward', () => {
    for (let i = 0; i < pts.length; i += 5) {
      const d = trackDir(pts, i);
      expect(d.length()).toBeCloseTo(1, 5);
      expect(d.z).toBeLessThan(0);
    }
  });
});
