import * as THREE from 'three';
import './style.css';
import { createGame } from './game/game.js';
import { createGyro } from './input/gyro.js';
import { attachPointer } from './input/pointer.js';
import { attachKeyboard } from './input/keyboard.js';

const stageEl = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stageEl.appendChild(renderer.domElement);

let storage = null;
try { storage = window.localStorage; } catch (_) { /* the browser may block storage */ }

const game = createGame({
  doc: document,
  isTouch: matchMedia('(pointer: coarse)').matches,
  storage,
  gyro: createGyro(window)
});

function fit() {
  renderer.setSize(innerWidth, innerHeight);
  game.fit(innerWidth / innerHeight);
}
fit();
addEventListener('resize', fit);

attachPointer(stageEl, game);
attachKeyboard(window, game);
game.init();

let last = performance.now();
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  game.tick(dt);
  renderer.render(game.scene, game.camera);
}
requestAnimationFrame(loop);
