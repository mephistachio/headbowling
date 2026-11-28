import * as THREE from 'three';

/** Scene, camera, lights and sky. No WebGL, so it also runs in tests. */
export function createStage(rng = Math.random) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a1e3b);
  scene.fog = new THREE.Fog(0x2a1e3b, 24, 75);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 250);

  scene.add(new THREE.HemisphereLight(0xffe7c8, 0x3a2850, 0.9));
  const sun = new THREE.DirectionalLight(0xffd6a0, 0.85);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 });
  scene.add(sun, sun.target);

  const n = 400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = rng() * Math.PI * 2, ph = rng() * Math.PI * 0.45, r = 110;
    pos[i * 3] = Math.cos(th) * Math.sin(ph) * r;
    pos[i * 3 + 1] = Math.cos(ph) * r * 0.8 + 10;
    pos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff4dd, size: 0.6, fog: false }));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf6e7c1, fog: false }));
  scene.add(stars, moon);

  function fit(aspect) {
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 72 : 56;
    camera.updateProjectionMatrix();
  }

  /** Light follows the head, sky follows the camera. */
  function follow(center) {
    sun.position.set(center.x + 6, center.y + 14, center.z + 7);
    sun.target.position.set(center.x, center.y, center.z);
    stars.position.set(camera.position.x, 0, camera.position.z);
    moon.position.set(camera.position.x - 40, 45, camera.position.z - 90);
  }

  fit(1);
  return { scene, camera, fit, follow };
}
