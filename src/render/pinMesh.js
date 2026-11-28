import * as THREE from 'three';
import { M } from './materials.js';

const pinGeo = new THREE.LatheGeometry([
  [0, -0.45], [0.12, -0.45], [0.155, -0.32], [0.165, -0.16], [0.13, 0.03],
  [0.08, 0.16], [0.082, 0.27], [0.1, 0.35], [0.085, 0.42], [0, 0.45]
].map(p => new THREE.Vector2(p[0], p[1])), 20);
const stripeGeo = new THREE.CylinderGeometry(0.086, 0.086, 0.05, 20);
pinGeo.userData.shared = true;
stripeGeo.userData.shared = true;

export function makePinMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(pinGeo, M.pin);
  body.castShadow = true;
  g.add(body);
  [0.22, 0.3].forEach(y => { const s = new THREE.Mesh(stripeGeo, M.stripe); s.position.y = y; g.add(s); });
  return g;
}
