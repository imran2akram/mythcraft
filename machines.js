// Everything you can see, hear or bump into around the redstone machines: sounds, primed TNT, cannon shots,
// dropped items, minecarts, the jetpack, teleporter pads, facing markers and the password prompt.
// The rules (what powers what, what a piston pushes) live in redstone.js. main.js talks only to this file.
import * as THREE from 'three';
import { B, BLASTPROOF, blockColor, ITEM_BASE } from './blocks.js';
import { I } from './items.js';
import { getBlock, moveBody, dimension } from './world.js';
import { blastMobs } from './mobs.js';
import * as R from './redstone.js';
import * as R2 from './redstone2.js';
import { BLOCKS } from './blocks.js';
import { shootArrow } from './arrows.js';

export const HIDDEN_BLOCKS = R.HIDDEN_BLOCKS;
export const afterLoad = R.afterLoad;       // after world.js loads the saved block data (shared with decorations)

let ctx = null;                        // what main.js gives us (see init)
let clock = 0;                         // seconds since the world started
const GRAVITY = 28;
const TNT_FUSE = 4;
const BLAST_R = 3;                     // TNT blast radius in blocks
const PUSH_R = 3.5;                    // primed TNT this close to a blast gets thrown

// ---------- sound (one shared AudioContext, made on the first click or key press) ----------
let ac = null;
function audio() {
  if (ac) return ac;
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
  return ac;
}
function wakeAudio() {
  const a = audio();
  if (a && a.state === 'suspended') a.resume().catch(() => {});
}
if (typeof window !== 'undefined') {
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, wakeAudio, { capture: true, passive: true });
}

// A short tone: type, start and end frequency, length in seconds, loudness.
function tone(type, f0, f1, len, vol = 0.25, delay = 0) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + len);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + len);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + len + 0.05);
}
// A burst of noise (snare, explosions): `hp` is the high-pass cut-off, `lp` the low-pass cut-off.
function noise(len, vol, hp, lp) {
  const a = audio();
  if (!a) return;
  const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * len)), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(), g = a.createGain(), f1 = a.createBiquadFilter(), f2 = a.createBiquadFilter();
  src.buffer = buf;
  f1.type = 'highpass'; f1.frequency.value = hp;
  f2.type = 'lowpass'; f2.frequency.value = lp;
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + len);
  src.connect(f1); f1.connect(f2); f2.connect(g); g.connect(a.destination);
  src.start();
}
// Note blocks: 25 steps from F#3 (185 Hz) up two octaves. The block underneath picks the instrument.
export function playNote(n, inst) {
  const f = 185 * Math.pow(2, n / 12);
  if (inst === 'bass') { tone('triangle', f / 2, f / 2, 0.7, 0.4); tone('sine', f, f, 0.3, 0.12); }
  else if (inst === 'drum') tone('sine', 110 + n * 5, 40, 0.28, 0.5);
  else if (inst === 'snare') { noise(0.2, 0.3, 1500, 9000); tone('triangle', 200, 120, 0.1, 0.15); }
  else if (inst === 'flute') { tone('sine', f * 2, f * 2, 0.55, 0.22); tone('sine', f * 4, f * 4, 0.4, 0.05); }
  else { tone('sine', f * 2, f * 2, 1.1, 0.25); tone('sine', f * 6, f * 6, 0.5, 0.07); }       // bell
}
const boomSound = () => { noise(0.7, 0.6, 20, 700); tone('sine', 90, 30, 0.5, 0.5); };
const thump = () => tone('square', 140, 60, 0.12, 0.12);

// ---------- small shared bits ----------
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const basic = color => new THREE.MeshBasicMaterial({ color });
const feet = () => ctx.player.body.pos;
const center = e => ({ x: e.body.pos.x, y: e.body.pos.y + 0.45, z: e.body.pos.z });
const hasItem = id => ctx.inv.some(s => s && s.id === id);
function takeFromInv(id) {
  const i = ctx.inv.findIndex(s => s && s.id === id);
  if (i < 0) return false;
  if (--ctx.inv[i].count <= 0) ctx.inv[i] = null;
  ctx.changed();
  return true;
}

// ---------- particles (flames, sparks) ----------
const particles = [];                  // { mesh, vel, life, max }
function spark(x, y, z, vx, vy, vz, color, life = 0.4, size = 0.14) {
  if (particles.length > 120) return;
  const m = new THREE.Mesh(boxGeo, basic(color));
  m.scale.setScalar(size);
  m.position.set(x, y, z);
  ctx.scene.add(m);
  particles.push({ mesh: m, vel: [vx, vy, vz], life, max: life, size });
}
// A puff of grey smoke (campfires).
export function smoke(x, y, z) { spark(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3, 0, 0.9, 0, 0x8a8a8a, 1.6, 0.18); }
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { ctx.scene.remove(p.mesh); p.mesh.material.dispose(); particles.splice(i, 1); continue; }
    p.mesh.position.x += p.vel[0] * dt; p.mesh.position.y += p.vel[1] * dt; p.mesh.position.z += p.vel[2] * dt;
    p.mesh.scale.setScalar(p.size * (p.life / p.max));
  }
}
const rnd = () => Math.random() - 0.5;

// ---------- facing markers: a little nozzle on the front of pistons, cannons, hoppers and droppers ----------
const markers = new Map();             // "x,y,z" -> mesh
let markerSeen = '';
export const MARKER_COLOR = { [B.PISTON]: 0xe8c070, [B.STICKY_PISTON]: 0x6fd24a, [B.CANNON]: 0xff5a40, [B.HOPPER]: 0xb0b0ba, [B.DROPPER]: 0xf0f0f0 };
function syncMarkers(force) {
  const sig = `${dimension()}:${R.dataVersion}`;
  if (!force && sig === markerSeen) return;
  markerSeen = sig;
  for (const m of markers.values()) { ctx.scene.remove(m); m.material.dispose(); }
  markers.clear();
  const p = feet();
  for (const [x, y, z, d] of R.dataEntries()) {
    if (d.f === undefined || d.ext) continue;
    const id = getBlock(x, y, z);
    if (!MARKER_COLOR[id] || Math.abs(x - p.x) > 70 || Math.abs(z - p.z) > 70) continue;
    const dir = R.DIRS[d.f];
    const m = new THREE.Mesh(boxGeo, basic(MARKER_COLOR[id]));
    m.scale.set(dir[0] ? 0.14 : 0.42, dir[1] ? 0.14 : 0.42, dir[2] ? 0.14 : 0.42);
    m.position.set(x + 0.5 + dir[0] * 0.55, y + 0.5 + dir[1] * 0.55, z + 0.5 + dir[2] * 0.55);
    ctx.scene.add(m);
    markers.set(`${x},${y},${z}`, m);
  }
}

// ---------- dropped items ----------
const items = [];                      // { id, count, body, mesh, age }
const MAX_ITEMS = 80;
function itemColor(id) {
  if (id < ITEM_BASE) { try { return blockColor(id); } catch (e) { return 0xcccccc; } }
  return id === I.REDSTONE ? 0xd0201f : id === I.COAL ? 0x222222 : id === I.IRON_INGOT ? 0xe0e0e0 : id === I.DIAMOND ? 0x5ee6e6 : 0xd8c070;
}
function makeBody(x, y, z, half, height) {
  return { pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), half, height, onGround: false, bumpX: false, bumpZ: false };
}
export function spawnItem(id, count, x, y, z, vx = 0, vy = 2, vz = 0, extra = null, keep = false) {      // extra: enchantments, wear, name; keep: a death drop lasts longer
  if (items.length >= MAX_ITEMS) removeItem(0);
  const body = makeBody(x, y - 0.15, z, 0.15, 0.3);
  body.vel.set(vx + rnd(), vy, vz + rnd());
  const mesh = new THREE.Mesh(boxGeo, basic(itemColor(id)));
  mesh.scale.setScalar(0.28);
  ctx.scene.add(mesh);
  items.push({ id, count, body, mesh, age: 0, extra, keep });
  return true;
}
// Other code (the allays) can listen for note blocks and look at the items lying around.
const noteListeners = [];
export const onNote = f => noteListeners.push(f);
export const droppedItems = () => items;
export function removeDropped(it) { const i = items.indexOf(it); if (i >= 0) removeItem(i); }
function removeItem(i) {
  ctx.scene.remove(items[i].mesh);
  items[i].mesh.material.dispose();
  items.splice(i, 1);
}
function updateItems(dt) {
  const p = feet();
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i], b = it.body;
    it.age += dt;
    b.vel.y -= GRAVITY * dt;
    moveBody(b, dt);
    if (b.onGround) { const k = Math.exp(-6 * dt); b.vel.x *= k; b.vel.z *= k; }
    it.mesh.position.set(b.pos.x, b.pos.y + 0.15 + (b.onGround ? Math.sin(it.age * 3) * 0.04 : 0), b.pos.z);
    it.mesh.rotation.y = it.age * 2;
    if (it.age > (it.keep ? 300 : 120)) { removeItem(i); continue; }
    if (it.age > 0.6 && Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < 1.1 && b.pos.y - p.y > -0.6 && b.pos.y - p.y < 2) {
      while (it.count > 0 && ctx.addItem(it.id, it.extra ? { ...it.extra } : undefined)) it.count--;
      if (it.count <= 0) removeItem(i);
    }
  }
}
// Hoppers pick up an item lying in this cell. Returns its id (and takes one), or 0.
function takeItemAt(x, y, z) {
  for (let i = 0; i < items.length; i++) {
    const b = items[i].body;
    if (Math.floor(b.pos.x) === x && Math.floor(b.pos.y + 0.15) === y && Math.floor(b.pos.z) === z) {
      const id = items[i].id;
      if (--items[i].count <= 0) removeItem(i);
      return id;
    }
  }
  return 0;
}

// ---------- primed TNT ----------
const primed = [];                     // { body, fuse, mesh, launched, flight }
let tntTex = null;
function tntMaterials() {
  if (tntTex) return tntTex;
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#c63a2d'; g.fillRect(0, 0, 32, 32);
  g.fillStyle = '#f0f0f0'; g.fillRect(0, 11, 32, 10);
  g.fillStyle = '#222'; g.font = 'bold 10px monospace'; g.textAlign = 'center'; g.fillText('TNT', 16, 20);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tntTex = { normal: new THREE.MeshBasicMaterial({ map: tex }), flash: new THREE.MeshBasicMaterial({ color: 0xffffff }) };
  return tntTex;
}

export function spawnPrimed(x, y, z, fuse = TNT_FUSE, vx = 0, vy = 0, vz = 0, launched = false) {
  const mats = tntMaterials();
  const e = { body: makeBody(x, y, z, 0.45, 0.9), fuse, mesh: new THREE.Mesh(boxGeo, mats.normal), launched, flight: 0, age: 0 };
  e.body.vel.set(vx, vy, vz);
  e.mesh.scale.setScalar(0.96);
  ctx.scene.add(e.mesh);
  primed.push(e);
  return e;
}

// Light the TNT block at (x, y, z).
function ignite(x, y, z, fuse = TNT_FUSE) {
  if (getBlock(x, y, z) !== B.TNT) return;
  ctx.set(x, y, z, 0);
  ctx.rebuild();
  spawnPrimed(x + 0.5, y, z + 0.5, fuse);
  tone('sawtooth', 600, 300, 0.25, 0.08);       // a short hiss
}

function updatePrimed(dt) {
  const mats = tntMaterials();
  for (let i = primed.length - 1; i >= 0; i--) {
    const e = primed[i], b = e.body;
    e.fuse -= dt; e.flight += dt; e.age += dt;
    const c = center(e);
    const inWater = getBlock(Math.floor(c.x), Math.floor(c.y), Math.floor(c.z)) === B.WATER;
    if (inWater) {
      b.vel.y = Math.max(b.vel.y - 8 * dt, -2.5);
      const k = Math.exp(-2.5 * dt); b.vel.x *= k; b.vel.z *= k;
    } else {
      b.vel.y -= GRAVITY * dt;
    }
    moveBody(b, dt);
    if (b.onGround) { const k = Math.exp(-9 * dt); b.vel.x *= k; b.vel.z *= k; }
    const nc = center(e);
    e.mesh.position.set(nc.x, nc.y, nc.z);
    const blink = e.fuse < 1 ? 0.12 : 0.25;
    e.mesh.material = Math.floor(e.age / blink) % 2 === 0 ? mats.normal : mats.flash;
    e.mesh.scale.setScalar(0.96 + (e.mesh.material === mats.flash ? 0.06 : 0));
    const hit = e.launched && e.flight > 0.3 && (b.onGround || b.bumpX || b.bumpZ);       // thrown TNT goes off when it lands
    if (e.fuse <= 0 || hit) { primed.splice(i, 1); ctx.scene.remove(e.mesh); boom(nc.x, nc.y, nc.z); }
  }
}

// A blast at (cx, cy, cz): throws nearby primed TNT, lights nearby TNT blocks, breaks blocks (not in water),
// hurts monsters and the player.
export function boom(cx, cy, cz) {
  const inWater = getBlock(Math.floor(cx), Math.floor(cy), Math.floor(cz)) === B.WATER;
  for (const o of primed) {                                    // the cannon trick: a blast throws primed TNT away
    const c = center(o);
    let dx = c.x - cx, dy = c.y - cy, dz = c.z - cz;
    const d = Math.hypot(dx, dy, dz);
    if (d >= PUSH_R) continue;
    if (d < 0.05) { dx = rnd(); dz = rnd(); dy = 0.5; } else { dx /= d; dy /= d; dz /= d; }
    const k = 30 * (1 - d / PUSH_R);
    o.body.vel.x += dx * k; o.body.vel.z += dz * k; o.body.vel.y += dy * k * 0.5 + k * 0.4;
    o.launched = true; o.flight = 0;
  }
  const lit = [];
  const R2 = BLAST_R * BLAST_R;
  for (let dy = -BLAST_R; dy <= BLAST_R; dy++) for (let dz = -BLAST_R; dz <= BLAST_R; dz++) for (let dx = -BLAST_R; dx <= BLAST_R; dx++) {
    if (dx * dx + dy * dy + dz * dz > R2) continue;
    const x = Math.floor(cx) + dx, y = Math.floor(cy) + dy, z = Math.floor(cz) + dz;
    if (y <= 0) continue;
    const id = getBlock(x, y, z);
    if (id === 0 || id === B.WATER || id === B.LAVA || BLASTPROOF.has(id) || (ctx.sturdy && ctx.sturdy(x, y, z))) continue;
    if (ctx.grief && !ctx.grief()) continue;                    // the Mob griefing game rule is off: the blast leaves blocks alone
    if (id === B.TNT) lit.push([x, y, z]);                     // TNT next to a blast is lit by it
    if (!inWater || id === B.TNT) ctx.set(x, y, z, 0);
  }
  for (const [x, y, z] of lit) spawnPrimed(x + 0.5, y, z + 0.5, 0.4 + Math.random() * 0.6, rnd() * 3, 3, rnd() * 3);
  blastMobs(cx, cy, cz, 6, 20);
  const p = feet();
  const d = Math.hypot(p.x - cx, p.y + 0.9 - cy, p.z - cz);
  if (d < 6) ctx.hurt(Math.round(14 * (1 - d / 6)), cx, cz);
  ctx.rebuild();
  boomSound();
  for (let i = 0; i < 18; i++) spark(cx, cy, cz, rnd() * 9, rnd() * 9 + 2, rnd() * 9, i % 2 ? 0xffa020 : 0x555555, 0.6, 0.3);
}

// The Cannon block, when powered, fires a primed TNT the way it faces.
function fireCannon(x, y, z, f) {
  if (!R.ready(`c${x},${y},${z}`, 1.5, clock)) return;
  const dir = R.DIRS[f];
  if (getBlock(x + dir[0], y + dir[1], z + dir[2]) !== 0 && getBlock(x + dir[0], y + dir[1], z + dir[2]) !== B.WATER) {
    ctx.toast('💥 Cannon blocked', 'Something is in front of the cannon.');
    return;
  }
  const up = dir[1] ? 0 : 11;
  spawnPrimed(x + 0.5 + dir[0] * 0.9, y + 0.05 + dir[1] * 0.9, z + 0.5 + dir[2] * 0.9, TNT_FUSE, dir[0] * 17, dir[1] * 22 + up, dir[2] * 17, true);
  noise(0.25, 0.4, 100, 1200);
  for (let i = 0; i < 6; i++) spark(x + 0.5 + dir[0], y + 0.5 + dir[1], z + 0.5 + dir[2], dir[0] * 4 + rnd() * 2, dir[1] * 4 + rnd() * 2, dir[2] * 4 + rnd() * 2, 0xffc040, 0.3);
}

// ---------- minecarts ----------
const carts = [];
let riding = null;
let cartBody = null;
function buildCartMesh(kind = '') {
  const g = new THREE.Group();
  const grey = new THREE.MeshLambertMaterial({ color: 0x8a8a94 }), dark = new THREE.MeshLambertMaterial({ color: 0x4a4a52 });
  const part = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(boxGeo, m); b.scale.set(w, h, d); b.position.set(x, y, z); g.add(b); };
  part(0.9, 0.08, 0.7, 0, 0.18, 0, dark);
  part(0.9, 0.35, 0.06, 0, 0.36, 0.32, grey); part(0.9, 0.35, 0.06, 0, 0.36, -0.32, grey);
  part(0.06, 0.35, 0.7, 0.42, 0.36, 0, grey); part(0.06, 0.35, 0.7, -0.42, 0.36, 0, grey);
  if (kind === 'tnt') part(0.7, 0.4, 0.5, 0, 0.4, 0, new THREE.MeshLambertMaterial({ color: 0xc0392b }));
  if (kind === 'hopper') part(0.7, 0.3, 0.5, 0, 0.38, 0, dark);
  return g;
}
export function spawnCart(cx, cy, cz, kind = '') {
  const cart = { cx, cy, cz, hd: 0, hasNext: false, t: 0, speed: 0, kind, peak: 0, slots: kind === 'hopper' ? new Array(5).fill(null) : null, hopT: 0, mesh: buildCartMesh(kind) };
  ctx.scene.add(cart.mesh);
  carts.push(cart);
  placeCartMesh(cart);
  return cart;
}
const cartX = c => c.cx + 0.5 + (c.hasNext ? R.RAIL_DIRS[c.hd][0] * c.t : 0);
const cartZ = c => c.cz + 0.5 + (c.hasNext ? R.RAIL_DIRS[c.hd][1] * c.t : 0);
function placeCartMesh(c) {
  c.mesh.position.set(cartX(c), c.cy + 0.1, cartZ(c));
  c.mesh.rotation.y = c.hd % 2 === 0 ? 0 : Math.PI / 2;
}
const railIn = (x, y, z) => R.isRail(getBlock(x, y, z));

// Roll off from this cell in direction `hd` if the rail connects that way and there is a rail ahead.
function startMove(c, hd) {
  const conns = R.railConnections(getBlock(c.cx, c.cy, c.cz));
  if (!conns || !conns.includes(hd)) return false;
  const [dx, dz] = R.RAIL_DIRS[hd];
  if (!railIn(c.cx + dx, c.cy, c.cz + dz)) return false;
  c.hd = hd; c.hasNext = true; c.t = 0;
  return true;
}
function stopCart(c) { c.speed = 0; c.hasNext = false; c.t = 0; }
function reverseCart(c) {
  if (!c.hasNext) return;
  const [dx, dz] = R.RAIL_DIRS[c.hd];
  c.cx += dx; c.cz += dz; c.t = 1 - c.t; c.hd = (c.hd + 2) % 4;
}

function moveCart(c, dist) {
  if (!c.hasNext) return;
  c.t += dist;
  while (c.t >= 1) {
    const [dx, dz] = R.RAIL_DIRS[c.hd];
    c.cx += dx; c.cz += dz; c.t -= 1;
    const conns = R.railConnections(getBlock(c.cx, c.cy, c.cz));
    const entry = (c.hd + 2) % 4;
    if (!conns || !conns.includes(entry)) { stopCart(c); return; }      // the rail does not join up: stop here
    c.hd = conns[0] === entry ? conns[1] : conns[0];
    const [nx, nz] = R.RAIL_DIRS[c.hd];
    if (!railIn(c.cx + nx, c.cy, c.cz + nz)) { stopCart(c); return; }   // end of the line
  }
}

function updateCart(c, dt) {
  const id = getBlock(c.cx, c.cy, c.cz);
  if (!R.isRail(id)) { stopCart(c); return; }
  const rider = riding === c;
  const p = feet();
  if (rider) {
    const k = ctx.keys;
    if ((k.KeyW || k.ArrowUp) && c.speed < 8) {
      if (!c.hasNext) {                                       // pick the way you are looking
        const yaw = ctx.player.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
        let best = -9, hd = null;
        for (const d of R.railConnections(id)) { const v = R.RAIL_DIRS[d][0] * fx + R.RAIL_DIRS[d][1] * fz; if (v > best) { best = v; hd = d; } }
        if (hd !== null && startMove(c, hd)) c.speed = 1.5;
      } else c.speed = Math.min(8, c.speed + 6 * dt);
    }
    if (k.KeyS || k.ArrowDown) c.speed = Math.max(0, c.speed - 12 * dt);
  } else if (ctx.player.body.vel.x || ctx.player.body.vel.z) {          // push it by walking into it
    const px = cartX(c) - p.x, pz = cartZ(c) - p.z;
    if (Math.hypot(px, pz) < 1.15 && Math.abs(p.y - c.cy) < 1.5) {
      const v = ctx.player.body.vel, sp = Math.hypot(v.x, v.z);
      if (sp > 1) {
        let best = 0.6, hd = null;
        for (const d of R.railConnections(id)) {
          const dx = R.RAIL_DIRS[d][0], dz = R.RAIL_DIRS[d][1];
          if ((v.x * dx + v.z * dz) / sp > best && px * dx + pz * dz > 0) { best = (v.x * dx + v.z * dz) / sp; hd = d; }
        }
        if (hd !== null) {
          if (!c.hasNext) startMove(c, hd);
          else if (hd === (c.hd + 2) % 4) reverseCart(c);
          if (c.hasNext && hd === c.hd) c.speed = Math.max(c.speed, 4);
        }
      }
    }
  }
  if (R.isPoweredRail(id)) {
    const on = id === B.POWERED_RAIL_NS_ON || id === B.POWERED_RAIL_EW_ON;
    c.speed = on ? Math.min(14, c.speed + 25 * dt) : Math.max(0, c.speed - 14 * dt);        // lit rails boost, dark ones brake
  } else {
    c.speed = Math.max(0, c.speed - 0.7 * dt);
  }
  if (c.speed > 0.05) moveCart(c, c.speed * dt); else if (c.speed <= 0.05) c.speed = 0;
  placeCartMesh(c);
  cartKinds(c, dt);
}

// Hopper minecarts pick up items and what is in a container above the rail; TNT minecarts blow up when they crash.
function cartKinds(c, dt) {
  c.peak = Math.max(c.peak, c.speed);
  if (c.kind === 'tnt' && c.speed === 0 && c.peak >= 5) { removeCart(c); boom(c.cx + 0.5, c.cy + 0.5, c.cz + 0.5); return; }
  if (c.kind !== 'hopper' || (c.hopT += dt) < 0.4) return;
  c.hopT = 0;
  const above = R.containerAt(c.cx, c.cy + 1, c.cz);
  const s = above && above.slots.find(Boolean);
  if (s && c.slots.some(o => !o || o.id === s.id && o.count < 64)) { R.insertItem(c.slots, R.takeItem(above.slots)); return; }
  const lying = takeItemAt(c.cx, c.cy, c.cz) || takeItemAt(c.cx, c.cy + 1, c.cz);
  if (lying && !R.insertItem(c.slots, lying)) spawnItem(lying, 1, c.cx + 0.5, c.cy + 1, c.cz + 0.5);
}
function removeCart(c) {
  if (riding === c) dismount();
  ctx.scene.remove(c.mesh);
  carts.splice(carts.indexOf(c), 1);
  if (c.slots) for (const s of c.slots) if (s) spawnItem(s.id, s.count, c.cx + 0.5, c.cy + 0.5, c.cz + 0.5);
}
const cartItem = c => (c.kind === 'tnt' ? I.TNT_MINECART : c.kind === 'hopper' ? I.HOPPER_MINECART : I.MINECART);

function updateCarts(dt) {
  for (const c of carts) updateCart(c, dt);
  if (riding) {
    const b = ctx.player.body;
    if (ctx.player.dead || ctx.keys.ShiftLeft || ctx.keys.ShiftRight) { dismount(); return; }
    b.pos.set(cartX(riding), riding.cy + 0.15, cartZ(riding));
    b.vel.set(0, 0, 0);
    ctx.player.fallPeak = b.pos.y;
  }
}
function dismount() {
  if (!riding) return;
  ctx.player.body.pos.set(cartX(riding), riding.cy + 0.6, cartZ(riding));
  riding = null;
}
// The cart the player is looking at, within reach.
function cartInSight() {
  const o = ctx.eye(), d = ctx.look();
  let best = null, bt = 4.5;
  for (const c of carts) {
    const px = cartX(c) - o.x, py = c.cy + 0.4 - o.y, pz = cartZ(c) - o.z;
    const t = px * d.x + py * d.y + pz * d.z;
    if (t < 0 || t > bt) continue;
    if (Math.hypot(px - d.x * t, py - d.y * t, pz - d.z * t) < 0.8) { best = c; bt = t; }
  }
  return best;
}

// ---------- jetpack ----------
let fuelT = 0, fuelWarned = false;
function jetpack(dt) {
  const p = ctx.player;
  if (!ctx.keys.Space || p.flying || p.dead || riding || !hasItem(I.JETPACK)) { fuelWarned = false; return; }
  if (fuelT <= 0) {
    if (ctx.gamemode() !== 'creative' && !takeFromInv(I.REDSTONE)) {
      if (!fuelWarned) { ctx.toast('🚀 Jetpack out of fuel', 'Keep Redstone Dust in your inventory. One dust lasts 10 seconds.'); fuelWarned = true; }
      return;
    }
    fuelT = 10;
  }
  fuelT -= dt;
  const b = p.body;
  b.vel.y = Math.min(b.vel.y + 70 * dt, 7.5);
  p.fallPeak = b.pos.y;
  for (let i = 0; i < 2; i++) {
    const a = Math.random() * Math.PI * 2;
    spark(b.pos.x + Math.cos(a) * 0.25, b.pos.y + 0.7, b.pos.z + Math.sin(a) * 0.25, rnd(), -3 - Math.random() * 2, rnd(), Math.random() < 0.5 ? 0xff8a1a : 0xffd24a, 0.35, 0.16);
  }
}

// ---------- teleporter pads ----------
let padCd = 0, padArmed = true;
function updatePads(dt) {
  padCd = Math.max(0, padCd - dt);
  const p = feet();
  const x = Math.floor(p.x), y = Math.floor(p.y + 0.05), z = Math.floor(p.z);
  if (getBlock(x, y, z) !== B.TELEPAD) { padArmed = true; return; }
  if (!padArmed || padCd > 0) return;
  const to = R.padTarget(x, y, z);
  if (!to) return;
  padCd = 3; padArmed = false;
  for (let i = 0; i < 14; i++) spark(p.x, p.y + 0.5, p.z, rnd() * 4, rnd() * 4 + 1, rnd() * 4, 0xb070ff, 0.6, 0.16);
  ctx.teleport(to[0] + 0.5, to[1] + 0.05, to[2] + 0.5);
  for (let i = 0; i < 14; i++) spark(to[0] + 0.5, to[1] + 0.5, to[2] + 0.5, rnd() * 4, rnd() * 4 + 1, rnd() * 4, 0xb070ff, 0.6, 0.16);
  tone('sine', 300, 900, 0.35, 0.2);
  const d = R.getData(x, y, z), d2 = R.getData(...to);
  ctx.toast('🌀 Zap!', `Pad ${d ? d.name : '?'} to pad ${d2 ? d2.name : '?'}`);
}

// ---------- the password keypad ----------
let modal = null;
function closeModal() {
  if (!modal) return;
  modal.remove();
  modal = null;
  ctx.pause(false);
}
// Ask for a line of text. `done(text)` gets it (or nothing happens on Cancel).
function promptBox(title, hint, initial, done, last) {
  closeModal();
  ctx.pause(true);
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:12px';
  const panel = document.createElement('div');
  panel.style.cssText = 'background:#c6c6c6;border:4px solid;border-color:#fff #555 #555 #fff;padding:14px;color:#404040;max-width:340px;width:100%';
  const h = document.createElement('div');
  h.textContent = title; h.style.cssText = 'font-size:11px;margin-bottom:8px';
  const p = document.createElement('div');
  p.textContent = hint; p.style.cssText = 'font-size:8px;line-height:1.5;margin-bottom:10px';
  const input = document.createElement('input');
  input.type = 'text'; input.maxLength = 24; input.value = initial || '';
  input.id = 'machinePrompt'; input.setAttribute('autocomplete', 'off');
  input.style.cssText = 'width:100%;box-sizing:border-box;margin-bottom:10px';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px';
  const ok = document.createElement('button'); ok.type = 'button'; ok.textContent = 'OK'; ok.id = 'machinePromptOk';
  const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = 'Cancel';
  row.append(ok, cancel);
  if (last) { const useLast = document.createElement('button'); useLast.type = 'button'; useLast.textContent = 'Use last'; useLast.id = 'machinePromptLast'; useLast.onclick = () => { input.value = last; finish(true); }; row.append(useLast); }     // fills in the last code and sends it
  panel.append(h, p, input, row);
  el.appendChild(panel);
  document.body.appendChild(el);
  modal = el;
  const finish = send => { const v = input.value.trim(); closeModal(); if (send) done(v); };
  ok.onclick = () => finish(true);
  cancel.onclick = () => finish(false);
  input.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') finish(true);
    else if (e.key === 'Escape') finish(false);
  });
  setTimeout(() => input.focus(), 0);
}

// Ask for a line of text in the same box as the keypad (also used by the Ender Chest code).
export const prompt = (title, hint, initial, done, last) => promptBox(title, hint, initial, done, last);

function openDoorWithKeypad(x, y, z) {
  promptBox('🔑 Keypad', 'Type the password to open the door.', '', text => {
    if (R.checkPassword(x, y, z, text)) { R.openDoor(x, y, z); ctx.toast('🔓 Door open', 'It closes again in 5 seconds.'); }
    else ctx.toast('🔒 Wrong password', 'Try again.');
  });
}

// ---------- hooks that wire the rules (redstone.js) to the game ----------
function installHooks() {
  R.setHooks({
    set: (x, y, z, id) => ctx.set(x, y, z, id),
    toast: (t, s) => ctx.toast(t, s),
    note: (n, inst, x, y, z) => { playNote(n, inst); for (const f of noteListeners) f(x, y, z); },
    ignite, fire: fireCannon, takeItemAt, boop: thump,
    doorSound: (x, y, z, open) => tone('square', open ? 300 : 200, open ? 500 : 100, 0.15, 0.12),
    dropItem: (id, x, y, z, f) => {
      const dir = R.DIRS[f];
      return spawnItem(id, 1, x + 0.5, y + 0.5, z + 0.5, dir[0] * 3, dir[1] * 3 + 1.5, dir[2] * 3);
    },
    spill: (x, y, z, slots) => { for (const s of slots) if (s) spawnItem(s.id, s.count, x + 0.5, y + 0.5, z + 0.5); },
    prompt: (title, hint, initial, done) => promptBox(title, hint, initial, done),
  });
  R2.setHooks2({
    shootArrow: (x, y, z, f) => {
      const d = R.DIRS[f];
      shootArrow(ctx.scene, { x: x + 0.5 + d[0] * 0.7, y: y + 0.5 + d[1] * 0.7, z: z + 0.5 + d[2] * 0.7 }, { x: d[0], y: d[1] + 0.05, z: d[2] }, { speed: 22, dmg: 4, by: 'a dispenser' });
    },
    daylight: () => (ctx.daylight ? ctx.daylight() : 0),
    entities: () => {
      const p = feet();
      const list = [{ x: p.x, y: p.y, z: p.z }];
      if (ctx.remotePlayers) list.push(...ctx.remotePlayers());        // other players (any team) set off plates and tripwires too
      for (const it of items) list.push(it.body.pos);
      for (const c of carts) list.push({ x: c.cx + 0.5, y: c.cy, z: c.cz + 0.5 });
      return list;
    },
  });
}

// ---------- what main.js calls ----------
// ctx: { scene, player, keys, inv, set(x,y,z,id), rebuild(), toast(t,s), addItem(id)->bool, consumeSelected(), heldId(),
//        hurt(n,x,z), look(), eye(), gamemode(), openContainer(slots,title), pause(on), teleport(x,y,z), changed() }
export function init(c) {
  ctx = c;
  installHooks();
}

// Forget everything (a new world is starting, or we are back at the title).
export function reset() {
  R.clearAll();
  for (const e of primed) ctx.scene.remove(e.mesh);
  primed.length = 0;
  for (let i = items.length - 1; i >= 0; i--) removeItem(i);
  for (const c of carts) ctx.scene.remove(c.mesh);
  carts.length = 0;
  riding = null;
  for (const p of particles) { ctx.scene.remove(p.mesh); p.mesh.material.dispose(); }
  particles.length = 0;
  syncMarkers(true);
  closeModal();
  lastDim = dimension();
}

let lastDim = 'overworld';
export function update(dt) {
  clock += dt;
  if (dimension() !== lastDim) {                         // the machines of one dimension do not follow you to the next
    lastDim = dimension();
    for (const e of primed) ctx.scene.remove(e.mesh);
    primed.length = 0;
    for (let i = items.length - 1; i >= 0; i--) removeItem(i);
    for (const c of carts) ctx.scene.remove(c.mesh);
    carts.length = 0;
    riding = null;
  }
  R.tick(dt);
  R2.update(dt);
  R.updateHoppers(dt);
  updatePrimed(dt);
  updateItems(dt);
  updateCarts(dt);
  updatePads(dt);
  updateParticles(dt);
  syncMarkers(false);
}
export const jetpackThrust = jetpack;

// A block changed because of the player (or an explosion, or a piston).
export function blockChanged(x, y, z, old, id) { R.blockChanged(x, y, z, old, id); }
export const dropOf = R.dropOf;
export const canPlace = R.canPlace;

// The block was placed: set its facing, shape, pairing, password.
export function placed(x, y, z, id) {
  R.placed(x, y, z, id, ctx.look());
}

// Left click: hit a cart, or play a note block (mining carries on as usual). Returns true if the click was used up.
export function punch(hit) {
  const c = cartInSight();
  if (c) {
    removeCart(c);
    if (ctx.gamemode() !== 'creative') ctx.addItem(cartItem(c));
    return true;
  }
  if (hit && getBlock(hit.x, hit.y, hit.z) === B.NOTE_BLOCK) R.playNoteBlock(hit.x, hit.y, hit.z);
  return false;
}

const INTERACTIVE = new Set([B.LEVER_OFF, B.LEVER_ON, B.CRAFTING, B.CARTOGRAPHY, B.FLETCHING, B.SMITHING, B.ANCIENT_CHEST, B.RUINED_CHEST,
  B.OBSIDIAN, B.TRIAL_SPAWNER, B.END_ALTAR, B.WITHER_ALTAR, B.END_PORTAL_FRAME, B.END_PORTAL_FRAME_EYE]);

// Right click. `hit` is the block looked at (or null). Returns true if something used the click.
export function use(hit) {
  const held = ctx.heldId();
  const c = cartInSight();
  if (c) {
    if (riding === c) { dismount(); return true; }
    riding = c;
    ctx.toast('🛒 Riding!', 'W goes faster, S slows down, Shift gets you off. Powered rails speed you up.');
    return true;
  }
  if (riding) { dismount(); return true; }
  if (!hit) return false;
  const { x, y, z } = hit;
  const id = getBlock(x, y, z);
  if (INTERACTIVE.has(id)) return false;                  // main.js handles these itself
  if (id === B.NOTE_BLOCK) { R.tuneNoteBlock(x, y, z); return true; }
  if (id === B.BUTTON) { R.pressButton(x, y, z); thump(); return true; }
  if (id === B.TNT && held === I.FLINT_STEEL) { ignite(x, y, z); return true; }
  if (id === B.REPEATER || id === B.REPEATER_ON) { ctx.toast('Repeater', `Delay ${R2.cycleRepeater(x, y, z)} (1 to 4 ticks).`); thump(); return true; }
  if (id === B.COMPARATOR || id === B.COMPARATOR_ON) { ctx.toast('Comparator', R2.toggleComparator(x, y, z) ? 'Subtract mode.' : 'Compare mode.'); thump(); return true; }
  if (id === B.CLOCK || id === B.CLOCK_ON) { ctx.toast('Redstone Clock', `Ticks every ${R2.cycleClock(x, y, z).toFixed(1)} seconds.`); thump(); return true; }
  if (id === B.ARMOR_STAND) {
    const r = R2.standInteract(x, y, z, held);
    if (r && r.put !== undefined) { ctx.consumeSelected(); ctx.toast('Armour Stand', 'Armour put on.'); }
    else if (r && r.take) { ctx.addItem(r.take); ctx.toast('Armour Stand', 'Took the armour back.'); }
    else ctx.toast('Armour Stand', 'Hold armour and right click to dress it.');
    return true;
  }
  if (R.isContainer(id)) {
    const d = R.ensureData(x, y, z);
    const title = { [B.CHEST]: 'Chest', [B.WARDROBE]: 'Wardrobe', [B.BARREL]: 'Barrel', [B.SHULKER_BOX]: 'Shulker Box', [B.HOPPER]: 'Hopper', [B.DROPPER]: 'Dropper' }[id] || BLOCKS[id].name;
    R2.opened(x, y, z, id);
    ctx.openContainer(d.slots, title);
    return true;
  }
  if (id === B.PASSWORD_DOOR) { openDoorWithKeypad(x, y, z); return true; }
  if (id === B.PASSWORD_DOOR_OPEN) return true;
  if (held === I.REDSTONE) {
    const px = x + hit.nx, py = y + hit.ny, pz = z + hit.nz;
    if (R.placeDust(px, py, pz)) { ctx.consumeSelected(); ctx.rebuild(); return true; }
    ctx.toast('Redstone Dust', 'Dust goes on the ground. Point at the floor and right click.');
    return true;
  }
  const cartKind = held === I.MINECART ? '' : held === I.TNT_MINECART ? 'tnt' : held === I.HOPPER_MINECART ? 'hopper' : null;
  if (cartKind !== null) {
    for (const [rx, ry, rz] of [[x, y, z], [x + hit.nx, y + hit.ny, z + hit.nz]]) {
      if (R.isRail(getBlock(rx, ry, rz))) {
        spawnCart(rx, ry, rz, cartKind);
        ctx.consumeSelected();
        return true;
      }
    }
    ctx.toast('🛒 Minecart', 'Put the minecart on a rail.');
    return true;
  }
  return false;
}

// Somebody said something in chat at `pos`: a password door close by may open.
export function hear(text, pos) {
  if (R.hear(text, pos)) ctx.toast('🔓 Open sesame!', 'A secret door heard the password and opened.');
}

// Carts are saved too, so a minecart stays where you left it.
export function exportCarts() { return carts.map(c => (c.kind ? [c.cx, c.cy, c.cz, c.kind] : [c.cx, c.cy, c.cz])); }
export function importCarts(list) {
  for (const e of list || []) if (Array.isArray(e) && e.length >= 3 && R.isRail(getBlock(e[0], e[1], e[2]))) spawnCart(e[0], e[1], e[2], e[3] === 'tnt' || e[3] === 'hopper' ? e[3] : '');
}
export const ridingCart = () => !!riding;

// Redstone 2 helpers for main.js: arrows landing in a block (target blocks), bubble columns, honey.
export const arrowHit = R2.arrowHit;
export const bubbleAt = R2.bubbleAt;
export function moveMul() { const p = feet(); return R2.honeyMul(Math.floor(p.x), Math.floor(p.y + 0.05), Math.floor(p.z)); }
