import * as THREE from 'three';
import { trackDir } from '../physics/track.js';
import { TUNING } from '../config/constants.js';

export const AIM_POS = new THREE.Vector3(3.9, 2.9, 5.4);
export const AIM_LOOK = new THREE.Vector3(0, 2.2, 0.6);

/**
 * Camera: guillotine view, then chase cam. fwd is also used for steering.
 * update({ focus }): once the head is lost (fell off the lane, dropped into a gutter) the camera stops following it
 * and frames the pins instead; focus is the middle of the pin triangle.
 */
export function createCameraRig(camera, rng = Math.random) {
  const look = AIM_LOOK.clone();
  const fwd = new THREE.Vector3(0, 0, -1);
  let shake = 0;

  camera.position.copy(AIM_POS);
  camera.lookAt(look);

  function reset() {
    camera.position.copy(AIM_POS);
    look.copy(AIM_LOOK);
    fwd.set(0, 0, -1);
  }

  function update(dt, { headBody, phase, pts, idx, t, focus = null }) {
    let pos, target;
    if (focus) {
      fwd.lerp(new THREE.Vector3(0, 0, -1), 1 - Math.pow(0.03, dt)).normalize();
      pos = new THREE.Vector3(focus.x, focus.y + TUNING.pinCamUp, focus.z + TUNING.pinCamBack);
      target = new THREE.Vector3(focus.x, focus.y, focus.z);
    } else if (!headBody) {
      pos = AIM_POS.clone();
      if (phase === 'menu') pos.x += Math.sin(t * 0.3) * 0.6;
      target = AIM_LOOK.clone();
    } else {
      const p = headBody.position;
      const tf = phase === 'bowl' || phase === 'result' ? new THREE.Vector3(0, 0, -1) : trackDir(pts, idx);
      fwd.lerp(tf, 1 - Math.pow(0.03, dt)).normalize();
      const floorY = pts[idx] ? pts[idx].y : p.y;
      pos = new THREE.Vector3(p.x, Math.max(p.y, floorY) + 3.3, p.z).addScaledVector(fwd, -6.5);
      target = new THREE.Vector3(p.x, p.y + 0.3, p.z).addScaledVector(fwd, 4);
    }
    camera.position.lerp(pos, 1 - Math.pow(0.004, dt));
    look.lerp(target, 1 - Math.pow(0.0008, dt));
    camera.lookAt(look.x + (rng() - 0.5) * shake, look.y + (rng() - 0.5) * shake, look.z);
    shake = Math.max(0, shake - dt * 1.2);
  }

  return { fwd, reset, update, setShake: v => { shake = v; } };
}
