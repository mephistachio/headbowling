import * as THREE from 'three';
import { HEAD_R } from '../config/constants.js';
import { M } from './materials.js';

/** Cartoon head. Returns the animated parts (pupils, brows, mouth, prosthetic). */
export function makeHeadMesh(H) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: H.skin, roughness: 0.7 });
  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
  };

  add(new THREE.SphereGeometry(HEAD_R, 32, 24), skin, 0, 0, 0);
  const hairMat = new THREE.MeshStandardMaterial({ color: H.hair, roughness: 0.95 });
  const hair = add(new THREE.SphereGeometry(HEAD_R * 1.04, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.4), hairMat, 0, 0, 0);
  hair.rotation.x = 0.45;

  if (H.wig) {
    const w = add(new THREE.SphereGeometry(0.42, 24, 18), hairMat, 0, 0.52, 0.12);
    w.scale.set(1, 1.35, 1);
    [-1, 1].forEach(sg => {
      add(new THREE.SphereGeometry(0.16, 12, 10), hairMat, sg * 0.47, 0.18, 0.12);
      add(new THREE.SphereGeometry(0.13, 12, 10), hairMat, sg * 0.44, -0.06, 0.16);
    });
    add(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5a8fd0, roughness: 0.5 }), 0.2, 0.95, -0.12);
  }
  if (H.nose) add(new THREE.SphereGeometry(0.13, 16, 12), skin, 0, -0.03, -0.5);
  if (H.noseHole) {
    const hole = add(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: 0x5a2a2a, roughness: 1 }), 0, -0.03, -0.475);
    hole.scale.set(1.2, 0.8, 0.4);
    add(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshStandardMaterial({ color: 0x2a1a14 }), 0.2, -0.12, -0.45); // beauty mark
  }

  let protoNose = null, band = null;
  if (H.prosthetic) {
    protoNose = add(new THREE.SphereGeometry(0.13, 16, 12), M.silver, 0, -0.03, -0.5);
    protoNose.scale.set(0.85, 0.9, 1.25);
    band = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.018, 8, 40), new THREE.MeshStandardMaterial({ color: 0x2a1a2e, roughness: 0.8 }));
    band.rotation.x = Math.PI / 2; band.position.y = -0.03; g.add(band);
  }

  add(new THREE.SphereGeometry(0.11, 12, 10), skin, -0.48, 0, 0.02).scale.set(0.6, 1, 1);
  add(new THREE.SphereGeometry(0.11, 12, 10), skin, 0.48, 0, 0.02).scale.set(0.6, 1, 1);

  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const black = new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.3 });
  add(new THREE.SphereGeometry(0.09, 14, 10), white, -0.17, 0.1, -0.43);
  add(new THREE.SphereGeometry(0.09, 14, 10), white, 0.17, 0.1, -0.43);
  const pupils = [
    add(new THREE.SphereGeometry(0.045, 10, 8), black, -0.17, 0.1, -0.51),
    add(new THREE.SphereGeometry(0.045, 10, 8), black, 0.17, 0.1, -0.51)
  ];
  const mouth = add(new THREE.SphereGeometry(0.07, 12, 10), black, 0, -0.22, -0.44);
  mouth.scale.set(1.3, 0.8, 0.5);
  const brows = [
    add(new THREE.BoxGeometry(0.16, 0.035, 0.04), black, -0.17, 0.24, -0.45),
    add(new THREE.BoxGeometry(0.16, 0.035, 0.04), black, 0.17, 0.24, -0.45)
  ];

  return { group: g, pupils, brows, mouth, protoNose, band };
}

/** Pre-execution nerves: the higher the blade, the more nervous. */
export function animateNervous(vis, lift, t) {
  vis.group.rotation.set(-0.15 * lift, Math.sin(t * 9) * 0.06 * lift, Math.sin(t * 13) * 0.05 * lift);
  vis.pupils.forEach(p => { p.position.y = 0.1 + 0.035 * lift; });
  vis.brows.forEach((b, i) => { b.position.y = 0.24 + 0.04 * lift; b.rotation.z = (i ? -1 : 1) * 0.25 * lift; });
  vis.mouth.scale.set(1.3 - 0.4 * lift, 0.8 + 0.9 * lift, 0.5);
}

export function makeLooseNoseMesh() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), M.silver);
  m.scale.set(0.85, 0.9, 1.25);
  m.castShadow = true;
  return m;
}
