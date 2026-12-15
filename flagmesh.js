// Capture the Flag: the flag model (a pole and a banner in a team colour), used for the flags standing in the world
// (modes.js) and for the flag on a carrier's back (mp.js).
import * as THREE from 'three';

export const FLAG_COLORS = { r: 0xe03a3a, b: 0x3a6ae0 };

// A flag standing on its base point (the group's origin is the foot of the pole). `scale` shrinks it for a carrier's back.
export function makeFlag(team, scale = 1) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 0.12), new THREE.MeshBasicMaterial({ color: 0xe8e0c8 }));
  pole.position.y = 1.8;
  const banner = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.06), new THREE.MeshBasicMaterial({ color: FLAG_COLORS[team] || 0xffffff }));
  banner.position.set(0.7, 3.05, 0);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: 0xffd24a }));
  tip.position.y = 3.65;
  g.add(pole, banner, tip);
  g.scale.setScalar(scale);
  return g;
}
