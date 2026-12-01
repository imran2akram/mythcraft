// The outline on the block you are aiming at: a dark frame plus a faint glow so a small player can see it.
import * as THREE from 'three';

export function createAimBox(scene) {
  const group = new THREE.Group();
  const geo = new THREE.BoxGeometry(1.01, 1.01, 1.01);
  const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x000000, depthTest: false, transparent: true }));
  const glow = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.22, depthWrite: false }));
  lines.renderOrder = 10;
  group.add(glow, lines);
  group.visible = false;
  scene.add(group);
  return {
    // hit is { x, y, z } of the block, or null to hide
    show(hit) {
      group.visible = !!hit;
      if (hit) group.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
    },
  };
}
