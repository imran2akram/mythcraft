import * as THREE from 'three';

// A small pool of little coloured specks: petals, lava sparks. One draw call, never more than MAX of them,
// so it costs very little even when a volcano erupts.
const MAX = 400;
let points = null;
let pos, col, vel, life, grav;
let next = 0;                  // the slot the next speck uses (the oldest gets reused)

export function initFx(scene) {
  pos = new Float32Array(MAX * 3).fill(-1000);
  col = new Float32Array(MAX * 3);
  vel = new Float32Array(MAX * 3);
  life = new Float32Array(MAX);
  grav = new Float32Array(MAX);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true }));
  points.frustumCulled = false;
  scene.add(points);
}

// One speck at x, y, z moving at (vx, vy, vz), of this colour, gone after `seconds`. `gravity` pulls it down.
export function fxSpawn(x, y, z, vx, vy, vz, color, seconds, gravity = 8) {
  if (!points) return;
  const i = next;
  next = (next + 1) % MAX;
  pos.set([x, y, z], i * 3);
  vel.set([vx, vy, vz], i * 3);
  col.set([((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255], i * 3);
  life[i] = seconds;
  grav[i] = gravity;
}

// A puff of `n` specks flying out from a point.
export function fxBurst(x, y, z, n, color, speed = 4, seconds = 1) {
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, up = Math.random() * 0.8 + 0.2;
    fxSpawn(x, y, z, Math.cos(a) * speed * Math.random(), up * speed, Math.sin(a) * speed * Math.random(), color, seconds * (0.5 + Math.random() * 0.5));
  }
}

export function fxUpdate(dt) {
  if (!points) return;
  for (let i = 0; i < MAX; i++) {
    if (life[i] <= 0) continue;
    life[i] -= dt;
    if (life[i] <= 0) { pos[i * 3 + 1] = -1000; continue; }
    vel[i * 3 + 1] -= grav[i] * dt;
    pos[i * 3] += vel[i * 3] * dt;
    pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
    pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
  }
  points.geometry.attributes.position.needsUpdate = true;
  points.geometry.attributes.color.needsUpdate = true;
}

export function fxClear() {
  if (!points) return;
  life.fill(0);
  pos.fill(-1000);
  points.geometry.attributes.position.needsUpdate = true;
}
