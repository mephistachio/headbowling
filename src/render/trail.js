import * as THREE from 'three';
import { TUNING } from '../config/constants.js';

/**
 * Ribbon trail behind the head on the bowling lane, so the curve of a hook is visible from behind.
 * Display only: it reads the head position, never touches physics. A cream core with a red edge (readable on the
 * brass lane); across its width the colour runs from red at the outer edge to cream at the core, alpha fades along the tail.
 * Points live in a fixed buffer; the oldest are dropped after TUNING.trailSeconds.
 */
export function createTrail(scene, T = TUNING) {
  const N = T.trailMaxPoints;
  const px = new Float32Array(N), pz = new Float32Array(N), py = new Float32Array(N), age = new Float32Array(N);
  let n = 0;

  // four vertices per point, across the ribbon: outer left (red), inner left (cream), inner right (cream), outer right (red)
  const V = 4;
  const hwEdge = T.trailEdgeWidth / 2, hwCore = Math.min(T.trailWidth, T.trailEdgeWidth) / 2;
  const offsets = [-hwEdge, -hwCore, hwCore, hwEdge];
  const edgeC = new THREE.Color(T.trailEdgeColor), coreC = new THREE.Color(T.trailCoreColor);
  const colours = [edgeC, coreC, coreC, edgeC];
  const pos = new Float32Array(N * V * 3);
  const col = new Float32Array(N * V * 4);
  const index = new Uint16Array((N - 1) * 18);
  for (let i = 0; i < N - 1; i++) {
    const a = i * V, b = (i + 1) * V, tri = [];
    for (let k = 0; k < V - 1; k++) tri.push(a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k);
    index.set(tri, i * 18);
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < V; k++) col.set([colours[k].r, colours[k].g, colours[k].b, 0], (i * V + k) * 4);   // alpha written per frame

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.setDrawRange(0, 0);

  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 2;
  scene.add(mesh);

  const alphaOf = i => (n < 2 ? 0 : (i / (n - 1)) * Math.max(0, 1 - age[i] / T.trailSeconds) * T.trailOpacity);

  function dropOld() {
    let k = 0;
    while (k < n && age[k] >= T.trailSeconds) k++;
    if (k === 0) return;
    for (const a of [px, py, pz, age]) a.copyWithin(0, k, n);
    n -= k;
  }

  function rebuild() {
    for (let i = 0; i < n; i++) {
      // sideways direction from the local path direction, in the XZ plane
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      let dx = px[b] - px[a], dz = pz[b] - pz[a];
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      const al = alphaOf(i);
      for (let k = 0; k < V; k++) {
        const o = (i * V + k) * 3;
        pos[o] = px[i] - dz * offsets[k]; pos[o + 1] = py[i]; pos[o + 2] = pz[i] + dx * offsets[k];
        col[(i * V + k) * 4 + 3] = al;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.setDrawRange(0, n >= 2 ? (n - 1) * 18 : 0);
    mesh.visible = n >= 2;
  }

  /** p: head position {x, z}; y: height of the ribbon above the lane surface. Call every frame of the bowl phase. */
  function update(dt, p, y) {
    for (let i = 0; i < n; i++) age[i] += dt;
    dropOld();
    const last = n - 1;
    const far = n === 0 || Math.hypot(p.x - px[last], p.z - pz[last]) >= T.trailMinStep;
    if (far && n < N) {
      n++;
      age[n - 1] = 0;
    } else if (far) {                       // buffer full: shift one out
      for (const a of [px, py, pz, age]) a.copyWithin(0, 1, n);
      age[n - 1] = 0;
    }
    px[n - 1] = p.x; pz[n - 1] = p.z; py[n - 1] = y;      // the newest point always follows the head
    rebuild();
  }

  function reset() { n = 0; geo.setDrawRange(0, 0); mesh.visible = false; }

  function dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); }

  return {
    mesh, update, reset, dispose,
    get count() { return n; },
    alphaAt: alphaOf,
    /** Cross-section i: the four vertices across the ribbon, each { x, z, r, g, b, a }, from the outer left edge to the outer right. */
    sectionAt: i => offsets.map((_, k) => {
      const v = i * V + k;
      return { x: pos[v * 3], z: pos[v * 3 + 2], r: col[v * 4], g: col[v * 4 + 1], b: col[v * 4 + 2], a: col[v * 4 + 3] };
    }),
    pointAt: i => ({ x: px[i], y: py[i], z: pz[i] })
  };
}

/** Height of the ribbon: just above the lane surface so it never z-fights with the floor. */
export const TRAIL_LIFT = 0.04;
