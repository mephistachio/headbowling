import * as THREE from 'three';

export const M = {
  stoneA: new THREE.MeshStandardMaterial({ color: 0x8c7f86, roughness: 0.95 }),
  stoneB: new THREE.MeshStandardMaterial({ color: 0x7a6d78, roughness: 0.95 }),
  lane:   new THREE.MeshStandardMaterial({ color: 0xc9955a, roughness: 0.55 }),
  wood:   new THREE.MeshStandardMaterial({ color: 0x8a5530, roughness: 0.85 }),
  dark:   new THREE.MeshStandardMaterial({ color: 0x4f2e1b, roughness: 0.9 }),
  metal:  new THREE.MeshStandardMaterial({ color: 0xd3dbe0, metalness: 0.35, roughness: 0.35 }),
  silver: new THREE.MeshStandardMaterial({ color: 0xe8eef2, metalness: 0.6, roughness: 0.2, emissive: 0x222a30 }),
  rope:   new THREE.MeshStandardMaterial({ color: 0xcdb07a, roughness: 1 }),
  lamp:   new THREE.MeshBasicMaterial({ color: 0xffc86b }),
  pin:    new THREE.MeshStandardMaterial({ color: 0xf7f1e6, roughness: 0.35 }),
  stripe: new THREE.MeshStandardMaterial({ color: 0xc0342b, roughness: 0.4 }),
  curtain: new THREE.MeshStandardMaterial({ color: 0x6d1f22, roughness: 1 })
};

/** Disposes a group's geometries except shared ones (userData.shared). */
export function disposeGroup(group) {
  group.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
}
