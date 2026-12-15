import * as THREE from 'three';
import { M } from './materials.js';
import { TUNING } from '../config/constants.js';

function boxMesh(box, mat) {
  const [w, h, d] = box.size;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.copy(box.pos);
  if (box.quat) m.quaternion.copy(box.quat);
  m.receiveShadow = true;
  return m;
}

/** Level visuals built from the same layout as the physics. */
export function buildLevelMeshes(group, { boxes, level, laneStart }) {
  for (const box of boxes) {
    const mat = box.kind === 'lane' ? M.lane : box.kind === 'gutter' || box.kind === 'gutterWall' ? M.dark : box.kind === 'segment' && box.index % 2 ? M.stoneA : M.stoneB;
    group.add(boxMesh(box, mat));

    // lamps on both sides of the track
    if (box.kind === 'segment' && box.index % 9 === 4) {
      [-1, 1].forEach(sgn => {
        const p = box.from.clone().addScaledVector(box.side, sgn * (level.width / 2 + 0.45));
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8), M.dark);
        pole.position.set(p.x, p.y + 1.1, p.z); pole.castShadow = true; group.add(pole);
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), M.lamp);
        glow.position.set(p.x, p.y + 2.3, p.z); group.add(glow);
      });
    }
  }

  // the gutters are real blocks in the layout; an open lane has no rails. The curtain hangs behind the pins.
  const laneWidth = level.laneEdge === 'gutter'
    ? TUNING.laneWidthGutter + 2 * (TUNING.gutterWidth + TUNING.gutterWallThick)
    : TUNING.laneWidthOpen;
  const curtain = new THREE.Mesh(new THREE.BoxGeometry(laneWidth + 1.2, 4, 0.3), M.curtain);
  curtain.position.set(laneStart.x, laneStart.y + 1.4, laneStart.z - TUNING.laneLength - 1);
  group.add(curtain);
}
