// Short-lived magic effects: a see-through ball that grows and fades (ice burst, healing glow).
import * as THREE from 'three';

const fx = [];

// A ball of light at `pos` that grows to radius `r` and fades out over `secs` seconds.
export function flashSphere(scene, pos, r, color, secs = 0.6) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat);
  mesh.position.copy(pos);
  scene.add(mesh);
  fx.push({ mesh, mat, r, t: 0, secs });
}

export function updateFx(scene, dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    f.t += dt;
    const k = Math.min(1, f.t / f.secs);
    f.mesh.scale.setScalar(Math.max(0.01, f.r * (0.3 + 0.7 * k)));
    f.mat.opacity = 0.45 * (1 - k);
    if (k >= 1) { scene.remove(f.mesh); f.mesh.geometry.dispose(); f.mat.dispose(); fx.splice(i, 1); }
  }
}
