// Cartoon effects for Real Sword Fighting (realsword.js): a lost limb "poofs" off as a plain blocky cube that fades after a
// few seconds, and Wounded shows little red hearts (never gore). Three.js side only; the rules are in realsword.js.
import * as THREE from 'three';
import { fxBurst } from './fx.js';

const LIMB_SECS = 4;
const cubes = [], hearts = [];
let heartTex = null;

function heartTexture() {
  if (heartTex) return heartTex;
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  g.font = '28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ff4466'; g.fillText('♥', 16, 18);
  heartTex = new THREE.CanvasTexture(c);
  return heartTex;
}

// A limb came off at (x, y, z): a grey and white poof, and a cube of `color` that drops and fades.
export function popLimb(scene, x, y, z, color = 0xd9a477, size = 0.25, floor = y - 1) {
  fxBurst(x, y, z, 14, 0xdddddd, 3, 0.8);
  fxBurst(x, y, z, 10, 0x9a9a9a, 2.2, 0.8);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size * 1.5, size), new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 1 }));
  mesh.position.set(x, y, z);
  scene.add(mesh);
  cubes.push({ mesh, vx: (Math.random() - 0.5) * 3, vy: 3, vz: (Math.random() - 0.5) * 3, t: LIMB_SECS, floor });
}

// Wounded: one small red heart floats up from a point.
export function woundHeart(scene, x, y, z) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTexture(), transparent: true, depthTest: false }));
  sp.scale.set(0.22, 0.22, 1);
  sp.position.set(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4);
  scene.add(sp);
  hearts.push({ sp, t: 1 });
}

export function updateLimbFx(scene, dt) {
  for (let i = cubes.length - 1; i >= 0; i--) {
    const c = cubes[i];
    c.t -= dt;
    c.vy -= 14 * dt;
    c.mesh.position.x += c.vx * dt; c.mesh.position.y += c.vy * dt; c.mesh.position.z += c.vz * dt;
    if (c.mesh.position.y < c.floor + 0.15 && c.vy < 0) { c.vy = 0; c.vx *= 0.6; c.vz *= 0.6; c.mesh.position.y = c.floor + 0.15; }      // lands on the floor the caller gave
    c.mesh.rotation.x += dt * 4; c.mesh.rotation.z += dt * 3;
    c.mesh.material.opacity = Math.max(0, Math.min(1, c.t));
    if (c.t <= 0) { scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh.material.dispose(); cubes.splice(i, 1); }
  }
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i];
    h.t -= dt;
    h.sp.position.y += dt * 0.8;
    h.sp.material.opacity = Math.max(0, h.t);
    if (h.t <= 0) { scene.remove(h.sp); h.sp.material.dispose(); hearts.splice(i, 1); }
  }
}
export function clearLimbFx(scene) {
  for (const c of cubes) { scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh.material.dispose(); }
  for (const h of hearts) { scene.remove(h.sp); h.sp.material.dispose(); }
  cubes.length = 0; hearts.length = 0;
}
export const limbFxCount = () => cubes.length + hearts.length;
