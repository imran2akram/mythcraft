// Mythcraft creatures (section F) that live in their own list: Rainbow Fish, Giant Turtle (with an island on its back),
// Moon Dolphins, Sand Worms, Lava Snakes, Flower Fairies, Ice Penguins, the Treasure Goblin, the Mimic Chest, Shadow Cats,
// Sky Jellyfish, Mushroom People, Honey Bears and Crystal Golems. (Fire Fox, Cloud Whale, Mini Dragons, Robot Dog, Star Deer and
// Baby Yeti are pets: mythpets.js.) main.js calls the functions at the bottom. Rules, spawn tables and saves are in mythlogic.js,
// models in mythmodels.js.
import * as THREE from 'three';
import { getBlock, isSolid, moveBody, surfaceY, SEA, H, biomeAt, locateSkyKingdom } from './world.js';
import { B } from './blocks.js';
import { itemName } from './items.js';
import * as L from './mythlogic.js';
import { modelParts } from './mythmodels.js';

const { KINDS } = L;
const GRAVITY = 26, REACH = 4.5, LIVE_RANGE = 64, DESPAWN_RANGE = 96;
const rnd = Math.random;
const SEE = { shadow_cat: 0.2, sky_jellyfish: 0.6 };              // creatures that are see-through (opacity)

const mcs = [];                         // every Mythcraft creature in the world
const bits = [];                        // little particles
let sceneRef = null, spawnT = 2, lastDim = null, skyNear = null;

// ---------- models ----------
function buildModel(rec) {
  const kind = rec.kind, group = new THREE.Group(), u = group.userData;
  u.legs = []; u.wings = []; u.tails = []; u.flips = []; u.segs = []; u.tents = []; u.seeMats = []; u.tagged = {};
  const see = SEE[kind];
  let lidG = null;
  if (kind === 'mimic') { lidG = new THREE.Group(); lidG.position.set(0, 0.5, -0.35); group.add(lidG); u.lid = lidG; }
  for (const [w, h, d, x, y, z, color, tag] of modelParts(kind, rec.variant)) {
    const wing = tag === 'wl' || tag === 'wr';
    const clear = wing || (see !== undefined && tag !== 'eyes');
    const mat = new THREE.MeshLambertMaterial({ color, transparent: clear, opacity: wing ? 0.6 : clear ? see : 1, depthWrite: !clear });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    let holder = mesh;
    if (tag === 'leg') {                                  // a leg swings from its top
      holder = new THREE.Group();
      holder.position.set(x, y + h / 2, z);
      mesh.position.set(0, -h / 2, 0);
      holder.add(mesh);
      u.legs.push({ g: holder, phase: (x > 0 ? 1 : 0) + (z > 0 ? 1 : 0) });
    } else if (wing) {                                    // a wing flaps from its inner edge
      holder = new THREE.Group();
      const s = Math.sign(x);
      holder.position.set(x - s * w / 2, y, z);
      mesh.position.set(s * w / 2, 0, 0);
      holder.add(mesh);
      u.wings.push({ g: holder, s });
    } else if (lidG && (tag === 'lid' || tag === 'lidt')) {   // the mimic's lid and upper teeth turn about the hinge
      mesh.position.set(x, y - 0.5, z + 0.35);
      lidG.add(mesh);
      holder = null;
    } else {
      mesh.position.set(x, y, z);
      if (tag === 'tail') u.tails.push(mesh);
      if (tag === 'flip') u.flips.push({ m: mesh, s: Math.sign(x) || 1 });
      if (tag === 'seg') u.segs.push({ m: mesh, bx: x, i: u.segs.length });
      if (tag === 'tent') u.tents.push({ m: mesh, i: u.tents.length });
    }
    if (clear) u.seeMats.push({ mat, eyes: false });
    if (tag) (u.tagged[tag] = u.tagged[tag] || []).push({ node: holder || mesh });
    if (holder) group.add(holder);
  }
  if (kind === 'giant_turtle') group.add(islandMesh());
  return group;
}
// The little island on the turtle's back: just a mesh of coloured boxes that rides along (not world blocks).
const islandGeo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
const islandMats = new Map();
function islandMesh() {
  const g = new THREE.Group();
  for (const [x, y, z, color] of L.ISLAND) {
    if (!islandMats.has(color)) islandMats.set(color, new THREE.MeshLambertMaterial({ color }));
    const m = new THREE.Mesh(islandGeo, islandMats.get(color));
    m.position.set(x * 0.8, y * 0.8 + 0.4, z * 0.8);
    g.add(m);
  }
  g.position.y = 1.5;
  return g;
}

// ---------- making creatures ----------
function addMyth(rec, x, y, z, yaw = 0) {
  const def = KINDS[rec.kind];
  const group = buildModel(rec);
  sceneRef.add(group);
  group.position.set(x, y, z);
  const c = {
    rec, def, group, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), half: def.w / 2, height: def.h,
    onGround: false, bumpX: false, bumpZ: false, yaw, animT: rnd() * 10, speedNow: 0, wanderT: 0, wx: 0, wz: 0, wy: 0, hopT: 0,
    hurtT: 0, hitCd: 0, giftT: 0, atkCd: 0, angry: 0, fleeT: 0, homeX: x, homeY: y, homeZ: z, life: 0, open: 0, awake: false,
    worm: L.newWorm(), bend: 0, bendT: 0, runT: 0, slideT: 0, slideCd: 3 + rnd() * 5, alpha: 1, voidT: 0,
  };
  mcs.push(c);
  return c;
}
function removeMyth(c) {
  sceneRef.remove(c.group);
  const i = mcs.indexOf(c);
  if (i >= 0) mcs.splice(i, 1);
}
export function spawnMyth(scene, kind, pos, opts = {}) {
  sceneRef = scene;
  return addMyth(L.newMyth(kind, opts), pos.x, pos.y, pos.z, rnd() * 6.28);
}

// ---------- particles ----------
const cube = new THREE.BoxGeometry(1, 1, 1);
function puff(pos, color, n = 6, spread = 0.5, up = 1.2, size = 0.12, life = 0.8) {
  for (let i = 0; i < n; i++) {
    const mesh = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color, transparent: true }));
    mesh.scale.setScalar(size);
    mesh.position.set(pos.x + (rnd() - 0.5) * spread, pos.y + rnd() * 0.3, pos.z + (rnd() - 0.5) * spread);
    sceneRef.add(mesh);
    bits.push({ mesh, vx: (rnd() - 0.5) * spread * 2, vy: up * (0.5 + rnd() * 0.7), vz: (rnd() - 0.5) * spread * 2, t: life * (0.6 + rnd() * 0.6), life });
  }
}
function updateParticles(dt) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const q = bits[i];
    q.t -= dt;
    if (q.t <= 0) { sceneRef.remove(q.mesh); q.mesh.material.dispose(); bits.splice(i, 1); continue; }
    q.vy -= 3 * dt;
    q.mesh.position.x += q.vx * dt; q.mesh.position.y += q.vy * dt; q.mesh.position.z += q.vz * dt;
    q.mesh.material.opacity = Math.min(1, q.t / q.life * 1.5);
  }
}

// ---------- movement ----------
const blockAt = (x, y, z) => getBlock(Math.floor(x), Math.floor(y), Math.floor(z));
const waterAt = (x, y, z) => blockAt(x, y, z) === B.WATER;
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function swimStep(c, dt, wx, wy, wz, speed) {
  const k = Math.min(1, 4 * dt);
  c.vel.x += (wx * speed - c.vel.x) * k; c.vel.y += (wy * speed - c.vel.y) * k; c.vel.z += (wz * speed - c.vel.z) * k;
  if (!waterAt(c.pos.x, c.pos.y + c.height * 0.5, c.pos.z)) c.vel.y = Math.max(c.vel.y - GRAVITY * dt, -20);     // out of water: it just sits there
  moveBody(c, dt);
  c.speedNow = Math.hypot(c.vel.x, c.vel.z);
}
function aquaAI(c, dt) {                                    // wander about in the water, turn round at the shore and the floor
  c.wanderT -= dt;
  if (c.wanderT <= 0) {
    c.wanderT = 1.5 + rnd() * 3;
    const a = rnd() * 6.28, rest = rnd() < 0.25;
    c.wx = rest ? 0 : Math.cos(a); c.wz = rest ? 0 : Math.sin(a); c.wy = rest ? 0 : (rnd() - 0.5) * 0.6;
  }
  const ax = c.pos.x + c.wx * 0.9, az = c.pos.z + c.wz * 0.9, ay = c.pos.y + c.height * 0.5 + c.wy * 0.9;
  if (!waterAt(ax, ay, az) || isSolid(Math.floor(ax), Math.floor(ay), Math.floor(az))) { c.wx = -c.wx; c.wz = -c.wz; c.wy = -c.wy * 0.5; c.wanderT = Math.min(c.wanderT, 1); }
  if (!waterAt(c.pos.x, c.pos.y + c.height + 0.4, c.pos.z) && c.wy > 0) c.wy = -0.2;
  swimStep(c, dt, c.wx, c.wy, c.wz, c.def.speed);
}
// Walk-and-fall physics. (wx, wz) is the wanted direction; `hop` makes it move in little jumps.
function landStep(c, dt, wx, wz, speed, hop) {
  if (hop) {
    if (c.onGround) {
      c.vel.x = c.vel.z = 0;
      c.hopT -= dt;
      if ((wx || wz) && c.hopT <= 0) { c.hopT = 0.45 + rnd() * 0.3; c.vel.y = 6.5; c.hopVx = wx * speed; c.hopVz = wz * speed; }
    } else { c.vel.x = c.hopVx || 0; c.vel.z = c.hopVz || 0; }
  } else {
    const k = Math.min(1, 10 * dt);
    c.vel.x += (wx * speed - c.vel.x) * k; c.vel.z += (wz * speed - c.vel.z) * k;
  }
  c.vel.y = Math.max(c.vel.y - GRAVITY * dt, -30);
  if (waterAt(c.pos.x, c.pos.y + c.height * 0.5, c.pos.z)) c.vel.y = Math.max(c.vel.y, 2.2);
  moveBody(c, dt);
  if (c.onGround && c.vel.y < 0) c.vel.y = 0;
  if (c.onGround && (c.bumpX || c.bumpZ) && (wx || wz) && !hop) c.vel.y = 7.5;                    // hop up steps
  c.speedNow = Math.hypot(c.vel.x, c.vel.z);
}
function flyStep(c, dt, wx, wz, vy, speed, vspeed) {
  const k = Math.min(1, 5 * dt);
  c.vel.x += (wx * speed - c.vel.x) * k; c.vel.z += (wz * speed - c.vel.z) * k; c.vel.y += (vy * vspeed - c.vel.y) * k;
  moveBody(c, dt);
  c.speedNow = Math.hypot(c.vel.x, c.vel.z);
  if (c.bumpX || c.bumpZ) { c.wx = -c.wx; c.wz = -c.wz; c.wanderT = Math.min(c.wanderT, 0.5); }
}
function wander(c, dt, speed, hop, leash = 0) {
  c.wanderT -= dt;
  if (c.wanderT <= 0) {
    c.wanderT = 1.5 + rnd() * 3;
    const a = rnd() * 6.28;
    c.wx = rnd() < 0.4 ? 0 : Math.cos(a); c.wz = c.wx ? Math.sin(a) : 0;
    if (leash && Math.hypot(c.pos.x - c.homeX, c.pos.z - c.homeZ) > leash) { const hx = c.homeX - c.pos.x, hz = c.homeZ - c.pos.z, l = Math.hypot(hx, hz) || 1; c.wx = hx / l; c.wz = hz / l; }
  }
  if (waterAt(c.pos.x + c.wx * 1.2, c.pos.y, c.pos.z + c.wz * 1.2) && !waterAt(c.pos.x, c.pos.y, c.pos.z)) { c.wx = -c.wx; c.wz = -c.wz; }   // stay out of lakes
  landStep(c, dt, c.wx, c.wz, speed, hop);
}
// The top of the water or lava near (x, y, z), or null.
function topOf(id, x, y, z) {
  const bx = Math.floor(x), bz = Math.floor(z);
  for (let by = Math.floor(y) + 2; by >= Math.floor(y) - 3; by--) if (getBlock(bx, by, bz) === id && getBlock(bx, by + 1, bz) !== id) return by + 0.85;
  return null;
}

// ---------- AI ----------
function think(c, dt, ctx, hd, night) {
  const p = ctx.player.body.pos, kind = c.rec.kind, hurtless = ctx.peaceful();
  c.hitCd = Math.max(0, c.hitCd - dt); c.giftT = Math.max(0, c.giftT - dt); c.atkCd = Math.max(0, c.atkCd - dt);
  c.fleeT = Math.max(0, c.fleeT - dt); c.angry = Math.max(0, c.angry - dt);
  const dx = p.x - c.pos.x, dz = p.z - c.pos.z, tx = hd > 0.01 ? dx / hd : 0, tz = hd > 0.01 ? dz / hd : 0;
  switch (kind) {
    case 'rainbow_fish': aquaAI(c, dt); break;
    case 'giant_turtle': turtleAI(c, dt); break;
    case 'moon_dolphin': dolphinAI(c, dt); break;
    case 'sand_worm': wormAI(c, dt, hd, tx, tz, ctx, hurtless); break;
    case 'lava_snake': snakeAI(c, dt, hd, tx, tz, ctx, hurtless); break;
    case 'flower_fairy': fairyAI(c, dt); break;
    case 'ice_penguin': penguinAI(c, dt, tx, tz); break;
    case 'treasure_goblin': goblinAI(c, dt, hd, p, ctx); break;
    case 'mimic': mimicAI(c, dt, hd, tx, tz, ctx, hurtless); break;
    case 'shadow_cat': catAI(c, dt, hd, tx, tz, night); break;
    case 'sky_jellyfish': jellyAI(c, dt); break;
    case 'mushroom_person': case 'honey_bear': friendAI(c, dt, hd, tx, tz); break;
    case 'crystal_golem': golemAI(c, dt, hd, tx, tz, ctx, hurtless); break;
    default: landStep(c, dt, 0, 0, 0, false);
  }
  if (c.pos.y < -20) { if (c.rec.keep) c.pos.set(p.x, p.y + 2, p.z); else c.voidT = 99; }
}

// The Giant Turtle paddles slowly at the top of deep water, with the island riding on its shell.
function turtleAI(c, dt) {
  c.wanderT -= dt;
  const deep = (x, z) => waterAt(x, SEA - 1, z) && waterAt(x, SEA - 3, z);
  if (c.wanderT <= 0) { c.wanderT = 4 + rnd() * 6; const a = rnd() * 6.28; c.wx = Math.cos(a); c.wz = Math.sin(a); }
  const ax = c.pos.x + c.wx * 3, az = c.pos.z + c.wz * 3;
  if (!deep(ax, az)) { c.wx = -c.wx; c.wz = -c.wz; c.wanderT = Math.min(c.wanderT, 2); }
  const top = topOf(B.WATER, c.pos.x, SEA - 1, c.pos.z);
  const ty = (top === null ? SEA : top + 0.15) - 0.6;
  const k = Math.min(1, 3 * dt);
  c.vel.x += (c.wx * c.def.speed - c.vel.x) * k; c.vel.z += (c.wz * c.def.speed - c.vel.z) * k;
  c.vel.y = top === null ? Math.max(c.vel.y - GRAVITY * dt, -20) : (ty - c.pos.y) * 2;
  moveBody(c, dt);
  c.speedNow = Math.hypot(c.vel.x, c.vel.z);
}
// Moon Dolphins glide over the grey ground in long, low-gravity leaps.
function dolphinAI(c, dt) {
  c.wanderT -= dt;
  if (c.wanderT <= 0) { c.wanderT = 2 + rnd() * 4; const a = rnd() * 6.28; c.wx = Math.cos(a); c.wz = Math.sin(a); }
  const ground = surfaceY(Math.floor(c.pos.x), Math.floor(c.pos.z));
  let vy = Math.sin(c.animT * 1.3) * 0.9;
  if (c.pos.y < ground + 2) vy = 1; else if (c.pos.y > ground + 9) vy = -1;
  flyStep(c, dt, c.wx, c.wz, vy, c.def.speed, 4);
}
// The Sand Worm: a ripple of sand under the surface, which pops up to bite and then sinks again.
function wormAI(c, dt, hd, tx, tz, ctx, hurtless) {
  const w = c.worm;
  if (w.mode === 'hidden' && hd < L.WORM.notice && !hurtless) {                       // creep towards you under the sand
    const nx = c.pos.x + tx * c.def.speed * dt, nz = c.pos.z + tz * c.def.speed * dt;
    const top = blockAt(nx, surfaceY(Math.floor(nx), Math.floor(nz)), nz);
    if (top === B.SAND || top === B.SANDSTONE) { c.pos.x = nx; c.pos.z = nz; }
    c.speedNow = c.def.speed;
  } else c.speedNow = 0;
  if (w.mode === 'hidden' || w.mode === 'rising') c.pos.y = surfaceY(Math.floor(c.pos.x), Math.floor(c.pos.z)) + 1;
  c.yaw = Math.atan2(tx, tz);
  if (w.mode === 'hidden') { c.rippleT = (c.rippleT || 0) - dt; if (c.rippleT <= 0) { c.rippleT = 0.35; puff({ x: c.pos.x, y: c.pos.y - 0.4, z: c.pos.z }, 0xe0c880, 2, 0.5, 0.5, 0.14, 0.7); } }
  const before = w.mode;
  if (L.wormTick(w, dt, hd, hurtless) === 'bite') { ctx.hurt(L.WORM.bite, c.pos); puff({ x: c.pos.x, y: c.pos.y + 2.5, z: c.pos.z }, 0xe0c880, 6, 1, 1.5); }
  if (before === 'hidden' && w.mode === 'rising') ctx.toast('🏜️ Sand Worm!', 'Something burst out of the sand. Step back!');
  if (before !== 'rising' && w.mode === 'rising') puff({ x: c.pos.x, y: c.pos.y, z: c.pos.z }, 0xe0c880, 12, 1.6, 2.5, 0.2, 1);
}
// The Lava Snake swims in Nether lava, follows you along the shore and bites if you stand close to it.
function snakeAI(c, dt, hd, tx, tz, ctx, hurtless) {
  const top = topOf(B.LAVA, c.pos.x, c.pos.y, c.pos.z);
  if (top === null) { wander(c, dt, c.def.speed * 0.5, false); return; }              // not in lava: it just wriggles about
  c.wanderT -= dt;
  const chase = hd < 16 && !hurtless;
  if (c.wanderT <= 0) { c.wanderT = 1.5 + rnd() * 2.5; const a = rnd() * 6.28; c.wx = Math.cos(a); c.wz = Math.sin(a); }
  let wx = chase ? tx : c.wx, wz = chase ? tz : c.wz;
  if (chase && hd < 2.2) { wx = 0; wz = 0; }
  const ahead = topOf(B.LAVA, c.pos.x + wx * 1.2, c.pos.y, c.pos.z + wz * 1.2);
  if (ahead === null) { wx = -wx; wz = -wz; c.wx = -c.wx; c.wz = -c.wz; if (chase) { wx = 0; wz = 0; } }   // the shore: stop or turn round
  const k = Math.min(1, 5 * dt);
  c.vel.x += (wx * c.def.speed - c.vel.x) * k; c.vel.z += (wz * c.def.speed - c.vel.z) * k;
  c.vel.y = (top - 0.3 - c.pos.y) * 4;
  moveBody(c, dt);
  c.speedNow = Math.hypot(c.vel.x, c.vel.z);
  if (chase && hd < 3 && Math.abs(c.pos.y - ctx.player.body.pos.y) < 3 && c.atkCd <= 0) { c.atkCd = 1.6; c.rear = 0.5; ctx.hurt(3, c.pos); }
  c.rear = Math.max(0, (c.rear || 0) - dt);
}
// Flower Fairies flit about near the ground, low over the flowers.
function fairyAI(c, dt) {
  c.wanderT -= dt;
  if (c.wanderT <= 0) {
    c.wanderT = 0.8 + rnd() * 1.6; const a = rnd() * 6.28;
    c.wx = Math.cos(a); c.wz = Math.sin(a);
    if (Math.hypot(c.pos.x - c.homeX, c.pos.z - c.homeZ) > 8) { const hx = c.homeX - c.pos.x, hz = c.homeZ - c.pos.z, l = Math.hypot(hx, hz) || 1; c.wx = hx / l; c.wz = hz / l; }
  }
  const ground = surfaceY(Math.floor(c.pos.x), Math.floor(c.pos.z));
  const vy = c.pos.y < ground + 1.2 ? 1 : c.pos.y > ground + 3.5 ? -1 : Math.sin(c.animT * 2) * 0.3;
  flyStep(c, dt, c.wx * 0.6, c.wz * 0.6, vy, c.def.speed, 2);
  c.sparkT = (c.sparkT || 0) - dt;
  if (c.sparkT <= 0) { c.sparkT = 0.4; puff(c.pos, [0xffb8e0, 0xfff0a0, 0xb8e8ff][c.rec.variant % 3], 1, 0.2, 0.2, 0.06, 0.8); }
}
// Ice Penguins waddle about and now and then slide along on their bellies.
function penguinAI(c, dt, tx, tz) {
  if (c.fleeT > 0) { landStep(c, dt, -tx, -tz, c.def.speed * 2, false); return; }
  c.slideCd -= dt;
  if (c.slideT > 0) { c.slideT -= dt; landStep(c, dt, c.wx, c.wz, c.def.speed * 3, false); return; }
  if (c.slideCd <= 0 && (c.wx || c.wz)) { c.slideCd = 6 + rnd() * 8; c.slideT = 1.4; }
  wander(c, dt, c.def.speed * 0.6, false);
}
// The Treasure Goblin runs from you in zig-zags, stopping to catch its breath now and then, and vanishes if you take too long.
function goblinAI(c, dt, hd, p, ctx) {
  c.life += dt;
  if (!c.rec.keep && c.life > L.GOBLIN.stay) { puff(c.pos, 0xffe14a, 14, 1, 2); ctx.toast('💨 The Treasure Goblin got away!', 'Maybe next time.'); c.voidT = 99; return; }
  if (hd < L.GOBLIN.fear) {
    c.bendT -= dt; c.runT -= dt;
    if (c.bendT <= 0) { c.bendT = 0.5 + rnd() * 0.6; c.bend = (rnd() - 0.5) * 1.4; }
    if (c.runT < -0.9) c.runT = 2.2;                                      // run for 2.2 seconds, then rest for 0.9
    const rest = c.runT <= 0;
    const f = L.fleeDir(c.pos, p, c.bend);
    const wx = rest ? 0 : f.x, wz = rest ? 0 : f.z;
    if (waterAt(c.pos.x + wx * 1.5, c.pos.y, c.pos.z + wz * 1.5)) c.bend += 1.6;       // not into the water
    landStep(c, dt, wx, wz, c.def.speed, false);
    if (c.onGround && (c.bumpX || c.bumpZ) && !rest) c.vel.y = 8.5;
    c.sparkT = (c.sparkT || 0) - dt;
    if (c.sparkT <= 0) { c.sparkT = 0.3; puff(c.pos, 0xffe14a, 1, 0.3, 0.5, 0.07, 0.6); }
  } else wander(c, dt, 1.2, false);
}
// The Mimic Chest sits like a chest until you open it (or hit it): then it bites and hops after you.
function mimicAI(c, dt, hd, tx, tz, ctx, hurtless) {
  if (!c.awake) { c.open = Math.max(0, c.open - dt * 3); landStep(c, dt, 0, 0, 0, false); return; }
  c.open = Math.min(1, c.open + dt * 4);
  if (hd > 24) { c.awake = false; c.rec.hp = c.def.hp; return; }                     // you ran away: it goes back to sleep
  c.yaw = Math.atan2(tx, tz);
  landStep(c, dt, hd > 1.3 ? tx : 0, hd > 1.3 ? tz : 0, c.def.speed, true);
  if (hd < 1.9 && Math.abs(c.pos.y - ctx.player.body.pos.y) < 2.2 && c.atkCd <= 0) { c.atkCd = L.MIMIC.biteEvery; if (!hurtless) ctx.hurt(L.MIMIC.chompBite, c.pos); }
}
// The Shadow Cat keeps a little way off, fades away in the daytime and is hard to see at night.
function catAI(c, dt, hd, tx, tz, night) {
  if (!night && !c.rec.keep) { c.dayT = (c.dayT || 0) + dt; if (c.dayT > 2) c.voidT = 99; }
  if (hd < 2.5) { c.fleeT = 1.5; }
  if (c.fleeT > 0) { landStep(c, dt, -tx, -tz, c.def.speed, false); return; }
  if (hd > 14) { landStep(c, dt, tx, tz, c.def.speed * 0.8, false); return; }          // slinks after you
  wander(c, dt, c.def.speed * 0.5, false);
}
// Sky Jellyfish drift and bob around their Sky Kingdom.
function jellyAI(c, dt) {
  c.wanderT -= dt;
  if (c.wanderT <= 0) {
    c.wanderT = 3 + rnd() * 4; const a = rnd() * 6.28; c.wx = Math.cos(a) * 0.6; c.wz = Math.sin(a) * 0.6;
    if (Math.hypot(c.pos.x - c.homeX, c.pos.z - c.homeZ) > 26) { const hx = c.homeX - c.pos.x, hz = c.homeZ - c.pos.z, l = Math.hypot(hx, hz) || 1; c.wx = hx / l * 0.6; c.wz = hz / l * 0.6; }
  }
  const vy = (c.homeY + Math.sin(c.animT * 0.8 + c.homeX) * 2.5 - c.pos.y) * 0.6;
  flyStep(c, dt, c.wx, c.wz, Math.max(-1, Math.min(1, vy)), c.def.speed, 1.5);
  c.sparkT = (c.sparkT || 0) - dt;
  if (c.sparkT <= 0) { c.sparkT = 0.9; puff({ x: c.pos.x, y: c.pos.y + 0.2, z: c.pos.z }, 0xffffff, 1, 0.3, -0.4, 0.07, 1.2); }
}
// Mushroom people and honey bears amble about and look at you when you come close.
function friendAI(c, dt, hd, tx, tz) {
  if (hd < 4 && hd > 1.8) { c.yaw = Math.atan2(tx, tz); landStep(c, dt, 0, 0, 0, false); return; }
  wander(c, dt, c.def.speed * 0.6, false, 12);
}
// The Crystal Golem is gentle until you hurt it: then it stomps after you for a while.
function golemAI(c, dt, hd, tx, tz, ctx, hurtless) {
  if (c.angry > 0 && !hurtless) {
    c.yaw = Math.atan2(tx, tz);
    landStep(c, dt, hd > 1.6 ? tx : 0, hd > 1.6 ? tz : 0, c.def.speed * 2, false);
    if (hd < 2.2 && Math.abs(c.pos.y - ctx.player.body.pos.y) < 2.5 && c.atkCd <= 0) { c.atkCd = 1.5; ctx.hurt(3, c.pos); }
    return;
  }
  wander(c, dt, c.def.speed * 0.5, false);
}

// ---------- the update loop ----------
export function update(dt, ctx) {
  sceneRef = ctx.scene;
  updateParticles(dt);
  const dim = ctx.dim(), ppos = ctx.player.body.pos, night = ctx.night();
  if (dim !== lastDim) {                                       // a new dimension: wild ones from the old one are gone
    for (let i = mcs.length - 1; i >= 0; i--) if (!mcs[i].rec.keep && mcs[i].rec.dim !== dim) removeMyth(mcs[i]);
    lastDim = dim;
  }
  for (let i = mcs.length - 1; i >= 0; i--) {
    const c = mcs[i];
    if (c.rec.dim !== dim) { c.group.visible = false; continue; }
    const d = dist2(c.pos, ppos);
    if (c.voidT > 5 || (!c.rec.keep && d > DESPAWN_RANGE)) { removeMyth(c); continue; }
    c.group.visible = true;
    if (d > LIVE_RANGE) continue;                              // too far away to bother
    c.animT += dt;
    think(c, dt, ctx, d, night);
    animate(c, dt, d, night);
  }
  spawnTick(dt, ppos, ctx, dim, night);
}

// Legs, flippers, wings, tails, waves and little bobs.
function animate(c, dt, hd, night) {
  const u = c.group.userData, t = c.animT, kind = c.rec.kind;
  const moving = Math.min(1, c.speedNow / 2);
  for (const l of u.legs) l.g.rotation.x = Math.sin(t * 9 + l.phase * Math.PI) * 0.7 * moving;
  for (const w of u.wings) w.g.rotation.z = w.s * Math.sin(t * 14) * 0.7;
  for (const tl of u.tails) tl.rotation.y = Math.sin(t * 5) * (0.2 + 0.4 * moving);
  for (const f of u.flips) f.m.rotation.z = f.s * Math.sin(t * (kind === 'giant_turtle' ? 1.5 : 7)) * 0.35;
  for (const s of u.segs) s.m.position.x = s.bx + Math.sin(t * 5 - s.i * 0.9) * (kind === 'sand_worm' ? 0.08 : 0.14) * (kind === 'sand_worm' ? 1 : 0.4 + moving);
  for (const s of u.tents) { s.m.rotation.x = Math.sin(t * 2.2 + s.i) * 0.25; s.m.rotation.z = Math.cos(t * 1.9 + s.i * 1.7) * 0.25; }
  let bob = 0, tilt = 0, vis = true;
  if (kind === 'sky_jellyfish') bob = Math.sin(t * 2) * 0.12;
  if (kind === 'flower_fairy') bob = Math.sin(t * 6) * 0.04;
  if (kind === 'giant_turtle') bob = Math.sin(t * 0.8) * 0.06;
  if (kind === 'ice_penguin') { tilt = c.slideT > 0 ? 1.35 : 0; if (!tilt && moving > 0.1) c.group.rotation.z = Math.sin(t * 8) * 0.12; else c.group.rotation.z = 0; }
  if (kind === 'moon_dolphin') tilt = -Math.atan2(c.vel.y, Math.max(1, c.speedNow)) * 0.8;
  if (kind === 'lava_snake') tilt = -(c.rear || 0) * 1.2;
  if (kind === 'sand_worm') {
    const rise = L.wormRise(c.worm);
    bob = -(1 - rise) * 3.1;
    vis = rise > 0.02;
  }
  if (kind === 'mimic') {
    if (u.lid) u.lid.rotation.x = -c.open * 1.0;
    for (const tag of ['teeth', 'lidt']) for (const m of u.tagged[tag] || []) m.node.visible = c.open > 0.2;
  }
  if (kind === 'shadow_cat') {
    let a = L.shadowAlpha(night, hd);
    if (c.rec.keep) a = Math.max(a, 0.12);
    for (const m of u.seeMats) m.mat.opacity = a;
    vis = a > 0.01;
    for (const m of u.tagged.eyes || []) m.node.visible = vis;
  }
  c.group.visible = vis;
  c.group.position.set(c.pos.x, c.pos.y + bob, c.pos.z);
  if (c.speedNow > 0.3 && c.angry <= 0 && !c.awake && kind !== 'sand_worm' && kind !== 'mushroom_person' && kind !== 'honey_bear') c.yaw = Math.atan2(c.vel.x, c.vel.z);
  let diff = c.yaw - c.group.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  c.group.rotation.y += diff * Math.min(1, dt * 8);
  c.group.rotation.x = tilt;
  const hurt = c.hurtT > 0;
  if (hurt) c.hurtT -= dt;
  c.group.traverse(o => { if (o.isMesh && o.material.emissive) o.material.emissive.setHex(hurt ? 0x550000 : 0); });
}

// ---------- spawning ----------
function countsNow() {
  const out = {};
  for (const c of mcs) if (!c.rec.keep) out[c.rec.kind] = (out[c.rec.kind] || 0) + 1;
  return out;
}
function flowersNear(x, z) {
  for (let i = 0; i < 14; i++) {
    const fx = x + Math.floor((rnd() - 0.5) * 14), fz = z + Math.floor((rnd() - 0.5) * 14);
    if (L.FLOWERS.includes(getBlock(fx, surfaceY(fx, fz), fz))) return true;
  }
  return false;
}
// A random spot near the player and what is there, as the spawn tables want to know: { c, x, y, z } or null.
function sampleSpot(ppos, ctx, dim, night) {
  const a = rnd() * 6.28, d = 14 + rnd() * 20;
  const x = Math.floor(ppos.x + Math.cos(a) * d), z = Math.floor(ppos.z + Math.sin(a) * d);
  const base = { dim, day: !night, peaceful: ctx.peaceful() };
  if (dim === 'nether') {                                      // look for lava with air above it
    for (let y = 6; y < H - 3; y++) if (getBlock(x, y, z) === B.LAVA && getBlock(x, y + 1, z) === B.AIR && getBlock(x, y + 2, z) === B.AIR) return { c: { ...base, nearLava: true }, x, y: y + 0.85, z };
    return null;
  }
  const sy = surfaceY(x, z);
  if (sy < 1) return null;
  if (dim === 'moon') return getBlock(x, sy + 1, z) === B.AIR ? { c: { ...base, outdoors: true }, x, y: sy + 2, z } : null;
  if (dim !== 'overworld') return null;
  const biome = biomeAt(x, z);
  if (rnd() < 0.3 && sy >= 12) {                               // under the ground
    const y = 4 + Math.floor(rnd() * (sy - 8));
    if (getBlock(x, y, z) !== B.AIR || !isSolid(x, y - 1, z) || getBlock(x, y + 1, z) !== B.AIR) return null;
    return { c: { ...base, biome, cave: true }, x, y, z };
  }
  if (sy < SEA) {                                              // under water
    const depth = SEA - sy, top = rnd() < 0.3;
    const y = top ? SEA - 1 : sy + 1 + Math.floor(rnd() * depth);
    if (getBlock(x, y, z) !== B.WATER) return null;
    return { c: { ...base, biome, inWater: true, depth, surface: top }, x, y, z };
  }
  if (getBlock(x, sy + 1, z) !== B.AIR) return null;           // not under trees
  return { c: { ...base, biome, outdoors: true, flowers: flowersNear(x, z) }, x, y: sy + 1, z };
}
// A Sky Kingdom near the player: spawn jellyfish in the air round its castle island.
function skySpot(ppos, ctx, night) {
  if (!skyNear || dist2(skyNear, ppos) > 90) return null;
  const x = skyNear.x + (rnd() - 0.5) * 50, z = skyNear.z + (rnd() - 0.5) * 50, y = skyNear.y + 3 + rnd() * 10;
  if (getBlock(Math.floor(x), Math.floor(y), Math.floor(z)) !== B.AIR) return null;
  return { c: { dim: 'overworld', day: !night, peaceful: ctx.peaceful(), sky: true }, x: Math.floor(x), y, z: Math.floor(z), home: skyNear };
}

function spawnTick(dt, ppos, ctx, dim, night) {
  spawnT -= dt;
  if (spawnT > 0) return;
  spawnT = 2;
  if (dim === 'overworld') skyNear = locateSkyKingdom(ppos.x, ppos.z);
  else skyNear = null;
  const counts = countsNow();
  const s = (skyNear && rnd() < 0.5 ? skySpot(ppos, ctx, night) : null) || sampleSpot(ppos, ctx, dim, night);
  if (!s) return;
  const kind = L.pickMyth(s.c, counts, rnd);
  if (!kind) return;
  const opts = { dim, variant: kind === 'flower_fairy' || kind === 'sky_jellyfish' ? Math.floor(rnd() * 4) : kind === 'mushroom_person' ? Math.floor(rnd() * 2) : 0 };
  const y = kind === 'giant_turtle' ? SEA - 0.6 : s.y + (kind === 'flower_fairy' ? 1.5 : 0);
  const c = spawnMyth(ctx.scene, kind, { x: s.x + 0.5, y, z: s.z + 0.5 }, opts);
  if (s.home) { c.homeX = s.home.x; c.homeY = y; c.homeZ = s.home.z; }
}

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
function raycastMyth(o, d, maxD) {
  let best = null;
  for (const c of mcs) {
    if (!c.group.visible) continue;
    const w = Math.max(c.half, 0.45), top = Math.max(c.height * 1.1 + 0.1, 1.0);
    const t = rayBox(o, d, [c.pos.x - w, c.pos.y - 0.2, c.pos.z - w], [c.pos.x + w, c.pos.y + top, c.pos.z + w], maxD + (c.half > 1 ? c.half : 0));
    if (t !== null && (!best || t < best.t)) best = { c, t };
  }
  return best;
}
function solidDist(o, d, maxD) {
  for (let t = 0.1; t < maxD; t += 0.1) if (isSolid(Math.floor(o.x + d.x * t), Math.floor(o.y + d.y * t), Math.floor(o.z + d.z * t))) return t;
  return Infinity;
}
// Give items to the player: [{ id, n }]. Returns the names, for a toast.
function give(list, ctx) {
  const names = [];
  for (const { id, n } of list) { let got = 0; for (let i = 0; i < n; i++) if (ctx.addItem(id)) got++; if (got) names.push(`${got} ${itemName(id)}`); }
  return names;
}

// Right-click on a creature.
function interact(c, ctx) {
  const held = ctx.held(), id = held ? held.id : 0, kind = c.rec.kind, def = c.def;
  const say = (t, x) => ctx.toast(t, x);
  if (kind === 'mushroom_person') {
    const tr = L.mushTradeFor(id);
    if (!tr) { say('🍄 Mushroom Person', 'Hello, friend! Bring me an Apple, Wheat, a Carrot or Bread and I will trade you mushrooms.'); return true; }
    ctx.consume();
    const names = give(tr.get, ctx);
    puff({ x: c.pos.x, y: c.pos.y + 1.4, z: c.pos.z }, 0xff9a9a, 8, 0.8, 1.5);
    say('🍄 A trade!', `You got ${names.join(', ') || 'mushrooms (your bag is full!)'}.`);
    return true;
  }
  const gift = L.giftFor(kind, id);
  if (gift && c.giftT <= 0) {
    c.giftT = L.GIFT_COOLDOWN;
    ctx.consume();
    give([{ id: gift.get, n: gift.n }], ctx);
    puff({ x: c.pos.x, y: c.pos.y + def.h, z: c.pos.z }, 0xffe14a, 6, 0.6, 1.5);
    say(`🎁 ${def.name}`, gift.say);
    return true;
  }
  switch (kind) {
    case 'flower_fairy':
      if (c.giftT > 0) { say('🧚 Flower Fairy', 'Giggle! Come back in a bit for another flower.'); return true; }
      c.giftT = 30; give([{ id: c.rec.variant % 2 ? L.ID.FLOWER_YELLOW : L.ID.FLOWER_PINK, n: 1 }], ctx);
      puff(c.pos, 0xffb8e0, 10, 0.8, 1.5);
      say('🧚 A flower for you!', 'Flower Fairies grow flowers wherever they dance.');
      return true;
    case 'giant_turtle':
      if (c.giftT > 0) { say('🐢 Giant Turtle', 'Slow and steady... no scutes just now.'); return true; }
      c.giftT = 45; give([{ id: L.ID.SCUTE, n: 1 }], ctx);
      say('🐢 Giant Turtle', 'Hello! It gave you a Scute. There is a little island on its back.');
      return true;
    case 'mimic': {
      if (c.awake) { say('🧰 Mimic Chest', 'Chomp! Hit it with your sword!'); return true; }
      wakeMimic(c, ctx, true);
      return true;
    }
    case 'treasure_goblin': say('💰 Treasure Goblin', 'Hee hee! Catch me if you can!'); return true;
    case 'shadow_cat': say('🐈‍⬛ Shadow Cat', 'Purr... it only comes out at night.'); return true;
    case 'sky_jellyfish': puff(c.pos, 0xffffff, 8, 0.8, 1, 0.08, 1.5); say('🪼 Sky Jellyfish', 'Bloop! It glows softly.'); return true;
    case 'honey_bear': say('🍯 Honey Bear', 'It likes Apples. Hold one and right-click!'); return true;
    case 'ice_penguin': say('🐧 Ice Penguin', 'It would love a fish.'); return true;
    case 'crystal_golem': say('💎 Crystal Golem', 'Hmmmm... it likes Amethyst Shards. Do not hit it!'); return true;
    case 'moon_dolphin': say('🐬 Moon Dolphin', 'Eee eee! It leaps in the low gravity.'); return true;
    default: say(def.name, 'Hello!'); return true;
  }
}
// The mimic opens its lid and bites (opening it, or hitting it, wakes it).
function wakeMimic(c, ctx, opened) {
  c.awake = true; c.atkCd = 1.0;
  ctx.toast('🧰 It is a MIMIC!', opened ? 'The chest bit you! Fight it for the treasure inside.' : 'The chest woke up!');
  if (opened && !ctx.peaceful()) ctx.hurt(L.MIMIC.bite, c.pos);
}
export function use(info, ctx) {
  sceneRef = ctx.scene;
  const cr = raycastMyth(info.eye, info.dir, REACH);
  if (!cr || cr.t > Math.min(info.blockT, solidDist(info.eye, info.dir, REACH + 2))) return false;
  return interact(cr.c, ctx);
}

// Hit a creature with the left button. Only some can be hurt; the rest are friends.
function hurtMyth(c, dmg, from, ctx) {
  const rec = c.rec, kind = rec.kind;
  if (kind === 'sand_worm' && c.worm.mode !== 'up' && c.worm.mode !== 'rising') return;
  c.hurtT = 0.25;
  const dx = c.pos.x - from.x, dz = c.pos.z - from.z, l = Math.hypot(dx, dz) || 1;
  if (kind !== 'giant_turtle') { c.vel.x += dx / l * 3; c.vel.z += dz / l * 3; }
  if (kind === 'mimic' && !c.awake) wakeMimic(c, ctx, false);
  if (kind === 'crystal_golem') c.angry = 10;
  if (kind === 'ice_penguin' || kind === 'rainbow_fish') c.fleeT = 3;
  rec.hp -= dmg;
  if (rec.hp > 0) return;
  const drops = L.lootFor(kind, rnd);
  const names = give(drops, ctx);
  puff({ x: c.pos.x, y: c.pos.y + c.height / 2, z: c.pos.z }, kind === 'treasure_goblin' || kind === 'mimic' ? 0xffe14a : 0xffffff, kind === 'treasure_goblin' ? 16 : 8, 0.8, 1.5);
  if (names.length && kind !== 'rainbow_fish') ctx.toast(kind === 'treasure_goblin' ? '💰 You caught the Treasure Goblin!' : `✨ ${c.def.name} loot`, `You got ${names.join(', ')}.`);
  removeMyth(c);
}
export function leftClick(info, ctx) {
  sceneRef = ctx.scene;
  const cr = raycastMyth(info.eye, info.dir, REACH);
  if (!cr || cr.t > solidDist(info.eye, info.dir, REACH + 2)) return false;
  if (!cr.c.def.hurtable) { ctx.toast(cr.c.def.name, 'It is friendly. Right click to talk to it.'); return true; }
  if (cr.c.hitCd > 0) return true;
  cr.c.hitCd = 0.35;
  hurtMyth(cr.c, ctx.attackDamage(), info.eye, ctx);
  return true;
}

// ---------- saving ----------
// Only creatures you summoned are saved (wild ones come and go).
export function exportState() {
  return { list: mcs.filter(c => L.saveWorthy(c.rec)).slice(0, 40).map(c => L.packMyth(c.rec, c.pos, c.yaw)) };
}
export function clear(scene) {
  for (const c of mcs) scene.remove(c.group);
  mcs.length = 0;
  for (const q of bits) scene.remove(q.mesh);
  bits.length = 0;
  lastDim = null; skyNear = null;
  sceneRef = scene;
}
export function importState(scene, data) {
  clear(scene);
  if (!data || !Array.isArray(data.list)) return;
  for (const o of data.list.slice(0, 40)) {
    const u = L.unpackMyth(o);
    if (u) addMyth(u.rec, u.pos.x, u.pos.y, u.pos.z, u.yaw);
  }
}

// ---------- commands ----------
const VARIANT_WORDS = { pink: 0, yellow: 1, blue: 2, purple: 3, mint: 3, red: 0, brown: 1 };
// /summon <creature> [colour]: fairies (pink yellow blue purple), jellyfish (pink blue purple mint), mushroom people (red brown).
export function summon(scene, kind, pos, word, dim = 'overworld') {
  const variant = word && VARIANT_WORDS[word] !== undefined ? VARIANT_WORDS[word] : kind === 'mushroom_person' ? Math.floor(rnd() * 2) : Math.floor(rnd() * 4);
  return spawnMyth(scene, kind, pos, { variant, keep: true, dim });
}
// Where to put a summoned creature in front of the player: water ones in the sea, lava ones on lava, flyers up in the air.
export function summonSpot(kind, x, z, ground, py) {
  const def = KINDS[kind];
  if (kind === 'giant_turtle' && getBlock(x, SEA - 1, z) === B.WATER) return SEA - 0.6;
  if (def.water && getBlock(x, SEA - 1, z) === B.WATER) return SEA - 2;
  if (def.lava) for (let y = H - 4; y > 4; y--) if (getBlock(x, y, z) === B.LAVA && getBlock(x, y + 1, z) === B.AIR) return y + 0.85;
  if (def.fly) return Math.max(ground, py) + 2;
  return ground;
}
// /myth list | clear   (cheats, to try things out)
export function command(sub, ctx) {
  if (sub === 'clear') { const n = mcs.length; for (const c of [...mcs]) removeMyth(c); return [`Removed ${n} Mythcraft creatures`]; }
  if (sub === 'list') {
    const n = {};
    for (const c of mcs) n[c.rec.kind] = (n[c.rec.kind] || 0) + 1;
    return [`${mcs.length} Mythcraft creatures: ` + (Object.entries(n).map(([k, v]) => `${KINDS[k].name} x${v}`).join(', ') || 'none')];
  }
  return ['Usage: /myth list | clear'];
}
export const KEYS = L.MYTH_KEYS;
export const mythCount = () => mcs.length;
export const allMyth = () => mcs;
