import * as THREE from 'three';
import { TUNING } from '../config/constants.js';

/**
 * Ribbon trail behind the head on the bowling lane, so the curve of a hook is visible from behind.
 * Display only: it reads the head position, never touches physics. Flat brass colour, alpha fades along the tail.
 * Points live in a fixed buffer; the oldest are dropped after TUNING.trailSeconds.
 */
export function createTrail(scene, T = TUNING) {
  const N = T.trailMaxPoints;
  const px = new Float32Array(N), pz = new Float32Array(N), py = new Float32Array(N), age = new Float32Array(N);
  let n = 0;

  const pos = new Float32Array(N * 2 * 3);
  const col = new Float32Array(N * 2 * 4);
  const index = new Uint16Array((N - 1) * 6);
  for (let i = 0; i < N - 1; i++) index.set([2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2], i * 6);
  for (let i = 0; i < N * 2; i++) col.set([0.878, 0.663, 0.227, 0], i * 4);   // brass #e0a93a, alpha written per frame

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
      const hw = T.trailWidth / 2;
      const o = i * 6;
      pos[o] = px[i] - dz * hw; pos[o + 1] = py[i]; pos[o + 2] = pz[i] + dx * hw;
      pos[o + 3] = px[i] + dz * hw; pos[o + 4] = py[i]; pos[o + 5] = pz[i] - dx * hw;
      const al = alphaOf(i);
      col[i * 8 + 3] = al; col[i * 8 + 7] = al;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.setDrawRange(0, n >= 2 ? (n - 1) * 6 : 0);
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
    pointAt: i => ({ x: px[i], y: py[i], z: pz[i] })
  };
}

/** Height of the ribbon: just above the lane surface so it never z-fights with the floor. */
export const TRAIL_LIFT = 0.04;
