// Shulkers: purple boxes that sit in the walls of End Cities. A closed Shulker is tough; it opens now and then and
// shoots a slow bullet that follows you. A bullet that hits makes you float up for 3 seconds (Levitation).
import * as THREE from 'three';
import { isSolid } from './world.js';

export const LEVITATE_SECONDS = 3;
export const SHULKER_RANGE = 20;           // it only opens when you are this close
const BULLET_SPEED = 5, BULLET_TURN = 2.5, BULLET_LIFE = 8, SHOT_EVERY = 1.4, CYCLE = 5;
const bullets = [];

export function clearShulkerBullets(scene) {
  for (const b of bullets) scene.remove(b.mesh);
  bullets.length = 0;
}

// The model's parts are [base, lid, eye]: raise the lid and eye as the shell opens (0 closed, 1 open).
function pose(m) {
  const kids = m.group.children, open = m.sh.open;
  if (kids[1]) kids[1].position.y = 0.75 + open * 0.5;
  if (kids[2]) kids[2].position.y = 0.45 + open * 0.2;
}

function shoot(scene, m, player) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0xf0e0ff }));
  const pos = new THREE.Vector3(m.pos.x, m.pos.y + 0.9, m.pos.z);
  mesh.position.copy(pos);
  scene.add(mesh);
  const to = new THREE.Vector3(player.pos.x - pos.x, player.pos.y + 0.9 - pos.y, player.pos.z - pos.z).normalize();
  bullets.push({ mesh, pos, vel: to.multiplyScalar(BULLET_SPEED), life: BULLET_LIFE });
}

// One Shulker for one frame: face the player, open and close on a 5 second beat, and shoot when wide open.
export function shulkerStep(scene, m, dt, player, opts = {}) {
  const a = m.sh || (m.sh = { cyc: (m.pos.x * 7 + m.pos.z * 3) % CYCLE, open: 0, shot: 0 });
  const dx = player.pos.x - m.pos.x, dz = player.pos.z - m.pos.z, dy = player.pos.y - m.pos.y;
  const near = !opts.peaceful && Math.hypot(dx, dy, dz) < SHULKER_RANGE;
  a.cyc = (a.cyc + dt) % CYCLE;
  const want = near && a.cyc > 2 && a.cyc < 4.6 ? 1 : 0;
  a.open += Math.max(-dt * 2, Math.min(dt * 2, want - a.open));
  a.shot -= dt;
  if (a.open > 0.9 && a.shot <= 0) { a.shot = SHOT_EVERY; shoot(scene, m, player); }
  if (Math.hypot(dx, dz) > 0.01) m.group.rotation.y = Math.atan2(dx, dz);
  m.group.position.copy(m.pos);
  pose(m);
  const flash = m.hurt > 0 ? 0xff3333 : 0x000000;
  for (const mat of m.group.userData.mats) mat.emissive.setHex(flash);
}

// Move the bullets: they bend towards the player, stop at walls and give Levitation on a hit.
// `onLevitate(seconds)` is called when one hits.
export function updateShulkerBullets(scene, dt, player, onLevitate) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    const to = new THREE.Vector3(player.pos.x - b.pos.x, player.pos.y + 0.9 - b.pos.y, player.pos.z - b.pos.z);
    const d = to.length();
    if (d > 0) b.vel.lerp(to.multiplyScalar(BULLET_SPEED / d), Math.min(1, BULLET_TURN * dt));
    b.pos.addScaledVector(b.vel, dt);
    b.mesh.position.copy(b.pos);
    b.mesh.rotation.y += dt * 5;
    b.life -= dt;
    const hit = d < 0.8;
    const wall = isSolid(Math.floor(b.pos.x), Math.floor(b.pos.y), Math.floor(b.pos.z));
    if (hit && onLevitate) onLevitate(LEVITATE_SECONDS);
    if (hit || wall || b.life <= 0) { scene.remove(b.mesh); bullets.splice(i, 1); }
  }
}
