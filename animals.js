// Real animals (idea: elephants, lions, sharks...): the game side. Wild ones spawn near you by biome (animallogic.js has the spawn
// tables, caps, predator rules, loot and saves; animalmodels.js the blocky models). Elephant, Zebra, Ostrich and Lion Cub are
// pets in the pet system (animalpets.js). main.js calls update, use, leftClick, exportState, importState, clear and summon.
// Right-click any animal to read one real fact about it. Animals you have seen go in the Animal Book (animalbook.js, key J).
import { penStep } from './k5places.js';
import * as THREE from 'three';
import { getBlock, isSolid, moveBody, surfaceY, SEA, H, biomeAt } from './world.js';
import { B } from './blocks.js';
import { itemName } from './items.js';
import * as L from './animallogic.js';
import { animalParts } from './animalmodels.js';
import * as Pets from './pets.js';
import * as K4 from './k4logic.js';

const { KINDS } = L;
const GRAVITY = 26, REACH = 4.5, LIVE_RANGE = 64, DESPAWN_RANGE = 96, SEEN_RANGE = 24;
const rnd = Math.random;
const animals = [];                     // every wild or summoned animal of this list
const bits = [];                        // little particles
let sceneRef = null, spawnT = 2, lastDim = null, seenT = 0, monkeyCd = 0, announce = null;
let seen = new Set();                   // Animal Book: kinds you have met

// ---------- the Animal Book's seen list ----------
export const seenSet = () => seen;
export const seenCount = () => seen.size;
// Mark one as seen. Returns true the first time (and says so).
export function markSeen(kind, say) {
  if (!L.isBookKind(kind) || seen.has(kind)) return false;
  seen.add(kind);
  const name = KINDS[kind] ? KINDS[kind].name : Pets.petName(kind);
  if (say) say('📖 New in your Animal Book!', `${name}. Press J (or tap Animals) to read about it.`);
  return true;
}

// ---------- models ----------
const JELLY = 0.7;
function buildModel(rec) {
  const kind = rec.kind, group = new THREE.Group(), u = group.userData;
  u.legs = []; u.wings = []; u.tails = []; u.flips = []; u.segs = []; u.tents = []; u.tagged = {}; u.skin = [];
  for (const [w, h, d, x, y, z, color, tag] of animalParts(kind)) {
    const wing = tag === 'wl' || tag === 'wr';
    const clear = kind === 'jellyfish' && (tag === 'skin' || tag === 'tent');
    const mat = new THREE.MeshLambertMaterial({ color, transparent: clear, opacity: clear ? JELLY : 1 });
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
    } else {
      mesh.position.set(x, y, z);
      if (tag === 'tail') u.tails.push(mesh);
      if (tag === 'flip') u.flips.push({ m: mesh, s: Math.sign(x) || 1 });
      if (tag === 'seg') u.segs.push({ m: mesh, bx: x, i: u.segs.length });
      if (tag === 'tent') u.tents.push({ m: mesh, i: u.tents.length });
    }
    if (tag === 'skin') u.skin.push(mat);
    if (tag === 'arm') { holder = new THREE.Group(); holder.position.set(x, y + h / 2, z); mesh.position.set(0, -h / 2, 0); holder.add(mesh); }   // arms swing from the shoulder
    if (tag) (u.tagged[tag] = u.tagged[tag] || []).push({ node: holder });
    group.add(holder);
  }
  return group;
}

// ---------- making animals ----------
function addAnimal(rec, x, y, z, yaw = 0) {
  const def = KINDS[rec.kind];
  const group = buildModel(rec);
  sceneRef.add(group);
  const bs = rec.baby ? K4.BABY.scale : 1;
  group.position.set(x, y, z);
  const c = {
    rec, def, group, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), half: def.w / 2 * bs, height: def.h * bs,
    onGround: false, bumpX: false, bumpZ: false, yaw, animT: rnd() * 10, speedNow: 0, wanderT: 0, wx: 0, wz: 0, wy: 0, hopT: 0,
    hurtT: 0, hitCd: 0, atkCd: 0, angry: 0, fleeT: 0, homeX: x, homeY: y, homeZ: z, voidT: 0,
    eatT: 0, eatCd: 6 + rnd() * 10, beatT: 0, beatCd: 4 + rnd() * 6, hideT: 0, fishT: 0, fishCd: 10 + rnd() * 10, target: null,
    damT: 8 + rnd() * 15, logs: 0, loot: 0, keepT: 0, curlT: 0, noteT: 5 + rnd() * 10, tilt: 0, rear: 0, love: 0, cd: 0, fan: 0, fanCd: 4 + rnd() * 8,
  };
  animals.push(c);
  return c;
}
function giveLoot(c, ctx) {                              // a monkey that is removed gives back what it took
  if (c.loot && ctx && ctx.addItem(c.loot)) c.loot = 0;
}
let lastCtx = null;
function removeAnimal(c) {
  giveLoot(c, lastCtx);
  sceneRef.remove(c.group);
  const i = animals.indexOf(c);
  if (i >= 0) animals.splice(i, 1);
}
export function spawnAnimal(scene, kind, pos, opts = {}) {
  sceneRef = scene;
  return addAnimal(L.newAnimal(kind, opts), pos.x, pos.y, pos.z, rnd() * 6.28);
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
export function spray(pos, dir) {                         // the elephant's trunk shower (pets.js calls this when you hit one)
  if (!sceneRef) return;
  for (let i = 0; i < 14; i++) {
    const mesh = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: 0x7ac8ff, transparent: true }));
    mesh.scale.setScalar(0.12);
    mesh.position.set(pos.x, pos.y, pos.z);
    sceneRef.add(mesh);
    bits.push({ mesh, vx: dir.x * 3 + (rnd() - 0.5), vy: 2.5 + rnd() * 1.5, vz: dir.z * 3 + (rnd() - 0.5), t: 0.9, life: 0.9 });
  }
}

// ---------- movement ----------
const blockAt = (x, y, z) => getBlock(Math.floor(x), Math.floor(y), Math.floor(z));
const waterAt = (x, y, z) => blockAt(x, y, z) === B.WATER;
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function swimStep(c, dt, wx, wy, wz, speed) {
  const k = Math.min(1, 4 * dt);
  c.vel.x += (wx * speed - c.vel.x) * k; c.vel.y += (wy * speed - c.vel.y) * k; c.vel.z += (wz * speed - c.vel.z) * k;
  if (!waterAt(c.pos.x, c.pos.y + c.height * 0.5, c.pos.z)) c.vel.y = Math.max(c.vel.y - GRAVITY * dt, -20);     // out of water: it just sinks back
  moveBody(c, dt);
  c.speedNow = Math.hypot(c.vel.x, c.vel.z);
}
function aquaAI(c, dt, speed) {                             // wander about in the water, turn round at the shore and the floor
  c.wanderT -= dt;
  if (c.wanderT <= 0) {
    c.wanderT = 1.5 + rnd() * 3;
    const a = rnd() * 6.28, rest = rnd() < 0.2;
    c.wx = rest ? 0 : Math.cos(a); c.wz = rest ? 0 : Math.sin(a); c.wy = rest ? 0 : (rnd() - 0.5) * 0.5;
  }
  const r = c.half + 0.6;
  const ax = c.pos.x + c.wx * r, az = c.pos.z + c.wz * r, ay = c.pos.y + c.height * 0.5 + c.wy * r;
  if (!waterAt(ax, ay, az) || isSolid(Math.floor(ax), Math.floor(ay), Math.floor(az))) { c.wx = -c.wx; c.wz = -c.wz; c.wy = -c.wy * 0.5; c.wanderT = Math.min(c.wanderT, 1); }
  if (!waterAt(c.pos.x, c.pos.y + c.height + 0.4, c.pos.z) && c.wy > 0) c.wy = -0.2;
  swimStep(c, dt, c.wx, c.wy, c.wz, speed);
  if (c.bumpX || c.bumpZ) { c.wx = -c.wx; c.wz = -c.wz; c.wanderT = Math.min(c.wanderT, 0.5); }
}
// Walk-and-fall physics. (wx, wz) is the wanted direction; `hop` makes it move in little jumps; `water` lets it wade (it floats).
function landStep(c, dt, wx, wz, speed, hop) {
  if (hop) {
    if (c.onGround) {
      c.vel.x = c.vel.z = 0;
      c.hopT -= dt;
      if ((wx || wz) && c.hopT <= 0) { c.hopT = 0.4 + rnd() * 0.3; c.vel.y = 7.5; c.hopVx = wx * speed; c.hopVz = wz * speed; }
    } else { c.vel.x = c.hopVx || 0; c.vel.z = c.hopVz || 0; }
  } else {
    const k = Math.min(1, 10 * dt);
    c.vel.x += (wx * speed - c.vel.x) * k; c.vel.z += (wz * speed - c.vel.z) * k;
  }
  c.vel.y = Math.max(c.vel.y - GRAVITY * dt, -30);
  if (waterAt(c.pos.x, c.pos.y + c.height * 0.4, c.pos.z)) c.vel.y = Math.max(c.vel.y, 2.2);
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
}
// Wander: walk a little, stop a little (`rest` is how often it stops). `leash`: stays within that many blocks of home. `wade`: may walk into water.
function wander(c, dt, speed, hop, leash = 0, wade = false, rest = 0.4) {
  c.wanderT -= dt;
  if (c.wanderT <= 0) {
    c.wanderT = 1.5 + rnd() * 3;
    const a = rnd() * 6.28;
    c.wx = rnd() < rest ? 0 : Math.cos(a); c.wz = c.wx ? Math.sin(a) : 0;
    if (leash && Math.hypot(c.pos.x - c.homeX, c.pos.z - c.homeZ) > leash) { const hx = c.homeX - c.pos.x, hz = c.homeZ - c.pos.z, l = Math.hypot(hx, hz) || 1; c.wx = hx / l; c.wz = hz / l; }
  }
  if (!wade && waterAt(c.pos.x + c.wx * 1.2, c.pos.y, c.pos.z + c.wz * 1.2) && !waterAt(c.pos.x, c.pos.y, c.pos.z)) { c.wx = -c.wx; c.wz = -c.wz; }   // stay out of lakes
  landStep(c, dt, c.wx, c.wz, speed, hop);
}
// A water surface within `r` blocks (a spot to fish or build): { x, z } or null. (Water tops are at SEA - 1.)
function waterNear(x, z, r, tries = 12) {
  for (let i = 0; i < tries; i++) {
    const wx = Math.floor(x + (rnd() - 0.5) * 2 * r), wz = Math.floor(z + (rnd() - 0.5) * 2 * r);
    if (getBlock(wx, SEA - 1, wz) === B.WATER && getBlock(wx, SEA, wz) === B.AIR) return { x: wx, z: wz };
  }
  return null;
}
function leavesNear(x, y, z, r, tries = 24) {
  for (let i = 0; i < tries; i++) {
    const lx = Math.floor(x + (rnd() - 0.5) * 2 * r), lz = Math.floor(z + (rnd() - 0.5) * 2 * r), ly = Math.floor(y + 1 + rnd() * 5);
    if (getBlock(lx, ly, lz) === B.LEAVES) return { x: lx, y: ly, z: lz };
  }
  return null;
}

// ---------- AI ----------
function think(c, dt, ctx, hd, night) {
  const p = ctx.player.body.pos, kind = c.rec.kind, def = c.def, peaceful = ctx.peaceful();
  c.hitCd = Math.max(0, c.hitCd - dt); c.atkCd = Math.max(0, c.atkCd - dt); c.fleeT = Math.max(0, c.fleeT - dt); c.angry = Math.max(0, c.angry - dt);
  const dx = p.x - c.pos.x, dz = p.z - c.pos.z, tx = hd > 0.01 ? dx / hd : 0, tz = hd > 0.01 ? dz / hd : 0;
  const inWater = waterAt(p.x, p.y + 0.8, p.z);
  if (!c.rec.baby && L.hunts(kind, { hd, night, peaceful, angry: c.angry, playerInWater: inWater })) { attackAI(c, dt, ctx, hd, tx, tz); return; }       // babies never bite
  // shy animals bolt when you come close
  if (!def.water && (def.fast || kind === 'cheetah') && hd < 8 && c.fleeT <= 0 && !c.curlT) c.fleeT = 3;
  if (c.fleeT > 0 && kind !== 'hedgehog' && kind !== 'monkey') { fleeAI(c, dt, tx, tz); return; }
  if (c.rec.baby && babyAI(c, dt)) return;
  switch (kind) {
    case 'peacock': peacockAI(c, dt, hd, tx, tz); break;
    case 'flamingo': wander(c, dt, def.speed, false, 10, true, 0.7); break;
    case 'platypus': wander(c, dt, def.speed, false, 8, true, 0.45); break;
    case 'butterfly': flyAI(c, dt, 1.2, 4); break;
    case 'firefly': flyAI(c, dt, 1, 3); break;
    case 'hummingbird': flyAI(c, dt, 1.5, 4); break;
    case 'pterodactyl': flyAI(c, dt, 10, 18); break;
    case 'ladybird': case 'snail': wander(c, dt, def.speed, false, 5, false, 0.6); break;
    case 'blue_whale': whaleAI(c, dt, hd); break;
    case 'narwhal': case 'manta_ray': aquaAI(c, dt, def.speed); break;
    case 'giraffe': giraffeAI(c, dt); break;
    case 'gorilla': gorillaAI(c, dt, hd, tx, tz); break;
    case 'meerkat': meerkatAI(c, dt, hd, tx, tz); break;
    case 'brown_bear': bearAI(c, dt, night); break;
    case 'beaver': beaverAI(c, dt, ctx); break;
    case 'monkey': monkeyAI(c, dt, ctx, hd, tx, tz); break;
    case 'hedgehog': hedgehogAI(c, dt, hd); break;
    case 'toucan': flyAI(c, dt, 3, 6); break;
    case 'owl': if (night) flyAI(c, dt, 2.5, 5); else landStep(c, dt, 0, 0, 0, false); break;
    case 'whale': whaleAI(c, dt, hd); break;
    case 'octopus': octopusAI(c, dt, hd); break;
    case 'shark': aquaAI(c, dt, def.speed * 0.8); break;
    case 'jellyfish': case 'seahorse': aquaAI(c, dt, def.speed); break;
    case 'crab': crabAI(c, dt, hd); break;
    case 'koala': wander(c, dt, def.speed, false, 6, false, 0.85); break;
    case 'sloth': wander(c, dt, def.speed, false, 8, false, 0.6); break;
    case 'lion': wander(c, dt, def.speed, false, 12, false, night ? 0.3 : 0.7); break;       // a pride rests in the day and wanders at night
    case 'hippo': case 'crocodile': wander(c, dt, def.speed, false, 14, true, 0.5); break;
    case 'emperor_penguin': case 'walrus': case 'seal': wander(c, dt, def.speed, false, 10, false, 0.5); break;
    case 'kangaroo': wander(c, dt, def.speed, true, 14); break;
    case 'snake': wander(c, dt, def.speed, false, 0, false, 0.5); break;
    default: wander(c, dt, def.speed, !!def.hop, 16);
  }
  if (c.pos.y < -20) { if (c.rec.keep) c.pos.set(p.x, p.y + 2, p.z); else c.voidT = 99; }
}
// Run away from the player (water animals swim away).
function fleeAI(c, dt, tx, tz) {
  const sp = c.def.fast || c.def.speed * 1.8;
  if (c.def.water) swimStep(c, dt, -tx, 0, -tz, sp);
  else landStep(c, dt, -tx, -tz, sp, !!c.def.hop);
}
// Hunt and bite: lions at night, crocodiles, sharks, angry neutral animals, grumpy hippos. Small damage, with a pause between bites.
function attackAI(c, dt, ctx, hd, tx, tz) {
  const def = c.def, p = ctx.player.body.pos;
  c.yaw = Math.atan2(tx, tz);
  const close = hd < def.reach * 0.8;
  const sp = def.speed * (def.charge ? 2.6 : 1.7);
  if (def.water) {
    const dy = Math.max(-1, Math.min(1, (p.y - c.pos.y) * 0.6));
    swimStep(c, dt, close ? 0 : tx, close ? 0 : dy, close ? 0 : tz, sp);
  } else landStep(c, dt, close ? 0 : tx, close ? 0 : tz, sp, !!def.hop && !close);
  c.rear = Math.max(0, c.rear - dt);
  if (hd < def.reach && Math.abs(c.pos.y - p.y) < 2.6 && c.atkCd <= 0) {
    c.atkCd = def.temper === 'grumpy' || def.temper === 'sting' ? 2.5 : 1.6;
    c.rear = 0.4;
    ctx.hurt(Math.min(def.dmg, L.MAX_DMG), c.pos);
    if (def.temper === 'sting') puff(c.pos, 0xffd0ff, 5, 0.5, 1);
  }
}
// The giraffe walks to a tree top and nibbles leaves (green bits fly), then wanders on.
function giraffeAI(c, dt) {
  if (c.eatT > 0) {
    c.eatT -= dt; landStep(c, dt, 0, 0, 0, false);
    c.noteT -= dt;
    if (c.noteT <= 0) { c.noteT = 0.5; puff({ x: c.pos.x, y: c.pos.y + c.height * 0.9, z: c.pos.z }, 0x4fa83a, 3, 0.4, 0.4, 0.09, 0.8); }
    return;
  }
  c.eatCd -= dt;
  if (c.target) {
    const d = Math.hypot(c.target.x - c.pos.x, c.target.z - c.pos.z);
    if (d < 2.6) { c.eatT = 3 + rnd() * 3; c.eatCd = 14 + rnd() * 14; c.target = null; return; }
    landStep(c, dt, (c.target.x - c.pos.x) / d, (c.target.z - c.pos.z) / d, c.def.speed, false);
    if ((c.targetT = (c.targetT || 0) + dt) > 14) { c.target = null; c.targetT = 0; }
    return;
  }
  if (c.eatCd <= 0) { c.eatCd = 6; c.targetT = 0; c.target = leavesNear(c.pos.x, c.pos.y, c.pos.z, 12); }
  wander(c, dt, c.def.speed, false, 18);
}
// The gorilla beats its chest when you are near, but it will not hurt you if you leave it alone.
function gorillaAI(c, dt, hd, tx, tz) {
  c.beatCd -= dt;
  if (c.beatT > 0) {
    c.beatT -= dt; c.yaw = Math.atan2(tx, tz); landStep(c, dt, 0, 0, 0, false);
    c.noteT -= dt;
    if (c.noteT <= 0) { c.noteT = 0.28; puff({ x: c.pos.x, y: c.pos.y + 1.1, z: c.pos.z }, 0xcfcfd6, 2, 0.3, 0.3, 0.08, 0.5); }
    return;
  }
  if (hd < 14 && hd > 4 && c.beatCd <= 0) { c.beatT = 2.6; c.beatCd = 8 + rnd() * 8; return; }
  wander(c, dt, c.def.speed, false, 14);
}
// The meerkat stands up on its back legs to look around, and ducks into its hole when you come close.
function meerkatAI(c, dt, hd, tx, tz) {
  if (c.hideT > 0) { c.hideT -= dt; landStep(c, dt, 0, 0, 0, false); if (c.hideT <= 0 && hd < 4) c.hideT = 1; return; }
  if (hd < 3.5) { c.hideT = 5; puff(c.pos, 0xc8a878, 5, 0.5, 1); return; }
  if (hd < 14) { c.yaw = Math.atan2(tx, tz); c.standing = true; landStep(c, dt, 0, 0, 0, false); return; }
  c.standing = false;
  wander(c, dt, c.def.speed, false, 8);
}
// The brown bear walks to a river or lake and stands at the edge, dipping for fish (splashes).
function bearAI(c, dt, night) {
  if (c.fishT > 0) {
    c.fishT -= dt; landStep(c, dt, 0, 0, 0, false);
    c.noteT -= dt;
    if (c.noteT <= 0 && c.target) { c.noteT = 0.5; puff({ x: c.target.x + 0.5, y: SEA, z: c.target.z + 0.5 }, 0x9ad4ff, 4, 0.5, 1.4, 0.1, 0.7); }
    return;
  }
  c.fishCd -= dt;
  if (c.target) {
    const d = Math.hypot(c.target.x + 0.5 - c.pos.x, c.target.z + 0.5 - c.pos.z);
    if (d < 2.4) { c.fishT = 6; c.fishCd = 30 + rnd() * 20; c.yaw = Math.atan2(c.target.x + 0.5 - c.pos.x, c.target.z + 0.5 - c.pos.z); return; }
    landStep(c, dt, (c.target.x + 0.5 - c.pos.x) / d, (c.target.z + 0.5 - c.pos.z) / d, c.def.speed, false);
    if ((c.targetT = (c.targetT || 0) + dt) > 14) { c.target = null; c.targetT = 0; }
    return;
  }
  if (c.fishCd <= 0 && !night) { c.fishCd = 8; c.targetT = 0; c.target = waterNear(c.pos.x, c.pos.z, 12); if (!c.target) c.fishCd = 20; return; }
  wander(c, dt, c.def.speed, false, 18);
}
// The beaver stays near water and, now and then, puts a log in the water next to the shore or its last log: a small dam.
function beaverAI(c, dt, ctx) {
  wander(c, dt, c.def.speed, false, 10, false, 0.5);
  c.damT -= dt;
  if (c.damT > 0 || c.logs >= L.DAM.maxLogs) return;
  c.damT = L.DAM.every * (0.7 + rnd() * 0.6);
  const w = waterNear(c.pos.x, c.pos.z, 5, 16);
  if (!w) return;
  const solidNext = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const n = getBlock(w.x + a, SEA - 1, w.z + b); return n === B.WOOD || (n !== B.WATER && n !== B.AIR && isSolid(w.x + a, SEA - 1, w.z + b)); });
  if (!solidNext || !isSolid(w.x, SEA - 2, w.z)) return;                       // next to the shore or a log, over shallow water only
  ctx.setBlock(w.x, SEA - 1, w.z, B.WOOD);
  c.logs++;
  puff({ x: w.x + 0.5, y: SEA, z: w.z + 0.5 }, 0x8a5a2b, 6, 0.6, 1.2);
}
// The monkey is curious: it comes close, takes one item from your bag, runs off, and gives it back (drops it) 12 to 30 seconds later.
function monkeyAI(c, dt, ctx, hd, tx, tz) {
  if (c.loot) {
    c.keepT -= dt;
    if (c.keepT <= 0) {
      if (ctx.addItem(c.loot)) { ctx.toast('🐒 The monkey dropped it!', `Your ${itemName(c.loot)} is back in your bag.`); puff(c.pos, 0xffe14a, 6, 0.6, 1.5); c.loot = 0; monkeyCd = L.MONKEY.cooldown; c.fleeT = 0; }
      else c.keepT = 3;                                                     // bag full: try again in a bit
    }
    fleeAI(c, dt, tx, tz);
    return;
  }
  if (c.fleeT > 0) { fleeAI(c, dt, tx, tz); return; }
  if (monkeyCd <= 0 && hd < 12 && hd > L.MONKEY.steal) { c.yaw = Math.atan2(tx, tz); landStep(c, dt, tx, tz, c.def.speed, false); return; }   // sneaks up
  if (monkeyCd <= 0 && hd <= L.MONKEY.steal && Math.abs(ctx.player.body.pos.y - c.pos.y) < 2.5) {
    const i = L.stealSlot(ctx.inventory());
    if (i >= 0) {
      const id = ctx.takeSlot(i);
      if (id) { c.loot = id; c.keepT = L.MONKEY.keepMin + rnd() * (L.MONKEY.keepMax - L.MONKEY.keepMin); monkeyCd = 15; c.fleeT = c.keepT; ctx.toast('🐒 Hey! The monkey took something!', `It grabbed your ${itemName(id)}. It will drop it soon. Chase it if you like!`); return; }
    }
    monkeyCd = 10;
  }
  wander(c, dt, c.def.speed * 0.7, false, 14);
}
// The hedgehog rolls into a spiky ball when you come near.
function hedgehogAI(c, dt, hd) {
  c.curlT = Math.max(0, c.curlT - dt);
  if (hd < 3 || c.fleeT > 0) c.curlT = 4;
  if (c.curlT > 0) { landStep(c, dt, 0, 0, 0, false); return; }
  wander(c, dt, c.def.speed, false, 10);
}
// Toucans flit about above the trees; owls glide at night.
function flyAI(c, dt, low, high) {
  c.wanderT -= dt;
  if (c.wanderT <= 0) {
    c.wanderT = 1.5 + rnd() * 3; const a = rnd() * 6.28;
    c.wx = Math.cos(a); c.wz = Math.sin(a);
    if (Math.hypot(c.pos.x - c.homeX, c.pos.z - c.homeZ) > 20) { const hx = c.homeX - c.pos.x, hz = c.homeZ - c.pos.z, l = Math.hypot(hx, hz) || 1; c.wx = hx / l; c.wz = hz / l; }
  }
  const ground = surfaceY(Math.floor(c.pos.x), Math.floor(c.pos.z));
  const vy = c.pos.y < ground + low ? 1 : c.pos.y > ground + high ? -1 : Math.sin(c.animT * 1.5) * 0.3;
  flyStep(c, dt, c.wx * 0.7, c.wz * 0.7, vy, c.def.speed, 2);
}
// The whale glides slowly through deep water and now and then sings: blue music notes float up from it.
function whaleAI(c, dt, hd) {
  aquaAI(c, dt, c.def.speed);
  c.noteT -= dt;
  if (c.noteT <= 0) { c.noteT = 2.5; if (c.singT === undefined) c.singT = 0; c.singT -= 1; if (c.singT <= 0 && rnd() < 0.5) c.singT = 4; if (c.singT > 0) puff({ x: c.pos.x, y: c.pos.y + c.height + 0.5, z: c.pos.z }, 0x8ad0ff, 3, 1.4, 1.2, 0.18, 1.6); }
}
// The octopus slides along, and squirts a cloud of dark ink and hurries off when you swim close.
function octopusAI(c, dt, hd) {
  if (hd < 3.5 && c.fleeT <= 0 && c.inkCd === undefined) { c.fleeT = 2; c.inkCd = 8; puff(c.pos, 0x2a2a44, 8, 0.8, 0.4, 0.2, 1.2); }
  if (c.inkCd !== undefined) { c.inkCd -= dt; if (c.inkCd <= 0) c.inkCd = undefined; }
  aquaAI(c, dt, c.def.speed);
}
// Crabs scuttle sideways near the water, and hold up their claws when you are close.
function crabAI(c, dt, hd) {
  wander(c, dt, c.def.speed, false, 10, false, 0.5);
  c.clawsUp = hd < 4;
}

// ---------- K4: peacock, babies and breeding ----------
// The peacock fans out its tail for a while when you come near (or now and then, to show off), then folds it again.
function peacockAI(c, dt, hd, tx, tz) {
  c.fanCd -= dt;
  if (c.fan > 0) {
    c.fan -= dt; c.yaw = Math.atan2(-tx, -tz);                // turns its tail to you, so the fan faces away from you
    landStep(c, dt, 0, 0, 0, false);
    return;
  }
  if (c.fanCd <= 0 && hd < 14) { c.fan = 4 + rnd() * 3; c.fanCd = 16 + rnd() * 14; return; }
  wander(c, dt, c.def.speed, false, 12);
}
// A baby follows the nearest grown-up of its kind (when it is more than 3 blocks away) and otherwise scampers about faster.
// Returns false for flyers and swimmers (they act as usual).
function babyAI(c, dt) {
  const def = c.def;
  if (def.fly || def.water) return false;
  const items = animals.filter(o => o.rec.kind === c.rec.kind).map(o => ({ o, kind: o.rec.kind, baby: !!o.rec.baby, x: o.pos.x, z: o.pos.z }));
  const me = { kind: c.rec.kind, x: c.pos.x, z: c.pos.z };
  const par = K4.nearestParent(me, items);
  const sp = def.speed * K4.BABY.speedMul;
  if (par) {
    const dx = par.x - c.pos.x, dz = par.z - c.pos.z, d = Math.hypot(dx, dz);
    if (d > K4.BABY.stayNear) { landStep(c, dt, dx / d, dz / d, sp, !!def.hop); return true; }
  }
  wander(c, dt, sp, !!def.hop, 12, false, 0.3);
  return true;
}
const BABY_PUFF = 0xff7fb0;
// Grow up, love and breeding: called each frame for every animal.
function babyTick(c, dt, ctx) {
  K4.tickLove({ get love() { return c.love; }, set love(v) { c.love = v; }, get cd() { return c.cd; }, set cd(v) { c.cd = v; } }, dt);
  if (c.rec.baby && K4.growUp(c.rec, dt)) {                  // 10 minutes: a grown-up
    c.half = c.def.w / 2; c.height = c.def.h;
    puff({ x: c.pos.x, y: c.pos.y + c.height * 0.6, z: c.pos.z }, 0xffe14a, 8, 0.7, 1.2);
    if (ctx && c.pos.distanceTo(ctx.player.body.pos) < 20) ctx.toast('🌱 Grown up!', `Your baby ${c.def.name} is all grown up.`);
  }
  if (c.love > 0) {
    c.heartT = (c.heartT || 0) - dt;
    if (c.heartT <= 0) { c.heartT = 1.2; puff({ x: c.pos.x, y: c.pos.y + c.height + 0.2, z: c.pos.z }, BABY_PUFF, 2, 0.3, 0.8, 0.1, 0.9); }
    for (const o of animals) {
      if (o === c || o.love <= 0 || o.rec.kind !== c.rec.kind) continue;
      const a = { kind: c.rec.kind, baby: !!c.rec.baby, love: c.love, cd: c.cd, x: c.pos.x, z: c.pos.z };
      const b = { kind: o.rec.kind, baby: !!o.rec.baby, love: o.love, cd: o.cd, x: o.pos.x, z: o.pos.z };
      if (!K4.canBreed(a, b)) continue;
      K4.bred(a, b); c.love = o.love = 0; c.cd = o.cd = a.cd;
      const baby = spawnAnimal(sceneRef, c.rec.kind, { x: (c.pos.x + o.pos.x) / 2, y: Math.max(c.pos.y, o.pos.y) + 0.1, z: (c.pos.z + o.pos.z) / 2 }, { baby: true, keep: c.rec.keep || o.rec.keep, variant: c.rec.variant });
      baby.homeX = c.homeX; baby.homeZ = c.homeZ;
      puff(baby.pos, BABY_PUFF, 8, 0.8, 1.4);
      if (ctx) ctx.toast('💕 A baby!', `A baby ${c.def.name} was born.`);
      break;
    }
  }
}

// ---------- the update loop ----------
export function update(dt, ctx) {
  sceneRef = ctx.scene; lastCtx = ctx;
  updateParticles(dt);
  monkeyCd = Math.max(0, monkeyCd - dt);
  const dim = ctx.dim(), ppos = ctx.player.body.pos, night = ctx.night();
  if (dim !== lastDim) {                                       // a new dimension: wild ones from the old one are gone
    for (let i = animals.length - 1; i >= 0; i--) if (!animals[i].rec.keep || dim !== 'overworld') removeAnimal(animals[i]);
    lastDim = dim;
  }
  if (dim !== 'overworld') return;
  announce = ctx.toast;
  for (let i = animals.length - 1; i >= 0; i--) {
    const c = animals[i];
    const d = dist2(c.pos, ppos);
    if (c.voidT > 5 || (!c.rec.keep && d > DESPAWN_RANGE)) { removeAnimal(c); continue; }
    if (d > LIVE_RANGE) continue;                              // too far away to bother
    c.animT += dt;
    if (d < SEEN_RANGE) markSeen(c.rec.kind, ctx.toast);
    c.glowOn = night;
    babyTick(c, dt, ctx);
    if (c.rec.pen) penStep(c, dt);                             // zoo and aquarium animals stay in their pen (k5places.js)
    else think(c, dt, ctx, d, night);
    animate(c, dt);
  }
  seenT -= dt;
  if (seenT <= 0) { seenT = 1; for (const p of Pets.allPets()) if (dist2(p.pos, ppos) < SEEN_RANGE) markSeen(p.rec.kind, ctx.toast); }     // elephants, zebras, ostriches, lion cubs
  spawnTick(dt, ppos, ctx, dim, night);
}

// Legs, wings, tails, flippers, snake waves, tentacles and little bobs.
function animate(c, dt) {
  const u = c.group.userData, t = c.animT, kind = c.rec.kind;
  const moving = Math.min(1, c.speedNow / 2);
  const air = c.def.fly && !(kind === 'owl' && c.speedNow < 0.1);
  for (const l of u.legs) l.g.rotation.x = Math.sin(t * 9 + l.phase * Math.PI) * 0.7 * moving;
  const flap = kind === 'hummingbird' ? 40 : kind === 'pterodactyl' ? 5 : kind === 'butterfly' ? 10 : 14;
  for (const w of u.wings) w.g.rotation.z = air ? w.s * Math.sin(t * flap) * 0.8 : w.s * 0.15;
  for (const tl of u.tails) tl.rotation.y = Math.sin(t * 5) * (0.2 + 0.4 * moving);
  for (const f of u.flips) f.m.rotation.z = f.s * Math.sin(t * 6) * 0.35;
  for (const s of u.segs) s.m.position.x = s.bx + Math.sin(t * 5 - s.i * 0.9) * 0.14 * (0.4 + moving);
  for (const s of u.tents) { s.m.rotation.x = Math.sin(t * 2.2 + s.i) * 0.3; s.m.rotation.z = Math.cos(t * 1.9 + s.i * 1.7) * 0.3; }
  // arms: the gorilla beats its chest, the kangaroo boxes, crabs hold up their claws
  const arms = u.tagged.arm || [];
  const beating = c.beatT > 0, boxing = kind === 'kangaroo' && c.angry > 0, claws = c.clawsUp;
  for (const a of arms) {
    if (beating || boxing) a.node.rotation.x = -1.2 + Math.sin(t * (beating ? 16 : 12)) * 0.6;
    else if (claws) a.node.rotation.x = -1.0 + Math.sin(t * 6) * 0.2;
    else a.node.rotation.x = kind === 'emperor_penguin' ? Math.sin(t * 8) * 0.15 * moving : 0;
  }
  let bob = 0, tilt = 0, vis = true, sy = 1;
  if (kind === 'jellyfish') { bob = Math.sin(t * 2) * 0.12; sy = 1 + Math.sin(t * 4) * 0.08; }
  if (kind === 'seahorse') bob = Math.sin(t * 1.5) * 0.06;
  if (kind === 'whale') bob = Math.sin(t * 0.7) * 0.1;
  if (kind === 'brown_bear' && c.fishT > 0) tilt = 0.45;
  if (kind === 'giraffe' && c.eatT > 0) tilt = -0.12;
  if (kind === 'lion' && c.rear > 0) tilt = -0.35;
  if (kind === 'meerkat') { vis = c.hideT <= 0; sy = c.standing ? 1.0 : 0.7; if (!c.standing) tilt = 0.5; }
  if (kind === 'hedgehog' && c.curlT > 0) sy = 0.8;
  if (kind === 'shark' || kind === 'whale') tilt = -Math.atan2(c.vel.y, Math.max(1, c.speedNow)) * 0.6;
  if (kind === 'octopus') for (const m of u.skin) m.color.setHSL((t * 0.12 + c.homeX * 0.01) % 1, 0.7, 0.55);   // changes colour
  if (kind === 'jellyfish') for (const m of u.skin) m.color.setHSL(0.8 + Math.sin(t * 0.5) * 0.05, 0.6, 0.78);
  c.group.visible = vis;
  c.group.position.set(c.pos.x, c.pos.y + bob, c.pos.z);
  if (c.speedNow > 0.3 && c.angry <= 0 && c.beatT <= 0 && c.fishT <= 0 && !c.standing) {
    c.yaw = Math.atan2(c.vel.x, c.vel.z) + (c.def.sideways ? Math.PI / 2 : 0);
  }
  let diff = c.yaw - c.group.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  c.group.rotation.y += diff * Math.min(1, dt * 8);
  c.group.rotation.x = tilt;
  const bs = c.rec.baby ? K4.BABY.scale : 1;
  c.group.scale.set(bs, sy * bs, bs);
  for (const f of u.tagged.fan || []) f.node.visible = c.fan > 0;          // the peacock's fan
  const hurt = c.hurtT > 0;
  if (hurt) c.hurtT -= dt;
  c.group.traverse(o => { if (o.isMesh && o.material.emissive) o.material.emissive.setHex(hurt ? 0x550000 : 0); });
  if (u.tagged.glow) for (const g of u.tagged.glow) g.node.material.emissive.setHex(c.glowOn ? (Math.sin(t * 3 + c.homeX) > -0.3 ? 0xffee55 : 0x665a22) : 0x000000);   // fireflies shine at night
}

// ---------- spawning ----------
function countsNow() {
  const out = {};
  for (const c of animals) if (!c.rec.keep) out[c.rec.kind] = (out[c.rec.kind] || 0) + 1;
  return out;
}
// A random spot near the player and what is there, as the spawn tables want to know: { c, x, y, z } or null.
function sampleSpot(ppos, ctx, night) {
  const a = rnd() * 6.28, d = 16 + rnd() * 20;
  const x = Math.floor(ppos.x + Math.cos(a) * d), z = Math.floor(ppos.z + Math.sin(a) * d);
  const base = { dim: 'overworld', day: !night, peaceful: ctx.peaceful() };
  const sy = surfaceY(x, z);
  if (sy < 1) return null;
  const biome = biomeAt(x, z);
  if (sy < SEA) {                                              // under water
    const depth = SEA - sy, top = rnd() < 0.25;
    const y = top ? SEA - 1 : sy + 1 + Math.floor(rnd() * depth);
    if (getBlock(x, y, z) !== B.WATER) return null;
    return { c: { ...base, biome, inWater: true, depth, surface: top }, x, y, z };
  }
  if (getBlock(x, sy + 1, z) !== B.AIR || waterAt(x, sy, z)) return null;     // not under trees
  const nearWater = !!waterNear(x, z, 7, 8);
  const beach = sy <= SEA + 1 && nearWater;
  const trees = !!leavesNear(x, sy, z, 6, 12);
  return { c: { ...base, biome, outdoors: true, nearWater, beach, trees }, x, y: sy + 1, z };
}
function spawnTick(dt, ppos, ctx, dim, night) {
  spawnT -= dt;
  if (spawnT > 0) return;
  spawnT = 2;
  const counts = countsNow();
  const s = sampleSpot(ppos, ctx, night);
  if (!s) return;
  const kind = L.pickAnimal(s.c, counts, rnd);
  if (!kind) return;
  const n = L.groupSize(kind, counts[kind] || 0, rnd), def = KINDS[kind];
  for (let i = 0; i < n; i++) {
    let x = s.x, z = s.z, y = s.y;
    if (i > 0) {                                               // the rest of the herd stand close by
      x += Math.floor((rnd() - 0.5) * 7); z += Math.floor((rnd() - 0.5) * 7);
      if (def.water) { if (getBlock(x, y, z) !== B.WATER) continue; }
      else { const sy = surfaceY(x, z); if (sy < SEA || getBlock(x, sy + 1, z) !== B.AIR || waterAt(x, sy, z)) continue; y = sy + 1; }
    }
    if (kind === 'whale') y = SEA - 5;
    if (kind === 'blue_whale') y = SEA - 7;
    const c = spawnAnimal(ctx.scene, kind, { x: x + 0.5, y: def.fly ? y + (def.high ? 14 : def.ambient ? 1.5 : 3) : y, z: z + 0.5 }, { variant: Math.floor(rnd() * 4) });
    c.homeX = s.x + 0.5; c.homeZ = s.z + 0.5;
    if (K4.spawnsBaby(def, 1, rnd)) {                          // sometimes a baby stays close to its parent
      const bb = spawnAnimal(ctx.scene, kind, { x: x + 0.5 + (rnd() - 0.5) * 1.5, y: y + (def.fly ? 3 : 0), z: z + 0.5 + (rnd() - 0.5) * 1.5 }, { variant: Math.floor(rnd() * 4), baby: true, age: rnd() * 200 });
      bb.homeX = c.homeX; bb.homeZ = c.homeZ;
    }
  }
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
function raycastAnimals(o, d, maxD) {
  let best = null;
  for (const c of animals) {
    if (!c.group.visible) continue;
    const w = Math.max(c.half, 0.4), top = Math.max(c.height * 1.1 + 0.1, 0.8);
    const t = rayBox(o, d, [c.pos.x - w, c.pos.y - 0.2, c.pos.z - w], [c.pos.x + w, c.pos.y + top, c.pos.z + w], maxD + (c.half > 1 ? c.half : 0));
    if (t !== null && (!best || t < best.t)) best = { c, t };
  }
  return best;
}
function solidDist(o, d, maxD) {
  for (let t = 0.1; t < maxD; t += 0.1) if (isSolid(Math.floor(o.x + d.x * t), Math.floor(o.y + d.y * t), Math.floor(o.z + d.z * t))) return t;
  return Infinity;
}
// Right-click: say what it is and one real fact.
export function use(info, ctx) {
  sceneRef = ctx.scene;
  const hit = raycastAnimals(info.eye, info.dir, REACH);
  if (!hit || hit.t > Math.min(info.blockT, solidDist(info.eye, info.dir, REACH + 2))) return false;
  const c = hit.c, b = L.BOOK[c.rec.kind];
  markSeen(c.rec.kind, ctx.toast);
  if (feedAnimal(c, ctx)) return true;
  ctx.toast(`🐾 ${c.def.name}`, b ? b.fact : 'A real animal.');
  return true;
}
// Hold its food and right-click an adult: it falls in love (hearts). Two in love close together have a baby (babyTick).
function feedAnimal(c, ctx) {
  const held = ctx.held && ctx.held();
  if (!held || !K4.eats(c.rec.kind, held.id) || c.def.water || c.def.ambient) return false;
  if (c.rec.baby) { ctx.toast(`🍼 ${c.def.name}`, 'Too little to eat that yet. It will grow up soon!'); return true; }
  if (c.cd > 0) { ctx.toast(`💤 ${c.def.name}`, 'Resting after having a baby.'); return true; }
  if (c.love > 0) return true;
  c.love = K4.BABY.love;
  if (ctx.consume) ctx.consume();
  puff({ x: c.pos.x, y: c.pos.y + c.height + 0.2, z: c.pos.z }, BABY_PUFF, 5, 0.5, 1);
  ctx.toast(`💕 ${c.def.name}`, 'It loves that! Feed another one nearby for a baby.');
  return true;
}
function hurtAnimal(c, dmg, from, ctx) {
  const rec = c.rec, kind = rec.kind;
  c.hurtT = 0.25;
  const dx = c.pos.x - from.x, dz = c.pos.z - from.z, l = Math.hypot(dx, dz) || 1;
  c.vel.x += dx / l * 3; c.vel.z += dz / l * 3;
  if (c.def.temper === 'calm') c.fleeT = 4; else c.angry = c.def.charge ? 20 : 14;           // neutral ones (and night hunters) fight back
  if (kind === 'hedgehog') c.curlT = 4;
  rec.hp -= dmg;
  if (rec.hp > 0) return;
  const names = [];
  for (const { id, n } of (rec.baby ? [] : L.lootFor(kind, rnd))) { let got = 0; for (let i = 0; i < n; i++) if (ctx.addItem(id)) got++; if (got) names.push(`${got} ${itemName(id)}`); }
  giveLoot(c, ctx);
  puff({ x: c.pos.x, y: c.pos.y + c.height / 2, z: c.pos.z }, 0xffffff, 8, 0.8, 1.5);
  if (names.length) ctx.toast(`✨ ${c.def.name}`, `You got ${names.join(', ')}.`);
  removeAnimal(c);
}
export function leftClick(info, ctx) {
  sceneRef = ctx.scene;
  const hit = raycastAnimals(info.eye, info.dir, REACH);
  if (!hit || hit.t > solidDist(info.eye, info.dir, REACH + 2)) return false;
  if (!hit.c.def.hurtable) { ctx.toast(hit.c.def.name, 'It is far too big and gentle to hit. Right click to learn about it.'); return true; }
  if (hit.c.hitCd > 0) return true;
  hit.c.hitCd = 0.35;
  hurtAnimal(hit.c, ctx.attackDamage(), info.eye, ctx);
  return true;
}

// ---------- saving ----------
// Summoned animals are saved (wild ones come and go), and so is the Animal Book's seen list.
export function exportState() {
  return { list: animals.filter(c => L.saveWorthy(c.rec)).slice(0, 40).map(c => L.packAnimal(c.rec, c.pos, c.yaw)), seen: L.packSeen(seen) };
}
export function clear(scene) {
  for (const c of animals) scene.remove(c.group);
  animals.length = 0;
  for (const q of bits) scene.remove(q.mesh);
  bits.length = 0;
  lastDim = null; monkeyCd = 0; seen = new Set();
  sceneRef = scene;
}
export function importState(scene, data) {
  clear(scene);
  if (!data) return;
  seen = L.unpackSeen(data.seen);
  if (!Array.isArray(data.list)) return;
  for (const o of data.list.slice(0, 40)) {
    const u = L.unpackAnimal(o);
    if (u) addAnimal(u.rec, u.pos.x, u.pos.y, u.pos.z, u.yaw);
  }
}

// ---------- commands ----------
// /summon <animal>: a kept animal that stays. Water animals go in the sea, flyers up in the air.
export function summon(scene, kind, pos) {
  const c = spawnAnimal(scene, kind, pos, { keep: true, variant: Math.floor(rnd() * 4) });
  markSeen(kind, announce);
  return c;
}
// /animals baby <animal>: a kept baby (grows up in 10 minutes). Only land animals can be babies.
export function summonBaby(scene, kind, pos) {
  if (!KINDS[kind] || !K4.canBeBaby(KINDS[kind])) return null;
  const c = spawnAnimal(scene, kind, pos, { keep: true, baby: true, variant: Math.floor(rnd() * 4) });
  markSeen(kind, announce);
  return c;
}
export function summonSpot(kind, x, z, ground, py) {
  const def = KINDS[kind];
  if (kind === 'whale' && getBlock(x, SEA - 1, z) === B.WATER) return SEA - 5;
  if (kind === 'blue_whale' && getBlock(x, SEA - 1, z) === B.WATER) return SEA - 7;
  if (def.water && getBlock(x, SEA - 1, z) === B.WATER) return SEA - 2;
  if (def.fly) return Math.max(ground, py) + (def.high ? 12 : 2);
  return ground;
}
// /animals list | clear | book   (cheats, to try things out)
export function command(sub, ctx) {
  if (sub === 'clear') { const n = animals.length; for (const c of [...animals]) removeAnimal(c); return [`Removed ${n} animals`]; }
  if (sub === 'book') { if (ctx.openBook) ctx.openBook(); return ['Opening the Animal Book']; }
  if (sub === 'list') {
    const n = {};
    for (const c of animals) n[c.rec.kind] = (n[c.rec.kind] || 0) + 1;
    return [`${animals.length} real animals: ` + (Object.entries(n).map(([k, v]) => `${KINDS[k].name} x${v}`).join(', ') || 'none') + `. Animal Book: ${seen.size}/${L.BOOK_KEYS.length} seen.`];
  }
  return ['Usage: /animals list | clear | book | baby <animal>'];
}
export const KEYS = L.ANIMAL_KEYS;
export const animalCount = () => animals.length;
export const allAnimals = () => animals;
