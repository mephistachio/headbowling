import * as THREE from 'three';

const geo = new THREE.PlaneGeometry(0.12, 0.08);
const mats = [0xc0342b, 0xf3e9d6, 0x2e4a9b, 0xe0a93a].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));

export function createConfetti(scene, rng = Math.random) {
  const parts = [];

  function burst(p, n) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mats[i % mats.length]);
      m.position.set(p.x, p.y, p.z);
      m.userData = {
        v: new THREE.Vector3((rng() - 0.5) * 6, rng() * 5 + 2, (rng() - 0.5) * 6),
        r: new THREE.Vector3(rng() * 10, rng() * 10, rng() * 10),
        life: 1.6
      };
      scene.add(m);
      parts.push(m);
    }
  }

  function update(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const m = parts[i], u = m.userData;
      u.v.y -= 9 * dt; u.v.multiplyScalar(0.985);
      m.position.addScaledVector(u.v, dt);
      m.rotation.x += u.r.x * dt; m.rotation.y += u.r.y * dt; m.rotation.z += u.r.z * dt;
      u.life -= dt;
      if (u.life <= 0) { scene.remove(m); parts.splice(i, 1); }
    }
  }

  return { burst, update, get count() { return parts.length; } };
}
