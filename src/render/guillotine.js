import * as THREE from 'three';
import { Y0, BLADE_LOW, BLADE_HIGH, CROSS_BOTTOM } from '../config/constants.js';
import { clamp } from '../core/math.js';
import { M } from './materials.js';

export function buildGuillotine(parent) {
  const g = new THREE.Group();
  g.position.set(0, Y0, 0.9);
  const box = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  box(0.3, 5.4, 0.3, M.wood, -1.05, 2.7, 0);
  box(0.3, 5.4, 0.3, M.wood, 1.05, 2.7, 0);
  box(2.7, 0.35, 0.5, M.dark, 0, 5.4, 0);
  box(1.8, 0.3, 0.22, M.dark, 0, 0.15, 0.2);        // lower lunette board
  box(0.36, 0.75, 0.22, M.dark, -0.72, 0.52, 0.2);
  box(0.36, 0.75, 0.22, M.dark, 0.72, 0.52, 0.2);
  box(0.5, 0.25, 1.6, M.wood, -1.05, 0.12, 0.5);    // feet
  box(0.5, 0.25, 1.6, M.wood, 1.05, 0.12, 0.5);

  // angled blade with weight
  const blade = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-0.9, 0); shape.lineTo(0.9, 0.42); shape.lineTo(0.9, 1.0); shape.lineTo(-0.9, 1.0); shape.lineTo(-0.9, 0);
  const bg = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false });
  bg.translate(0, 0, -0.03);
  const bladeMat = M.metal.clone(); // own material so the golden-release glint does not leak elsewhere
  const bm = new THREE.Mesh(bg, bladeMat); bm.castShadow = true; blade.add(bm);
  const wt = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 0.2), M.dark);
  wt.position.y = 1.15; wt.castShadow = true; blade.add(wt);
  g.add(blade);

  // rope: up from the blade, over the beam to the pulley, down the post to the handle
  const rg = new THREE.CylinderGeometry(0.035, 0.035, 1, 8);
  rg.translate(0, 0.5, 0);
  const rope = new THREE.Mesh(rg, M.rope); g.add(rope);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 8), M.rope);
  top.rotation.z = Math.PI / 2; top.position.set(0.7, 5.62, 0); g.add(top);
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), M.dark);
  pulley.rotation.x = Math.PI / 2; pulley.position.set(1.42, 5.5, 0); pulley.castShadow = true; g.add(pulley);
  const rope2 = new THREE.Mesh(rg.clone(), M.rope); rope2.position.x = 1.56; g.add(rope2);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.45, 10), M.wood);
  handle.rotation.z = Math.PI / 2; handle.position.x = 1.56; handle.castShadow = true; g.add(handle);

  parent.add(g);
  return { group: g, blade, bladeMat, rope, rope2, handle, pulley };
}

/** Rope shake while it strains above the golden zone. amount 0..1, t: seconds. */
export function setRopeStrain(gil, amount, t) {
  const dx = amount > 0 ? Math.sin(t * 70) * 0.03 * amount : 0;
  gil.rope2.position.x = 1.56 + dx;
  gil.handle.position.x = 1.56 + dx;
  gil.rope.position.x = dx * 0.5;
}

/** A snapped rope: the piece holding the blade disappears until the next attempt. */
export function setRopeSnapped(gil, snapped) {
  gil.rope.visible = !snapped;
}

/** Golden-release glint on the blade. v 0..1, fades out from the game loop. */
export function setGlint(gil, v) {
  gil.bladeMat.emissive.setRGB(0.9 * v, 0.68 * v, 0.2 * v);
}

/** y: world height of the blade's lower edge. The handle goes down as the blade goes up. */
export function setBlade(gil, y) {
  gil.blade.position.y = y - Y0;
  const top = y + 1.3;
  gil.rope.position.y = top - Y0;
  gil.rope.scale.y = Math.max(0.02, CROSS_BOTTOM - top);
  const l = clamp((y - BLADE_LOW) / (BLADE_HIGH - BLADE_LOW), 0, 1);
  const hy = 3.6 - l * 2.9;
  gil.handle.position.y = hy;
  gil.rope2.position.y = hy;
  gil.rope2.scale.y = 5.5 - hy;
  gil.pulley.rotation.y = l * 12;
}
