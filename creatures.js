// Creatures: fish, axolotls, frogs and tadpoles, allays, sniffers, bees and hives, mermaids and the Mermaid Queen,
// buckets and the thrown Trident. They live in their own list (not in mobs.js or pets.js). main.js calls the
// functions at the bottom. The rules, spawn tables and save format are in creaturelogic.js (testable without Three.js).
import * as THREE from 'three';
import { getBlock, isSolid, moveBody, surfaceY, SEA, H, biomeAt, BIOME, mermaidKingdomWithin } from './world.js';
import { B } from './blocks.js';
import { I, itemName } from './items.js';
import { hitMob, hostilesWithin } from './mobs.js';
import * as M from './machines.js';
import * as L from './creaturelogic.js';

const { KINDS } = L;
const GRAVITY = 26, REACH = 4.5;
const rnd = Math.random;
const LIVE_RANGE = 64, DESPAWN_RANGE = 96;

const crs = [];                         // every creature in the world
const eggs = [];                        // Sniffer Eggs that are hatching: { x, y, z, t, mesh }
const parts3 = [];                      // little particles
const tridents = [];                    // thrown tridents
let state = L.newState();               // saved: queenGiven, hives, eggs
let sceneRef = null;
let spawnT = 2, kingT = 0, homeT = 0;
let kingdomHere = null;                 // the kingdom the player is in (or near): { x, y, z }
const kingdomFolk = new Map();          // "x,z" of a kingdom -> its people are in the world
const notes = [];                       // note blocks heard lately: { x, y, z, t }
let noteHooked = false;
let talkCount = 0;

// ---------- models ----------
// A part: [width, height, depth, x, y, z, color, tag]. The model faces +z. Tags: leg (swings), tail (wags), wl/wr (wings),
// eyes (turn red when a bee is angry), skirt (the allay's wings are see-through).
const FISH_LOOK = {                    // body, belly or fin colour, stripe
  cod: [[0xc8a878, 0xe8d8b8, 0x8a6a40]],
  salmon: [[0xe0705a, 0xf0b0a0, 0x9a3a2a]],
  tropical: [[0xff9a2a, 0xffffff, 0xffffff], [0x2a9ae0, 0xffe14a, 0xffe14a], [0xe84a8a, 0xffffff, 0x7a2a5a]],
};
function fishParts(kind, v) {
  const look = FISH_LOOK[kind], [c, belly, fin] = look[v % look.length];
  const p = [
    [0.2, 0.3, 0.5, 0, 0.2, 0, c], [0.18, 0.1, 0.46, 0, 0.1, 0, belly], [0.04, 0.14, 0.26, 0, 0.42, -0.02, fin],
    [0.2, 0.28, 0.12, 0, 0.2, 0.3, c], [0.24, 0.3, 0.06, 0, 0.2, -0.32, fin, 'tail'],
    [0.22, 0.05, 0.05, 0, 0.26, 0.28, 0x111111], [0.04, 0.2, 0.15, 0.12, 0.15, 0.1, fin], [0.04, 0.2, 0.15, -0.12, 0.15, 0.1, fin],
  ];
  if (kind === 'tropical') p.push([0.22, 0.32, 0.07, 0, 0.2, 0.05, fin], [0.22, 0.32, 0.07, 0, 0.2, -0.15, fin]);
  if (kind === 'salmon') p.push([0.21, 0.08, 0.5, 0, 0.3, 0, fin]);
  return p;
}
const AXO_LOOK = [[0xffb0c8, 0xff6a9a], [0x6a8cff, 0x3a5ad0], [0xf2c230, 0xc89010], [0x66e0e0, 0x2aa8a8]];
function axolotlParts(v) {
  const [c, g] = AXO_LOOK[v % 4];
  const p = [
    [0.4, 0.22, 0.6, 0, 0.2, 0, c], [0.46, 0.26, 0.34, 0, 0.22, 0.45, c], [0.14, 0.18, 0.7, 0, 0.18, -0.6, c, 'tail'],
    [0.06, 0.06, 0.04, 0.12, 0.3, 0.62, 0x111111, 'eyes'], [0.06, 0.06, 0.04, -0.12, 0.3, 0.62, 0x111111, 'eyes'],
    [0.14, 0.04, 0.02, 0, 0.17, 0.63, 0xe07a8a],
  ];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) p.push([0.03, 0.12 - i * 0.02, 0.05, s * 0.27, 0.22 + i * 0.1, 0.42, g]);          // feathery gills
    p.push([0.1, 0.08, 0.16, s * 0.22, 0.1, 0.18, c, 'leg'], [0.1, 0.08, 0.16, s * 0.22, 0.1, -0.2, c, 'leg']);
  }
  return p;
}
const FROG_LOOK = [[0x4a9a3a, 0xd8e8a0, 0x2f6a28], [0xb8d8b0, 0xf0f4e8, 0x6aa860], [0xe8802a, 0xffd8a0, 0xa8501a]];
function frogParts(v) {
  const [c, belly, dark] = FROG_LOOK[v % 3];
  const p = [
    [0.46, 0.3, 0.5, 0, 0.3, -0.05, c], [0.4, 0.1, 0.44, 0, 0.18, -0.05, belly], [0.5, 0.2, 0.32, 0, 0.42, 0.3, c],
    [0.16, 0.16, 0.16, 0.17, 0.6, 0.35, c], [0.16, 0.16, 0.16, -0.17, 0.6, 0.35, c],
    [0.07, 0.07, 0.04, 0.17, 0.62, 0.45, 0x111111], [0.07, 0.07, 0.04, -0.17, 0.62, 0.45, 0x111111],
    [0.3, 0.05, 0.3, 0, 0.5, 0.2, dark], [0.2, 0.04, 0.02, 0, 0.36, 0.47, belly],
  ];
  for (const s of [-1, 1]) p.push([0.16, 0.22, 0.34, s * 0.3, 0.05, -0.2, dark, 'leg'], [0.12, 0.22, 0.12, s * 0.2, 0.05, 0.25, c, 'leg']);
  return p;
}
const tadpoleParts = () => [
  [0.22, 0.2, 0.26, 0, 0.15, 0.06, 0x2a2a22], [0.05, 0.05, 0.03, 0.07, 0.2, 0.2, 0xffffff], [0.05, 0.05, 0.03, -0.07, 0.2, 0.2, 0xffffff],
  [0.05, 0.14, 0.3, 0, 0.15, -0.24, 0x3a3a30, 'tail'],
];
const allayParts = () => [
  [0.34, 0.4, 0.22, 0, 0.55, 0, 0x4aa4ff], [0.4, 0.4, 0.4, 0, 0.98, 0, 0x7ad0ff], [0.3, 0.14, 0.02, 0, 0.98, 0.21, 0x2a6ad0],
  [0.06, 0.06, 0.02, 0.1, 1.0, 0.22, 0x111111], [0.06, 0.06, 0.02, -0.1, 1.0, 0.22, 0x111111],
  [0.1, 0.34, 0.1, 0.24, 0.5, 0.06, 0x7ad0ff], [0.1, 0.34, 0.1, -0.24, 0.5, 0.06, 0x7ad0ff],
  [0.1, 0.3, 0.12, 0.09, 0.2, 0, 0x4aa4ff], [0.1, 0.3, 0.12, -0.09, 0.2, 0, 0x4aa4ff],
  [0.5, 0.45, 0.03, 0.4, 0.8, -0.16, 0xbfeaff, 'wr'], [0.5, 0.45, 0.03, -0.4, 0.8, -0.16, 0xbfeaff, 'wl'],
  [0.2, 0.1, 0.1, 0, 1.28, 0, 0xffffff],
];
function snifferParts() {
  const body = 0x8a2e2a, dark = 0x5a1c1a, moss = 0x5a8a38;
  const p = [
    [1.3, 1.1, 1.9, 0, 1.05, 0, body], [1.32, 0.18, 1.9, 0, 1.64, 0, moss], [0.5, 0.14, 0.6, -0.3, 1.74, -0.4, 0x7ab048], [0.4, 0.14, 0.5, 0.3, 1.74, 0.3, 0x7ab048],
    [0.9, 0.8, 0.9, 0, 1.0, 1.35, 0xa83a34], [0.8, 0.14, 0.8, 0, 1.45, 1.35, moss], [0.7, 0.4, 0.5, 0, 0.7, 1.95, 0xe89a7a], [0.4, 0.14, 0.2, 0, 0.5, 2.2, 0xc8705a],
    [0.1, 0.1, 0.05, 0.3, 1.2, 1.82, 0x111111], [0.1, 0.1, 0.05, -0.3, 1.2, 1.82, 0x111111],
    [0.3, 0.45, 0.1, 0.5, 1.4, 1.1, dark], [0.3, 0.45, 0.1, -0.5, 1.4, 1.1, dark],
  ];
  for (const s of [-1, 1]) for (const z of [-0.65, 0, 0.65]) p.push([0.38, 0.7, 0.38, s * 0.62, 0.0, z, dark, 'leg']);
  return p;
}
function beeParts() {
  return [
    [0.3, 0.3, 0.46, 0, 0.3, 0, 0xf2c230], [0.31, 0.31, 0.1, 0, 0.3, 0.02, 0x222222], [0.31, 0.31, 0.1, 0, 0.3, -0.15, 0x222222],
    [0.24, 0.24, 0.2, 0, 0.3, 0.3, 0xf2c230], [0.06, 0.06, 0.03, 0.08, 0.34, 0.41, 0x111111, 'eyes'], [0.06, 0.06, 0.03, -0.08, 0.34, 0.41, 0x111111, 'eyes'],
    [0.04, 0.04, 0.12, 0, 0.28, -0.3, 0x222222], [0.35, 0.03, 0.22, 0.22, 0.52, 0.02, 0xeaf6ff, 'wr'], [0.35, 0.03, 0.22, -0.22, 0.52, 0.02, 0xeaf6ff, 'wl'],
    [0.2, 0.1, 0.1, 0.06, 0.55, 0.3, 0x222222],
  ];
}
// Mermaid looks: hair, shell top, tail, tail fin.
const MERMAID_LOOK = [[0xd8402a, 0xff9ccc, 0x2fb3a8], [0x2a2a6a, 0xffd24a, 0x4a7ae0], [0xf2d060, 0x5ad0b0, 0xe05a9a], [0x6a2a8a, 0xffffff, 0x9a4ad0]];
function mermaidParts(v, queen) {
  const [hair, shell, tail] = queen ? [0xf2f2ff, 0xffd24a, 0x9a4ad0] : MERMAID_LOOK[v % 4];
  const skin = 0xf0c8a8;
  const p = [
    [0.44, 0.44, 0.44, 0, 1.45, 0, skin], [0.5, 0.5, 0.14, 0, 1.45, -0.2, hair], [0.5, 0.14, 0.5, 0, 1.7, 0, hair],
    [0.08, 0.08, 0.02, 0.1, 1.47, 0.23, 0x111111], [0.08, 0.08, 0.02, -0.1, 1.47, 0.23, 0x111111],
    [0.46, 0.46, 0.26, 0, 1.0, 0, skin], [0.48, 0.2, 0.28, 0, 1.08, 0, shell],
    [0.14, 0.5, 0.14, 0.33, 1.0, 0, skin], [0.14, 0.5, 0.14, -0.33, 1.0, 0, skin],
    [0.4, 0.4, 0.26, 0, 0.6, 0, tail], [0.3, 0.4, 0.22, 0, 0.25, -0.03, tail], [0.5, 0.08, 0.3, 0, 0.04, -0.12, shell, 'tail'],
  ];
  if (queen) p.push([0.5, 0.1, 0.5, 0, 1.76, 0, 0xffd24a], [0.1, 0.16, 0.1, 0.18, 1.88, 0.18, 0xffd24a], [0.1, 0.16, 0.1, -0.18, 1.88, 0.18, 0xffd24a], [0.1, 0.2, 0.1, 0, 1.9, 0.18, 0xffd24a], [0.1, 0.16, 0.1, 0.18, 1.88, -0.18, 0xffd24a], [0.1, 0.16, 0.1, -0.18, 1.88, -0.18, 0xffd24a]);
  return p;
}
function partsFor(rec) {
  switch (rec.kind) {
    case 'cod': case 'salmon': case 'tropical': return fishParts(rec.kind, rec.variant);
    case 'axolotl': return axolotlParts(rec.variant);
    case 'frog': return frogParts(rec.variant);
    case 'tadpole': return tadpoleParts();
    case 'allay': return allayParts();
    case 'sniffer': return snifferParts();
    case 'bee': return beeParts();
    case 'mermaid_queen': return mermaidParts(0, true);
    default: return mermaidParts(rec.variant, false);
  }
}

function buildModel(rec) {
  const group = new THREE.Group();
  const u = group.userData;
  u.legs = []; u.wings = []; u.tails = []; u.tagged = {};
  for (const [w, h, d, x, y, z, color, tag] of partsFor(rec)) {
    const clear = tag === 'wl' || tag === 'wr';
    const mat = new THREE.MeshLambertMaterial({ color, transparent: clear, opacity: clear ? 0.65 : 1 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    let holder = mesh;
    if (tag === 'leg') {                      // a leg swings from its top
      holder = new THREE.Group();
      holder.position.set(x, y + h / 2, z);
      mesh.position.set(0, -h / 2, 0);
      holder.add(mesh);
      u.legs.push({ g: holder, phase: (x > 0 ? 1 : 0) + (z > 0 ? 1 : 0) });
    } else if (clear) {                       // a wing flaps from its inner edge
      holder = new THREE.Group();
      const s = Math.sign(x);
      holder.position.set(x - s * w / 2, y, z);
      mesh.position.set(s * w / 2, 0, 0);
      holder.add(mesh);
      u.wings.push({ g: holder, s });
    } else {
      mesh.position.set(x, y, z);
      if (tag === 'tail') u.tails.push(mesh);
    }
    if (tag) (u.tagged[tag] = u.tagged[tag] || []).push({ node: holder, mat });
    group.add(holder);
  }
  return group;
}

// ---------- making creatures ----------
function addCreature(rec, x, y, z, yaw = 0) {
  const def = KINDS[rec.kind];
  const group = buildModel(rec);
  const scale = rec.kind === 'mermaid_queen' ? 1.2 : 1;
  group.scale.setScalar(scale);
  sceneRef.add(group);
  const c = {
    rec, def, group, scale, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), half: def.w * scale / 2, height: def.h * scale,
    onGround: false, bumpX: false, bumpZ: false, yaw, wanderT: 0, wx: 0, wy: 0, wz: 0, animT: rnd() * 10, speedNow: 0,
    hopT: 0, hitCd: 0, flopT: 0, home: null, homeX: x, homeZ: z, task: 'wander', taskT: 0, target: null, pollen: false, angry: 0,
    sniffT: L.nextSniff(rnd) * 0.5, sniffing: 0, danceT: 0, noteSpot: null, eatCd: 0, thinkT: rnd(), grown: false,
  };
  crs.push(c);
  return c;
}
function removeCreature(c) {
  sceneRef.remove(c.group);
  const i = crs.indexOf(c);
  if (i >= 0) crs.splice(i, 1);
}
export function spawnCreature(scene, kind, pos, opts = {}) {
  sceneRef = scene;
  const rec = L.newCreature(kind, opts);
  return addCreature(rec, pos.x, pos.y, pos.z, rnd() * 6.28);
}

// ---------- particles ----------
const cube = new THREE.BoxGeometry(1, 1, 1);
function puff(pos, color, n = 6, spread = 0.5, up = 1.2, size = 0.12, life = 0.8) {
  for (let i = 0; i < n; i++) {
    const mesh = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color, transparent: true }));
    mesh.scale.setScalar(size);
    mesh.position.set(pos.x + (rnd() - 0.5) * spread, pos.y + (rnd() - 0.5) * spread, pos.z + (rnd() - 0.5) * spread);
    sceneRef.add(mesh);
    parts3.push({ mesh, vx: (rnd() - 0.5) * 1.5, vy: up * (0.5 + rnd() * 0.5), vz: (rnd() - 0.5) * 1.5, t: life });
  }
  while (parts3.length > 120) { const q = parts3.shift(); sceneRef.remove(q.mesh); }
}
function updateParticles(dt) {
  for (let i = parts3.length - 1; i >= 0; i--) {
    const q = parts3[i];
    q.t -= dt;
    q.mesh.position.x += q.vx * dt; q.mesh.position.y += q.vy * dt; q.mesh.position.z += q.vz * dt;
    q.mesh.material.opacity = Math.max(0, Math.min(1, q.t * 2));
    if (q.t <= 0) { sceneRef.remove(q.mesh); parts3.splice(i, 1); }
  }
}

// ---------- movement ----------
const waterAt = (x, y, z) => getBlock(Math.floor(x), Math.floor(y), Math.floor(z)) === B.WATER;
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Swimming: no gravity in water, and a creature out of water flops about on the ground.
function swimStep(c, dt, wx, wy, wz, speed) {
  const k = Math.min(1, 4 * dt);
  c.vel.x += (wx * speed - c.vel.x) * k;
  c.vel.y += (wy * speed - c.vel.y) * k;
  c.vel.z += (wz * speed - c.vel.z) * k;
  if (!waterAt(c.pos.x, c.pos.y + c.height * 0.5, c.pos.z)) {
    c.vel.y = Math.max(c.vel.y - GRAVITY * dt, -20);
    c.flopT += dt;
    if (c.onGround && c.flopT > 0.6) { c.flopT = 0; c.vel.y = 4; c.vel.x = (rnd() - 0.5) * 3; c.vel.z = (rnd() - 0.5) * 3; }
  }
  moveBody(c, dt);
  c.speedNow = Math.hypot(c.vel.x, c.vel.z);
}

// Wander about in the water, turning round at the shore and the sea floor. `leash`: stay near the home spot.
function aquaAI(c, dt, leash = 0) {
  c.wanderT -= dt;
  if (c.wanderT <= 0) {
    c.wanderT = 1.5 + rnd() * 3;
    const a = rnd() * 6.28;
    const rest = rnd() < 0.25;
    c.wx = rest ? 0 : Math.cos(a); c.wz = rest ? 0 : Math.sin(a); c.wy = rest ? 0 : (rnd() - 0.5) * 0.6;
    if (leash && Math.hypot(c.pos.x - c.homeX, c.pos.z - c.homeZ) > leash) {
      const hx = c.homeX - c.pos.x, hz = c.homeZ - c.pos.z, l = Math.hypot(hx, hz) || 1;
      c.wx = hx / l; c.wz = hz / l;
    }
  }
  const ax = c.pos.x + c.wx * 0.9, az = c.pos.z + c.wz * 0.9, ay = c.pos.y + c.height * 0.5 + c.wy * 0.9;
  if (!waterAt(ax, ay, az) || isSolid(Math.floor(ax), Math.floor(ay), Math.floor(az))) { c.wx = -c.wx; c.wz = -c.wz; c.wy = -c.wy * 0.5; c.wanderT = Math.min(c.wanderT, 1); }
  if (!waterAt(c.pos.x, c.pos.y + c.height + 0.4, c.pos.z) && c.wy > 0) c.wy = -0.2;             // not up out of the water
  swimStep(c, dt, c.wx, c.wy, c.wz, c.def.speed);
}

// Walk-and-hop physics for land animals. (wx, wz) is the wanted direction, 0 for standing.
function landStep(c, dt, wx, wz, speed, hop) {
  if (hop) {
    if (c.onGround) {
      c.vel.x = c.vel.z = 0;
      c.hopT -= dt;
      if ((wx || wz) && c.hopT <= 0) { c.hopT = 0.5 + rnd() * 0.5; c.vel.y = 6.5; c.hopVx = wx * speed; c.hopVz = wz * speed; }
    } else { c.vel.x = c.hopVx || 0; c.vel.z = c.hopVz || 0; }
  } else {
    const k = Math.min(1, 10 * dt);
    c.vel.x += (wx * speed - c.vel.x) * k;
    c.vel.z += (wz * speed - c.vel.z) * k;
  }
  c.vel.y = Math.max(c.vel.y - GRAVITY * dt, -30);
  if (waterAt(c.pos.x, c.pos.y + c.height * 0.5, c.pos.z)) c.vel.y = Math.max(c.vel.y, 2.2);        // swim at the top
  moveBody(c, dt);
  if (c.onGround && c.vel.y < 0) c.vel.y = 0;
  if (c.onGround && (c.bumpX || c.bumpZ) && (wx || wz) && !hop) c.vel.y = 7.5;                       // hop up steps
  c.speedNow = Math.hypot(c.vel.x, c.vel.z);
}

// Flying physics: (wx, wz) sideways, vy up or down.
function flyStep(c, dt, wx, wz, vy, speed, vspeed) {
  const k = Math.min(1, 6 * dt);
  c.vel.x += (wx * speed - c.vel.x) * k;
  c.vel.z += (wz * speed - c.vel.z) * k;
  c.vel.y += (vy * vspeed - c.vel.y) * k;
  moveBody(c, dt);
  c.speedNow = Math.hypot(c.vel.x, c.vel.z);
}
// Fly towards a point: returns the distance left. Bumped into something: go up and over, or (under a roof) slide round it.
function flyTo(c, dt, x, y, z, speed) {
  const dx = x - c.pos.x, dy = y - c.pos.y, dz = z - c.pos.z;
  const hd = Math.hypot(dx, dz), d = Math.hypot(hd, dy);
  const move = Math.min(1, d / 1.5);
  let vy = Math.max(-1, Math.min(1, dy)) * Math.min(1, Math.abs(dy));
  let wx = hd > 0.01 ? dx / hd * move : 0, wz = hd > 0.01 ? dz / hd * move : 0;
  c.slideT = Math.max(0, (c.slideT || 0) - dt);
  if (c.bumpX || c.bumpZ) {
    if (!isSolid(Math.floor(c.pos.x), Math.floor(c.pos.y + c.height + 0.3), Math.floor(c.pos.z))) vy = 1;
    else if (c.slideT <= 0) { c.slideT = 0.6; c.slideSign = rnd() < 0.5 ? 1 : -1; }
  }
  if (c.slideT > 0) { const tx = wx; wx = -wz * c.slideSign; wz = tx * c.slideSign; }
  flyStep(c, dt, wx, wz, vy, speed, 3);
  return d;
}

function wander(c, dt, speed, hop) {
  c.wanderT -= dt;
  if (c.wanderT <= 0) {
    c.wanderT = 1.5 + rnd() * 3;
    const a = rnd() * 6.28;
    c.wx = rnd() < 0.4 ? 0 : Math.cos(a); c.wz = c.wx ? Math.sin(a) : 0;
  }
  if (waterAt(c.pos.x + c.wx * 1.2, c.pos.y, c.pos.z + c.wz * 1.2) && !waterAt(c.pos.x, c.pos.y, c.pos.z)) { c.wx = -c.wx; c.wz = -c.wz; }   // stay out of lakes
  landStep(c, dt, c.wx, c.wz, speed, hop);
}

// ---------- AI ----------
function think(c, dt, ctx) {
  const player = ctx.player;
  c.hitCd = Math.max(0, c.hitCd - dt);
  switch (c.rec.kind) {
    case 'cod': case 'salmon': case 'tropical': aquaAI(c, dt); break;
    case 'axolotl': axolotlAI(c, dt); break;
    case 'tadpole': tadpoleAI(c, dt, ctx); break;
    case 'frog': frogAI(c, dt); break;
    case 'allay': allayAI(c, dt, ctx); break;
    case 'sniffer': snifferAI(c, dt, ctx); break;
    case 'bee': beeAI(c, dt, ctx); break;
    case 'mermaid': aquaAI(c, dt, 5); break;
    default: swimStep(c, dt, 0, Math.sin(c.animT) * 0.05, 0, 0);       // the queen stays on her throne
  }
  if (c.pos.y < -20) c.pos.set(player.body.pos.x, player.body.pos.y + 2, player.body.pos.z);    // fell out of the world
}

// Axolotls swim about, play dead when hurt, and fight sea monsters (Krakens and other water monsters).
function axolotlAI(c, dt) {
  if (c.rec.deadT > 0) {
    if (L.tickPlayDead(c.rec, dt)) puff({ x: c.pos.x, y: c.pos.y + 0.3, z: c.pos.z }, 0xff7be8, 4, 0.4, 1);
    swimStep(c, dt, 0, 0, 0, 0);
    return;
  }
  c.eatCd = Math.max(0, c.eatCd - dt);
  let foe = null, bd = 12;
  for (const m of hostilesWithin(c.pos, 12)) {
    if (!m.def.water) continue;
    const d = Math.hypot(m.pos.x - c.pos.x, m.pos.y - c.pos.y, m.pos.z - c.pos.z);
    if (d < bd) { bd = d; foe = m; }
  }
  if (!foe) { aquaAI(c, dt); return; }
  const dx = foe.pos.x - c.pos.x, dy = foe.pos.y + 0.5 - c.pos.y, dz = foe.pos.z - c.pos.z, d = Math.hypot(dx, dy, dz) || 1;
  swimStep(c, dt, dx / d, dy / d, dz / d, c.def.speed * 2.2);
  if (d < 1.6 + foe.half && c.eatCd <= 0) { c.eatCd = 1; hitMob(foe, 3, c.pos); puff({ x: foe.pos.x, y: foe.pos.y + 0.5, z: foe.pos.z }, 0xff9cc8, 4, 0.5, 1); }
}

// A tadpole swims about and grows into a frog after 10 minutes (its colour comes from the biome it grows up in).
function tadpoleAI(c, dt, ctx) {
  aquaAI(c, dt);
  if (!L.growTadpole(c.rec, dt)) return;
  const frog = spawnCreature(sceneRef, 'frog', { x: c.pos.x, y: c.pos.y + 0.3, z: c.pos.z },
    { variant: L.frogVariant(biomeAt(Math.floor(c.pos.x), Math.floor(c.pos.z))), keep: c.rec.keep });
  frog.yaw = c.yaw;
  puff({ x: c.pos.x, y: c.pos.y + 0.4, z: c.pos.z }, 0x7aff7a, 8, 0.6, 1.5);
  if (dist2(c.pos, ctx.player.body.pos) < 14) ctx.toast('🐸 A tadpole grew into a frog!', `It is a ${L.FROG_KINDS[frog.rec.variant].toLowerCase()} frog.`);
  removeCreature(c);
}

// Frogs hop about low ground, and hop after small slimes and eat them.
function frogAI(c, dt) {
  c.eatCd = Math.max(0, c.eatCd - dt);
  let prey = null, bd = L.FROG_RANGE;
  for (const m of hostilesWithin(c.pos, L.FROG_RANGE)) {
    if (m.key !== 'slime') continue;
    const d = Math.hypot(m.pos.x - c.pos.x, m.pos.z - c.pos.z);
    if (d < bd) { bd = d; prey = m; }
  }
  if (prey) {
    const dx = prey.pos.x - c.pos.x, dz = prey.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1;
    landStep(c, dt, dx / d, dz / d, c.def.speed * 1.4, true);
    c.yaw = Math.atan2(dx, dz);
    if (d < 1.5 + prey.half && c.eatCd <= 0) {
      c.eatCd = 1.1;
      hitMob(prey, L.FROG_BITE, c.pos);
      puff({ x: prey.pos.x, y: prey.pos.y + 0.5, z: prey.pos.z }, 0xff7be8, 4, 0.5, 1);
    }
    return;
  }
  wander(c, dt, c.def.speed * 0.8, true);
}

// ---------- allays ----------
function droppedList() {
  return M.droppedItems().map(it => ({ it, id: it.id, x: it.body.pos.x, y: it.body.pos.y, z: it.body.pos.z }));
}
// An allay with an item collects matching dropped items and brings them to you (or to a note block it heard).
function allayAI(c, dt, ctx) {
  const rec = c.rec, pp = ctx.player.body.pos;
  c.danceT = Math.max(0, c.danceT - dt);
  if (c.danceT > 0) { flyStep(c, dt, 0, 0, 0, 0, 3); return; }                    // dancing in place
  const far = dist2(c.pos, pp);
  if (far > 28 || Math.abs(c.pos.y - pp.y) > 16) { c.pos.set(pp.x + 1.5, pp.y + 2, pp.z + 1.5); c.vel.set(0, 0, 0); return; }
  const anchor = c.noteSpot && c.noteSpot.t > 0 ? { x: c.noteSpot.x + 0.5, y: c.noteSpot.y + 1.5, z: c.noteSpot.z + 0.5 } : { x: pp.x, y: pp.y + 1.8, z: pp.z };
  if (c.noteSpot) c.noteSpot.t -= dt;
  if (!rec.item) {                                                                // no item: it just floats near you (if you are close)
    if (far < 12) { const d = flyTo(c, dt, anchor.x + 1.5, anchor.y + Math.sin(c.animT) * 0.3, anchor.z, c.def.speed * 0.6); if (d < 2) c.vel.multiplyScalar(0.9); }
    else flyHover(c, dt);
    return;
  }
  const target = rec.carry < L.ALLAY_CARRY ? L.allayTarget(rec, droppedList(), c.pos) : null;
  if (target) {
    const d = flyTo(c, dt, target.x, target.y + 0.5, target.z, c.def.speed * 1.4);
    if (d < 1.1) {
      const n = Math.min(target.it.count, L.ALLAY_CARRY - rec.carry);
      rec.carry += n;
      target.it.count -= n;
      if (target.it.count <= 0) M.removeDropped(target.it);
      puff(c.pos, 0x7ad0ff, 4, 0.4, 1);
    }
    return;
  }
  if (rec.carry > 0) {                                                            // nothing more to fetch: bring it
    const d = flyTo(c, dt, anchor.x, anchor.y, anchor.z, c.def.speed * 1.4);
    if (d < 2.2) deliver(c, anchor, ctx);
    return;
  }
  const d = flyTo(c, dt, pp.x + 1.5, pp.y + 1.8 + Math.sin(c.animT) * 0.3, pp.z, c.def.speed * 0.7);     // wait beside you
  if (d < 1.5) c.vel.multiplyScalar(0.85);
}
function flyHover(c, dt) { flyStep(c, dt, 0, 0, 0, 0, 3); }
function deliver(c, spot, ctx) {
  const rec = c.rec;
  const toNote = c.noteSpot && c.noteSpot.t > 0;
  let n = rec.carry;
  while (n > 0) {
    if (toNote || !ctx.addItem(rec.item)) M.spawnItem(rec.item, 1, spot.x, spot.y - 0.5, spot.z, 0, 1.5, 0);
    n--;
  }
  puff(c.pos, 0xffffff, 6, 0.5, 1.2);
  ctx.toast('💙 The allay brought ' + rec.carry + ' x ' + itemName(rec.item), toNote ? 'It left them by the note block.' : 'Good helper!');
  rec.carry = 0;
}
// A note block played: allays within 20 blocks start to dance, and one with an item brings its finds to the note block.
function heardNote(x, y, z) {
  notes.push({ x, y, z, t: 6 });
  for (const c of crs) {
    if (c.rec.kind !== 'allay' || Math.hypot(c.pos.x - x, c.pos.z - z) > 20) continue;
    c.danceT = 6;
    if (c.rec.item) c.noteSpot = { x, y, z, t: 30 };
  }
}

// ---------- sniffers ----------
function snifferAI(c, dt, ctx) {
  if (c.sniffing > 0) {                                            // head down, sniffing
    c.sniffing -= dt;
    landStep(c, dt, 0, 0, 0, false);
    if (c.sniffing <= 0) digUp(c, ctx);
    return;
  }
  c.sniffT -= dt;
  const bx = Math.floor(c.pos.x), bz = Math.floor(c.pos.z), by = Math.floor(c.pos.y - 0.2);
  if (c.sniffT <= 0 && L.canSniffOn(getBlock(bx, by, bz)) && c.onGround) { c.sniffing = 4; return; }
  wander(c, dt, c.def.speed * 0.7, false);
  if (c.sniffT <= 0) c.sniffT = 0;                                 // waiting for soft ground
}
function digUp(c, ctx) {
  c.sniffT = L.nextSniff(rnd);
  const id = L.sniffLoot(rnd());
  const f = { x: Math.sin(c.yaw), z: Math.cos(c.yaw) };
  const at = { x: c.pos.x + f.x * 2.0, y: c.pos.y + 0.6, z: c.pos.z + f.z * 2.0 };
  M.spawnItem(id, 1, at.x, at.y, at.z, 0, 3, 0);
  puff({ x: at.x, y: c.pos.y + 0.2, z: at.z }, 0x7a5230, 8, 0.8, 1.5, 0.16);
  if (dist2(c.pos, ctx.player.body.pos) < 16) ctx.toast('👃 The sniffer dug something up!', `${itemName(id)}. Plant it on dirt or grass for a flower.`);
}

// ---------- bees ----------
const hiveKey = (x, y, z) => `${x},${y},${z}`;
const isFlower = (x, y, z) => {
  const id = getBlock(x, y, z);
  return L.FLOWER_BLOCKS.includes(id) || (id === B.LEAVES && biomeAt(x, z) === BIOME.CHERRY);
};
function findFlower(c) {
  const bx = Math.floor(c.pos.x), by = Math.floor(c.pos.y), bz = Math.floor(c.pos.z);
  for (let i = 0; i < 40; i++) {
    const x = bx + Math.floor((rnd() - 0.5) * 16), z = bz + Math.floor((rnd() - 0.5) * 16), y = by + Math.floor((rnd() - 0.5) * 7);
    if (isFlower(x, y, z)) return { x: x + 0.5, y: y + 1.2, z: z + 0.5 };
  }
  return null;
}
// A Beehive or Bee Nest within a few blocks (hanging under trees).
function findHome(x, y, z, samples = 60, r = 10) {
  for (let i = 0; i < samples; i++) {
    const hx = Math.floor(x + (rnd() - 0.5) * 2 * r), hz = Math.floor(z + (rnd() - 0.5) * 2 * r);
    const sy = surfaceY(hx, hz);
    for (let yy = Math.max(1, sy); yy <= Math.min(H - 1, sy + 10); yy++) if (L.isHome(getBlock(hx, yy, hz))) return { x: hx, y: yy, z: hz };
  }
  return null;
}
function beeAI(c, dt, ctx) {
  const pp = ctx.player.body.pos;
  if (c.angry > 0) {                                                // an angry bee flies at you, stings once, then is done
    c.angry -= dt;
    const d = flyTo(c, dt, pp.x, pp.y + 1.2, pp.z, c.def.speed * 1.5);
    c.yaw = Math.atan2(pp.x - c.pos.x, pp.z - c.pos.z);
    if (d < 1.0) {
      ctx.hurt(L.BEE_STING, c.pos);
      ctx.toast('🐝 Ouch!', 'Angry bees sting. Be nice to hives!');
      puff(c.pos, 0x222222, 4, 0.4, 1);
      removeCreature(c);
    } else if (c.angry <= 0) { removeCreature(c); }
    return;
  }
  c.taskT -= dt;
  if (c.task === 'wander') {
    const hover = c.home ? { x: c.home.x + 0.5, y: c.home.y + 1.5, z: c.home.z + 0.5 } : { x: c.homeX, y: c.pos.y, z: c.homeZ };
    if (c.taskT <= 0) {                                             // time to look for a flower
      const f = findFlower(c);
      if (f) { c.task = 'toFlower'; c.target = f; c.taskT = 20; return; }
      c.taskT = 4;
    }
    c.wanderT -= dt;
    if (c.wanderT <= 0) { c.wanderT = 1 + rnd() * 2; const a = rnd() * 6.28; c.wx = Math.cos(a); c.wz = Math.sin(a); c.wy = (rnd() - 0.5) * 0.8; }
    if (Math.hypot(c.pos.x - hover.x, c.pos.z - hover.z) > 8) { c.wx = hover.x - c.pos.x; c.wz = hover.z - c.pos.z; const l = Math.hypot(c.wx, c.wz) || 1; c.wx /= l; c.wz /= l; }
    flyStep(c, dt, c.wx * 0.6, c.wz * 0.6, c.wy, c.def.speed, 2);
    if (c.bumpX || c.bumpZ) c.wanderT = 0;
    return;
  }
  if (c.task === 'toFlower') {
    const d = flyTo(c, dt, c.target.x, c.target.y, c.target.z, c.def.speed);
    if (d < 0.8) { c.task = 'pollinate'; c.taskT = 2; }
    else if (c.taskT <= 0 || c.bumpX || c.bumpZ && d < 2) { c.task = 'wander'; c.taskT = 5; }
    return;
  }
  if (c.task === 'pollinate') {
    flyStep(c, dt, 0, 0, 0, 0, 2);
    if (rnd() < dt * 6) puff(c.pos, 0xffe14a, 1, 0.3, 0.6, 0.06, 0.6);
    if (c.taskT <= 0) {
      c.pollen = true;
      if (c.home && L.isHome(getBlock(c.home.x, c.home.y, c.home.z))) { c.task = 'toHome'; c.taskT = 30; }
      else { c.task = 'wander'; c.taskT = 10; c.pollen = false; if (!c.home) c.home = findHome(c.pos.x, c.pos.y, c.pos.z); }
    }
    return;
  }
  if (c.task === 'toHome') {
    const h = c.home;
    if (!L.isHome(getBlock(h.x, h.y, h.z))) { c.home = null; c.task = 'wander'; c.taskT = 4; return; }
    const d = flyTo(c, dt, h.x + 0.5, h.y + 0.6, h.z + 0.5, c.def.speed);
    if (d < 1.6 || c.taskT <= 0) {
      if (d < 1.6 && c.pollen) {
        const k = hiveKey(h.x, h.y, h.z);
        state.hives[k] = L.addHoney(state.hives[k]);
        puff({ x: h.x + 0.5, y: h.y + 1, z: h.z + 0.5 }, 0xf0a820, 6, 0.6, 0.8);
      }
      c.pollen = false; c.task = 'wander'; c.taskT = 10 + rnd() * 10;
    }
  }
}
// Breaking a Beehive or Bee Nest makes the bees angry.
export function blockBroken(x, y, z, id, ctx) {
  if (!L.isHome(id)) return;
  delete state.hives[hiveKey(x, y, z)];
  sceneRef = ctx.scene;
  // the bees come out beside the hive (not inside a solid block)
  const free = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]].find(([dx, dy, dz]) => !isSolid(x + dx, y + dy, z + dz)) || [0, 1, 0];
  for (let i = 0; i < L.BEES_ON_BREAK; i++) {
    const b = spawnCreature(ctx.scene, 'bee', { x: x + 0.5 + free[0] + (rnd() - 0.5) * 0.4, y: y + 0.3 + free[1], z: z + 0.5 + free[2] + (rnd() - 0.5) * 0.4 });
    b.angry = 25;
  }
  ctx.toast('🐝 The bees are angry!', 'Run! (Be gentle with hives next time.)');
}

// ---------- the update loop ----------
export function update(dt, ctx) {
  sceneRef = ctx.scene;
  tick(dt);
  if (!noteHooked) { M.onNote(heardNote); noteHooked = true; }
  updateParticles(dt);
  updateEggs(dt, ctx);
  updateTridents(dt, ctx);
  const dim = ctx.dim(), pl = ctx.player, ppos = pl.body.pos;
  if (dim !== 'overworld') { for (const c of crs) c.group.visible = false; kingdomHere = null; return; }
  for (let i = crs.length - 1; i >= 0; i--) {
    const c = crs[i];
    const d = dist2(c.pos, ppos);
    if (!c.rec.keep && !c.def.npc && d > DESPAWN_RANGE) { removeCreature(c); continue; }
    c.group.visible = true;
    if (d > LIVE_RANGE) continue;                                  // too far away to bother
    c.animT += dt;
    if (c.danceT > 0 && c.rec.kind !== 'allay') c.danceT = 0;
    think(c, dt, ctx);
    animate(c, dt);
  }
  kingdomTick(dt, ctx);
  homeT -= dt;
  spawnTick(dt, ppos, ctx);
}

// Legs, wings, tails and little bobs.
function animate(c, dt) {
  const u = c.group.userData, t = c.animT, kind = c.rec.kind;
  const moving = Math.min(1, c.speedNow / 2);
  for (const l of u.legs) l.g.rotation.x = Math.sin(t * 9 + l.phase * Math.PI) * 0.7 * moving;
  const air = c.def.fly;
  for (const w of u.wings) w.g.rotation.z = w.s * Math.sin(t * (kind === 'bee' ? 40 : 10)) * 0.7;
  const wag = c.def.water ? 8 : 5;
  for (const tl of u.tails) tl.rotation.y = Math.sin(t * wag) * (0.2 + 0.4 * moving);
  let bob = 0, tilt = 0, roll = 0;
  if (air) bob = Math.sin(t * 2) * 0.08;
  if (c.danceT > 0) { c.yaw += dt * 6; bob = Math.abs(Math.sin(t * 6)) * 0.25; }
  if (kind === 'sniffer' && c.sniffing > 0) tilt = 0.3;
  if (kind === 'axolotl' && c.rec.deadT > 0) roll = Math.PI;                        // playing dead: belly up
  if (kind === 'frog' && !c.onGround) tilt = -0.3;
  if (kind === 'bee' && c.task === 'pollinate') tilt = 0.5;
  c.group.position.set(c.pos.x, c.pos.y + bob, c.pos.z);
  if (c.speedNow > 0.3 && c.angry <= 0 && c.danceT <= 0 && kind !== 'mermaid_queen') c.yaw = Math.atan2(c.vel.x, c.vel.z);
  let diff = c.yaw - c.group.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  c.group.rotation.y += diff * Math.min(1, dt * 8);
  c.group.rotation.x = tilt;
  c.group.rotation.z = roll;
  if (kind === 'bee') for (const e of u.tagged.eyes || []) e.mat.color.setHex(c.angry > 0 ? 0xff2a2a : 0x111111);
  if (kind === 'bee' && c.pollen) for (const e of u.tagged.eyes || []) e.mat.color.setHex(0xffe14a);
  const hurt = c.hurtT > 0;
  if (hurt) c.hurtT -= dt;
  for (const mats of Object.values(u.tagged)) for (const m of mats) if (m.mat.emissive) m.mat.emissive.setHex(hurt ? 0x550000 : 0);
}

// ---------- spawning ----------
function countsNow() {
  const out = {};
  for (const c of crs) out[c.rec.kind] = (out[c.rec.kind] || 0) + 1;
  return out;
}
// Is there Moss near this spot (a lush cave)?
function mossNear(x, y, z) {
  for (let dx = -6; dx <= 6; dx += 2) for (let dz = -6; dz <= 6; dz += 2) for (let dy = -2; dy <= 4; dy += 2) if (getBlock(x + dx, y + dy, z + dz) === B.MOSS) return true;
  return false;
}
function waterNear(x, z) {
  for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, -3], [3, -3], [-3, 3]]) {
    if (getBlock(x + dx, SEA, z + dz) === B.WATER || getBlock(x + dx, SEA - 1, z + dz) === B.WATER) return true;
  }
  return false;
}
function flowersNear(x, z) {
  for (let i = 0; i < 14; i++) {
    const fx = x + Math.floor((rnd() - 0.5) * 14), fz = z + Math.floor((rnd() - 0.5) * 14);
    if (L.FLOWER_BLOCKS.includes(getBlock(fx, surfaceY(fx, fz), fz))) return true;
  }
  return false;
}

// What is at a random spot near the player, as the spawn tables want to know. Returns { c, x, y, z, sy } or null.
function sampleSpot(ppos, ctx) {
  const a = rnd() * 6.28, d = 14 + rnd() * 20;
  const x = Math.floor(ppos.x + Math.cos(a) * d), z = Math.floor(ppos.z + Math.sin(a) * d);
  const sy = surfaceY(x, z);
  if (sy < 1) return null;
  const biome = biomeAt(x, z), day = !ctx.night();
  if (rnd() < 0.35 && sy >= 12) {                                                // under the ground: pools in lush caves
    const y = 4 + Math.floor(rnd() * (sy - 8));
    if (getBlock(x, y, z) !== B.WATER || isSolid(x, y + 1, z) && getBlock(x, y + 1, z) !== B.WATER) return null;
    return { c: { biome, inWater: true, depth: 1, cave: true, lush: mossNear(x, y, z), day }, x, y, z };
  }
  if (sy < SEA) {                                                                // under water
    const depth = SEA - sy;
    const y = sy + 1 + Math.floor(rnd() * depth);
    if (getBlock(x, y, z) !== B.WATER) return null;
    return { c: { biome, inWater: true, depth, cave: false, lush: false, day }, x, y, z };
  }
  if (getBlock(x, sy + 1, z) !== B.AIR) return null;                            // not under trees
  const top = getBlock(x, sy, z);
  return { c: { biome, inWater: false, depth: 0, cave: false, lush: false, day,
    lowland: sy <= SEA + 2 && (top === B.GRASS || top === B.SAND), nearWater: waterNear(x, z), flowers: flowersNear(x, z),
    nearNest: false }, x, y: sy + 1, z, sy };
}

function spawnTick(dt, ppos, ctx) {
  spawnT -= dt;
  if (spawnT > 0) return;
  spawnT = 2;
  const wild = crs.filter(c => !c.rec.keep && !c.def.npc).length;
  if (wild >= 40) return;
  const s = sampleSpot(ppos, ctx);
  if (!s) return;
  if (!s.c.inWater && !s.c.cave && ![BIOME.OCEAN, BIOME.ICEBERGS, BIOME.CORAL].includes(s.c.biome) && s.c.day) {        // is a bee nest around? bees like those
    const home = findHome(s.x, s.y, s.z, 14, 12);
    if (home) { s.c.nearNest = true; s.home = home; }
  }
  const kind = L.pickCreature(s.c, countsNow(), rnd);
  if (!kind) return;
  const opts = {};
  if (kind === 'axolotl') opts.variant = L.axolotlVariant(rnd);
  if (kind === 'tropical') opts.variant = L.fishVariant(rnd);
  if (kind === 'frog') opts.variant = L.frogVariant(s.c.biome);
  const y = kind === 'allay' ? s.y + 2 : kind === 'bee' ? s.y + 2 : s.y + (KINDS[kind].water ? 0.1 : 0);
  const c = spawnCreature(ctx.scene, kind, { x: s.x + 0.5, y, z: s.z + 0.5 }, opts);
  if (kind === 'bee' && s.home) c.home = s.home;
}

// The Mermaid Kingdom: its people appear when you come near, and you can breathe in its water.
function kingdomTick(dt, ctx) {
  kingT -= dt;
  if (kingT > 0) return;
  kingT = 1;
  const p = ctx.player.body.pos;
  const k = mermaidKingdomWithin(p.x, p.z, L.KINGDOM.R + 40);
  kingdomHere = k && L.inKingdom(k.x, k.z, p.x, p.y, p.z) ? k : null;
  if (k && !kingdomFolk.has(`${k.x},${k.z}`) && dist2(p, k) < 60) {
    kingdomFolk.set(`${k.x},${k.z}`, true);
    L.kingdomPeople(k.x, k.z).forEach((f, i) => {
      const c = spawnCreature(ctx.scene, f.kind, f, { variant: i % 4 });
      c.homeX = f.x; c.homeZ = f.z; c.yaw = f.kind === 'mermaid_queen' ? Math.PI : rnd() * 6.28;
    });
  }
  for (const key of [...kingdomFolk.keys()]) {                                  // far away: they go home, and return later
    const [kx, kz] = key.split(',').map(Number);
    if (dist2(p, { x: kx, z: kz }) > 120) {
      kingdomFolk.delete(key);
      for (let i = crs.length - 1; i >= 0; i--) if (crs[i].def.npc && Math.hypot(crs[i].homeX - kx, crs[i].homeZ - kz) < 30) removeCreature(crs[i]);
    }
  }
}
// True while you are in the palace water: you can breathe there (air bubbles).
export const breathing = () => !!kingdomHere;

// ---------- Sniffer Eggs ----------
function addEgg(x, y, z, t = 0) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.6), new THREE.MeshLambertMaterial({ color: 0x5a7a4a })));
  for (const [dx, dy, dz] of [[0.31, 0.1, 0.1], [-0.31, -0.1, -0.15], [0.1, 0.2, 0.31], [-0.1, -0.2, -0.31]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshLambertMaterial({ color: 0xd86a4a }));
    s.position.set(dx, dy, dz);
    g.add(s);
  }
  g.position.set(x + 0.5, y + 0.4, z + 0.5);
  sceneRef.add(g);
  eggs.push({ x, y, z, t, mesh: g });
}
function updateEggs(dt, ctx) {
  for (let i = eggs.length - 1; i >= 0; i--) {
    const e = eggs[i];
    e.t += dt;
    e.mesh.rotation.z = Math.sin(e.t * 7) * 0.08 * Math.min(1, e.t / 10);
    if (e.t < L.EGG_HATCH) continue;
    sceneRef.remove(e.mesh);
    eggs.splice(i, 1);
    spawnCreature(ctx.scene, 'sniffer', { x: e.x + 0.5, y: e.y + 0.2, z: e.z + 0.5 }, { keep: true });
    puff({ x: e.x + 0.5, y: e.y + 0.6, z: e.z + 0.5 }, 0xffffff, 12, 0.8, 2);
    ctx.toast('🥚 A Sniffer hatched!', 'It sniffs and digs up ancient seeds from grass and dirt.');
  }
}

// ---------- the Trident ----------
const tridentGeo = (() => {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x2fb3a8 });
  const add = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); };
  add(0.08, 0.08, 1.4, 0, 0, 0); add(0.5, 0.08, 0.08, 0, 0, 0.7); add(0.08, 0.08, 0.3, 0.24, 0, 0.85); add(0.08, 0.08, 0.3, -0.24, 0, 0.85); add(0.08, 0.08, 0.35, 0, 0, 0.9);
  return g;
})();
function throwTrident(eye, dir, ctx) {
  const mesh = tridentGeo.clone();
  ctx.scene.add(mesh);
  tridents.push({ start: eye.clone().addScaledVector(dir, 0.6), dir: dir.clone(), t: 0, mesh, hit: new Set() });
}
function updateTridents(dt, ctx) {
  for (let i = tridents.length - 1; i >= 0; i--) {
    const tr = tridents[i];
    tr.t += dt;
    const f = L.tridentAt(tr.t);
    if (f.done) { ctx.scene.remove(tr.mesh); tridents.splice(i, 1); continue; }
    const pos = tr.start.clone().addScaledVector(tr.dir, f.d);
    if (f.back) pos.lerp(ctx.player.body.pos.clone().setY(ctx.player.body.pos.y + 1.2), 0.35 * (1 - f.d / L.TRIDENT_RANGE));
    tr.mesh.position.copy(pos);
    tr.mesh.lookAt(pos.clone().addScaledVector(tr.dir, f.back ? -1 : 1));
    tr.mesh.rotateZ(tr.t * 12);
    for (const m of hostilesWithin(pos, 1.6)) if (!tr.hit.has(m)) { tr.hit.add(m); hitMob(m, L.TRIDENT_DMG, tr.start); }
    for (const c of crs) {
      if (tr.hit.has(c) || !c.def.hurtable || Math.hypot(c.pos.x - pos.x, c.pos.y + c.height / 2 - pos.y, c.pos.z - pos.z) > 1.4) continue;
      tr.hit.add(c); hurtCreature(c, L.TRIDENT_DMG, tr.start, ctx);
    }
  }
}
let tridentCd = 0;

// ---------- clicking ----------
function rayBox(o, d, min, max, maxD) {
  let t0 = 0, t1 = maxD;
  const oa = [o.x, o.y, o.z], da = [d.x, d.y, d.z];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(da[k]) < 1e-9) { if (oa[k] < min[k] || oa[k] > max[k]) return null; continue; }
    let a = (min[k] - oa[k]) / da[k], b = (max[k] - oa[k]) / da[k];
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return null;
  }
  return t0;
}
function raycastCreatures(o, d, maxD) {
  let best = null;
  for (const c of crs) {
    if (!c.group.visible) continue;
    const w = Math.max(c.half, 0.5), top = Math.max(c.height * 1.2 + 0.1, 1.3);                  // a generous box: small ones are hard to aim at
    const t = rayBox(o, d, [c.pos.x - w, c.pos.y - 0.3, c.pos.z - w], [c.pos.x + w, c.pos.y + top, c.pos.z + w], maxD);
    if (t !== null && (!best || t < best.t)) best = { c, t };
  }
  return best;
}
// How far a ray goes before a solid block (plants like kelp do not count, so you can aim past them).
function solidDist(o, d, maxD) {
  for (let t = 0.1; t < maxD; t += 0.1) if (isSolid(Math.floor(o.x + d.x * t), Math.floor(o.y + d.y * t), Math.floor(o.z + d.z * t))) return t;
  return Infinity;
}
// The first water or lava along a ray, stopping at the first solid block: { type, x, y, z } or null.
function liquidAlong(o, d, maxD) {
  for (let t = 0.2; t < maxD; t += 0.08) {
    const x = Math.floor(o.x + d.x * t), y = Math.floor(o.y + d.y * t), z = Math.floor(o.z + d.z * t);
    const id = getBlock(x, y, z);
    if (id === B.WATER) return { type: 'water', x, y, z };
    if (id === B.LAVA) return { type: 'lava', x, y, z };
    if (isSolid(x, y, z)) return null;
  }
  return null;
}

// Right-click on a creature.
function interact(c, ctx) {
  const held = ctx.held(), id = held ? held.id : 0, rec = c.rec;
  if (L.isBucket(id)) {
    const r = L.bucketUse(id, { type: 'creature', kind: rec.kind, variant: rec.variant });
    if (r) {
      ctx.swapHeld(r.give);
      puff({ x: c.pos.x, y: c.pos.y + 0.3, z: c.pos.z }, 0x7ad0ff, 8, 0.5, 1.2);
      removeCreature(c);
      ctx.toast(`🪣 You caught ${/^[AEIOU]/.test(c.def.name) ? 'an' : 'a'} ${c.def.name}!`, 'Right click water with the bucket to let it go.');
      return true;
    }
  }
  switch (rec.kind) {
    case 'allay':
      if (id && id !== I.TRIDENT) {
        L.allayTake(rec, id);
        ctx.toast('💙 The allay likes it!', `It will fetch ${itemName(id)} lying nearby and bring it to you, or to a note block it hears.`);
      } else if (rec.item) {
        rec.item = 0; rec.carry = 0;
        ctx.toast('💙 The allay waits', 'It is not collecting anything now. Give it an item to start again.');
      } else ctx.toast('💙 Allay', 'Hold an item and right click: it will collect that item for you.');
      puff({ x: c.pos.x, y: c.pos.y + 1, z: c.pos.z }, 0x7ad0ff, 5, 0.5, 1);
      return true;
    case 'mermaid': {
      const pearls = L.mermaidGift(id);
      if (pearls && ctx.takeItem(id)) {
        for (let i = 0; i < pearls; i++) if (!ctx.addItem(I.PEARL)) M.spawnItem(I.PEARL, 1, c.pos.x, c.pos.y + 1, c.pos.z);
        ctx.toast(`🧜 "Thank you!" (+${pearls} Sea Pearl${pearls > 1 ? 's' : ''})`, 'Bring 10 pearls to the Mermaid Queen.');
        puff({ x: c.pos.x, y: c.pos.y + 1.3, z: c.pos.z }, 0xffffff, 8, 0.6, 1);
      } else ctx.toast('🧜 Mermaid', L.MERMAID_TALK[talkCount++ % L.MERMAID_TALK.length]);
      return true;
    }
    case 'mermaid_queen': {
      const a = L.queenAsk({ given: state.queenGiven }, ctx.countItem(I.PEARL));
      if (a.action === 'give') {
        for (let i = 0; i < a.take; i++) ctx.takeItem(I.PEARL);
        state.queenGiven = true;
        if (!ctx.addItem(a.give)) M.spawnItem(a.give, 1, ctx.player.body.pos.x, ctx.player.body.pos.y + 1, ctx.player.body.pos.z);
        puff({ x: c.pos.x, y: c.pos.y + 1.8, z: c.pos.z }, 0xffd24a, 14, 1, 1.5);
      }
      ctx.toast('👑 Mermaid Queen', a.msg);
      return true;
    }
    case 'sniffer': ctx.toast('👃 Sniffer', 'It sniffs the ground now and then and digs up ancient seeds. Plant them on grass or dirt!'); return true;
    case 'frog': ctx.toast('🐸 Frog', 'It eats small slimes.'); return true;
    case 'axolotl': ctx.toast('💗 Axolotl', 'Catch it with a Water Bucket. It fights sea monsters and plays dead when hurt.'); return true;
    default: return false;
  }
}

// Right-click: returns true when a creature, a bucket, a hive, a seed, an egg or the trident used the click.
// info: { eye, dir, blockT (distance to the block you look at, or Infinity), hit (that block or null) }.
export function use(info, ctx) {
  sceneRef = ctx.scene;
  const held = ctx.held(), id = held ? held.id : 0;
  const cr = raycastCreatures(info.eye, info.dir, REACH);
  if (cr && cr.t <= solidDist(info.eye, info.dir, REACH) && interact(cr.c, ctx)) return true;
  if (info.hit) {                                                                  // hives, seeds, eggs
    const bid = getBlock(info.hit.x, info.hit.y, info.hit.z);
    if (L.isHome(bid) && !L.isBucket(id)) return useHive(info.hit, id, ctx);
    if (L.seedBlock(id) && plantSeed(info.hit, id, ctx)) return true;
    if (id === I.SNIFFER_EGG && info.hit.ny === 1) return placeEgg(info.hit, ctx);
  }
  if (L.isBucket(id)) return useBucket(id, info, ctx);
  if (id === I.TRIDENT && info.blockT > 2.5) {
    if (tridentCd > 0) return true;
    tridentCd = L.TRIDENT_COOLDOWN;
    throwTrident(info.eye, info.dir, ctx);
    return true;
  }
  return false;
}

function useBucket(id, info, ctx) {
  const dir = info.dir, eye = info.eye;
  let target, spot = null;
  if (id === I.BUCKET) {
    const liq = liquidAlong(eye, dir, Math.min(REACH + 1, info.blockT + 0.2));
    if (!liq) return false;
    target = liq; spot = liq;
  } else if (info.hit) {
    spot = { x: info.hit.x + info.hit.nx, y: info.hit.y + info.hit.ny, z: info.hit.z + info.hit.nz };
    const cur = getBlock(spot.x, spot.y, spot.z);
    if (spot.y < 1 || spot.y >= H || (cur !== 0 && cur !== B.WATER && cur !== B.LAVA && cur !== B.KELP)) return false;
    target = { type: 'place' };
  } else return false;
  const r = L.bucketUse(id, target);
  if (!r) return false;
  if (r.action === 'scoop') {
    ctx.setBlock(spot.x, spot.y, spot.z, 0);
    ctx.swapHeld(r.give);
    return true;
  }
  if (ctx.dim() !== 'overworld' && r.block === B.WATER) {                             // water dries up in the Nether and the End
    ctx.swapHeld(r.give);
    puff({ x: spot.x + 0.5, y: spot.y + 0.5, z: spot.z + 0.5 }, 0xffffff, 8, 0.8, 1.5);
    ctx.toast('💨 The water dried up', 'Water can only stay in the Overworld.');
    return true;
  }
  ctx.setBlock(spot.x, spot.y, spot.z, r.block);
  ctx.swapHeld(r.give);
  if (r.action === 'release') {
    const opts = { keep: true, variant: r.variant };
    spawnCreature(ctx.scene, r.kind, { x: spot.x + 0.5, y: spot.y + 0.3, z: spot.z + 0.5 }, opts);
    ctx.toast(`🪣 ${KINDS[r.kind].name} let go`, 'It swims away.');
  }
  return true;
}

function useHive(hit, id, ctx) {
  const k = hiveKey(hit.x, hit.y, hit.z);
  const r = L.harvestHive(state.hives[k], id);
  if (!r.ok) { ctx.toast('🍯 Beehive', r.msg); return true; }
  if (r.bottle) ctx.consume();
  state.hives[k] = 0;
  for (const g of r.give) if (!ctx.addItem(g)) M.spawnItem(g, 1, hit.x + 0.5, hit.y + 1.2, hit.z + 0.5);
  puff({ x: hit.x + 0.5, y: hit.y + 1, z: hit.z + 0.5 }, 0xf0a820, 8, 0.8, 1);
  ctx.toast('🍯 Honey!', r.msg);
  return true;
}

function plantSeed(hit, id, ctx) {
  if (hit.ny !== 1) return false;
  const below = getBlock(hit.x, hit.y, hit.z);
  if (!L.canSniffOn(below) || getBlock(hit.x, hit.y + 1, hit.z) !== 0) return false;
  ctx.setBlock(hit.x, hit.y + 1, hit.z, L.seedBlock(id));
  ctx.consume();
  puff({ x: hit.x + 0.5, y: hit.y + 1.3, z: hit.z + 0.5 }, 0xffd24a, 6, 0.5, 1);
  ctx.toast('🌸 Planted!', `A ${id === I.TORCHFLOWER_SEEDS ? 'Torchflower' : 'Pitcher Plant'} grows right away. Bees like it.`);
  return true;
}

function placeEgg(hit, ctx) {
  const x = hit.x + hit.nx, y = hit.y + 1, z = hit.z + hit.nz;
  if (getBlock(x, y, z) !== 0) return false;
  ctx.consume();
  addEgg(x, y, z);
  ctx.toast('🥚 Sniffer Egg', `It hatches in ${L.EGG_HATCH} seconds. Stay close!`);
  return true;
}

// Hit a creature with the left button. Fish, frogs, tadpoles, axolotls and bees can be hurt; the rest are friends.
function hurtCreature(c, dmg, from, ctx) {
  const rec = c.rec;
  c.hurtT = 0.25;
  const dx = c.pos.x - from.x, dz = c.pos.z - from.z, l = Math.hypot(dx, dz) || 1;
  c.vel.x += dx / l * 3; c.vel.z += dz / l * 3;
  if (rec.kind === 'bee') c.angry = Math.max(c.angry, 10);
  if (rec.kind === 'axolotl') {
    const r = L.hurtAxolotl(rec, dmg);
    if (r.playDead) ctx.toast('💗 The axolotl plays dead!', 'It heals itself. Leave it alone.');
    if (!r.dead) return;
  } else { rec.hp -= dmg; if (rec.hp > 0) return; }
  puff({ x: c.pos.x, y: c.pos.y + c.height / 2, z: c.pos.z }, 0xffffff, 6, 0.5, 1);
  if (L.FISH_KINDS.includes(rec.kind)) ctx.addItem(I.RAW_FISH);
  removeCreature(c);
}
export function leftClick(info, ctx) {
  sceneRef = ctx.scene;
  const cr = raycastCreatures(info.eye, info.dir, REACH);
  if (!cr || cr.t > solidDist(info.eye, info.dir, REACH)) return false;
  if (!cr.c.def.hurtable) { ctx.toast(cr.c.def.name, 'It is friendly. Right click to talk to it.'); return true; }
  if (cr.c.hitCd > 0) return true;
  cr.c.hitCd = 0.35;
  hurtCreature(cr.c, ctx.attackDamage(), info.eye, ctx);
  return true;
}
for (const k of ['cod', 'salmon', 'tropical', 'axolotl', 'tadpole', 'frog', 'bee']) KINDS[k].hurtable = true;

// Cool-downs that run even when nothing else does.
export function tick(dt) { tridentCd = Math.max(0, tridentCd - dt); }

// ---------- saving ----------
export function exportState() {
  const keep = crs.filter(c => L.saveWorthy(c.rec) && c.angry <= 0);
  return {
    list: keep.slice(0, 40).map(c => L.packCreature(c.rec, c.pos, c.yaw)),
    eggs: eggs.map(e => [e.x, e.y, e.z, Math.round(e.t)]),
    hives: { ...state.hives },
    queen: !!state.queenGiven,
  };
}
export function clear(scene) {
  for (const c of crs) scene.remove(c.group);
  crs.length = 0;
  for (const e of eggs) scene.remove(e.mesh);
  eggs.length = 0;
  for (const q of parts3) scene.remove(q.mesh);
  parts3.length = 0;
  for (const t of tridents) scene.remove(t.mesh);
  tridents.length = 0;
  state = L.newState();
  kingdomFolk.clear();
  kingdomHere = null;
  notes.length = 0;
  sceneRef = scene;
}
export function importState(scene, data) {
  clear(scene);
  if (!data || typeof data !== 'object') return;
  for (const o of (Array.isArray(data.list) ? data.list : []).slice(0, 60)) {
    const u = L.unpackCreature(o);
    if (u) addCreature(u.rec, u.pos.x, u.pos.y, u.pos.z, u.yaw);
  }
  for (const e of Array.isArray(data.eggs) ? data.eggs : []) if (e.length === 4 && e.every(Number.isFinite)) addEgg(e[0], e[1], e[2], e[3]);
  if (data.hives && typeof data.hives === 'object') {
    for (const [k, v] of Object.entries(data.hives)) if (/^-?\d+,-?\d+,-?\d+$/.test(k) && Number.isFinite(v)) state.hives[k] = Math.max(0, Math.min(L.HIVE_MAX, v));
  }
  state.queenGiven = !!data.queen;
}

// ---------- commands ----------
const VARIANT_WORDS = { pink: 0, blue: 1, gold: 2, cyan: 3, temperate: 0, cold: 1, warm: 2 };
// /summon <creature> [colour]: for fish, axolotls (pink blue gold cyan) and frogs (temperate cold warm).
export function summon(scene, kind, pos, word) {
  const variant = word && VARIANT_WORDS[word] !== undefined ? VARIANT_WORDS[word] : kind === 'axolotl' ? L.axolotlVariant(rnd) : kind === 'frog' ? 0 : L.fishVariant(rnd);
  const c = spawnCreature(scene, kind, pos, { variant, keep: !KINDS[kind].npc });
  if (kind === 'mermaid') c.homeX = pos.x, c.homeZ = pos.z;
  return c;
}
// /creature grow | honey | list   (cheats, to try things out)
export function command(sub, ctx) {
  const pos = ctx.player.body.pos;
  if (sub === 'list') {
    const n = countsNow();
    return [`${crs.length} creatures: ` + (Object.entries(n).map(([k, v]) => `${KINDS[k].name} x${v}`).join(', ') || 'none') + `. Eggs: ${eggs.length}.`];
  }
  if (sub === 'grow') {
    let n = 0;
    for (const c of crs) if (c.rec.kind === 'tadpole') { c.rec.age = L.TADPOLE_GROW - 1; n++; }
    for (const e of eggs) { e.t = L.EGG_HATCH - 1; n++; }
    return [`${n} tadpoles and eggs are about to grow up`];
  }
  if (sub === 'honey') {
    let n = 0;
    for (let dx = -6; dx <= 6; dx++) for (let dy = -6; dy <= 6; dy++) for (let dz = -6; dz <= 6; dz++) {
      const x = Math.floor(pos.x) + dx, y = Math.floor(pos.y) + dy, z = Math.floor(pos.z) + dz;
      if (L.isHome(getBlock(x, y, z))) { state.hives[hiveKey(x, y, z)] = L.HIVE_MAX; n++; }
    }
    return [`${n} hives are full of honey`];
  }
  return ['Usage: /creature grow | honey | list'];
}
export const KEYS = L.CREATURE_KEYS;
export const creatureCount = () => crs.length;
export const queenGiven = () => !!state.queenGiven;
// For tests and tools: the creatures that exist.
export const allCreatures = () => crs;
