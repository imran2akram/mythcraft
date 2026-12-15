// K4 Creatures, the game side: baby farm animals and pandas (mobs.js animals), feeding and breeding them, and the Fish Bowl's goldfish.
// The wild K4 animals and wild baby animals live in animals.js; the rules are in k4logic.js. main.js calls update, use, clear and babyCommand.
import * as THREE from 'three';
import { getBlock } from './world.js';
import { B } from './blocks.js';
import * as Mobs from './mobs.js';
import * as K4 from './k4logic.js';
import { goldfishParts } from './k4models.js';

const rnd = Math.random;
const info = new WeakMap();              // a farm animal or panda -> { baby, age, love, cd }
const bits = [];                         // little heart particles
const bowls = new Map();                 // "x,y,z" -> { group, seed }
let sceneRef = null, scanT = 0, clock = 0;
const cube = new THREE.BoxGeometry(1, 1, 1);

const isFarm = m => K4.FARM_KEYS.includes(m.key);
function hearts(pos, n = 4) {
  for (let i = 0; i < n; i++) {
    const mesh = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: 0xff7fb0, transparent: true }));
    mesh.scale.setScalar(0.1);
    mesh.position.set(pos.x + (rnd() - 0.5) * 0.6, pos.y + rnd() * 0.3, pos.z + (rnd() - 0.5) * 0.6);
    sceneRef.add(mesh);
    bits.push({ mesh, t: 0.9 + rnd() * 0.4, life: 1.2 });
  }
}
function stepBits(dt) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const q = bits[i];
    q.t -= dt;
    if (q.t <= 0) { sceneRef.remove(q.mesh); q.mesh.material.dispose(); bits.splice(i, 1); continue; }
    q.mesh.position.y += dt * 0.9;
    q.mesh.material.opacity = Math.min(1, q.t / q.life * 1.5);
  }
}

// ---------- baby farm animals and pandas ----------
function setBaby(m, on) {                // the size of a baby (or back to grown up)
  const d = m.def, s = on ? K4.BABY.scale : 1;
  m.group.scale.setScalar(m.baseScale * s);
  m.half = d.w / 2 * s; m.height = d.h * s;
}
function stateOf(m) {                    // first time we see it: sometimes it is a baby
  let st = info.get(m);
  if (!st) {
    st = { kind: m.key, baby: rnd() < K4.BABY.chance, age: 0, love: 0, cd: 0, x: 0, z: 0 };
    if (st.baby) { st.age = rnd() * 200; setBaby(m, true); }
    info.set(m, st);
  }
  return st;
}
export const isBaby = m => !!(info.get(m) && info.get(m).baby);
export function babyCount() { return Mobs.mobList().filter(isBaby).length; }

function followParent(m, st, list) {     // stays near a grown-up of its kind, and scampers quicker
  const me = { kind: m.key, x: m.pos.x, z: m.pos.z };
  const par = K4.nearestParent(me, list);
  if (par) {
    const dx = par.x - m.pos.x, dz = par.z - m.pos.z, d = Math.hypot(dx, dz);
    if (d > K4.BABY.stayNear) { m.wanderDir.set(dx / d, dz / d); if (m.fleeT > 0) m.fleeT = 0; }
  }
  if (m.wanderDir.lengthSq() > 0.01) m.wanderDir.setLength(K4.BABY.speedMul);
}
function breedPairs(scene, ms, ctx) {
  for (const a of ms) {
    const sa = info.get(a.m);
    if (!(sa.love > 0)) continue;
    for (const b of ms) {
      if (b === a) continue;
      const sb = info.get(b.m);
      const va = { kind: a.m.key, baby: sa.baby, love: sa.love, cd: sa.cd, x: a.m.pos.x, z: a.m.pos.z };
      const vb = { kind: b.m.key, baby: sb.baby, love: sb.love, cd: sb.cd, x: b.m.pos.x, z: b.m.pos.z };
      if (!K4.canBreed(va, vb)) continue;
      K4.bred(va, vb); sa.love = sb.love = 0; sa.cd = sb.cd = va.cd;
      const pos = { x: (a.m.pos.x + b.m.pos.x) / 2, y: Math.max(a.m.pos.y, b.m.pos.y) + 0.1, z: (a.m.pos.z + b.m.pos.z) / 2 };
      const baby = Mobs.spawnMob(scene, a.m.key, pos, {});
      info.set(baby, { kind: a.m.key, baby: true, age: 0, love: 0, cd: 0, x: 0, z: 0 });
      setBaby(baby, true);
      hearts(baby.pos, 8);
      if (ctx) ctx.toast('💕 A baby!', `A baby ${a.m.def.name} was born.`);
      return;
    }
  }
}

// ---------- the Fish Bowl ----------
function makeFish() {
  const g = new THREE.Group();
  for (const [w, h, d, x, y, z, color, tag] of goldfishParts()) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    mesh.position.set(x, y, z);
    if (tag === 'tail') g.userData.tail = mesh;
    g.add(mesh);
  }
  return g;
}
function scanBowls(ppos) {
  const px = Math.floor(ppos.x), py = Math.floor(ppos.y), pz = Math.floor(ppos.z), seen = new Set();
  for (let x = px - 12; x <= px + 12; x++) for (let z = pz - 12; z <= pz + 12; z++) for (let y = py - 6; y <= py + 6; y++) {
    if (getBlock(x, y, z) !== B.FISH_BOWL) continue;
    const key = `${x},${y},${z}`;
    seen.add(key);
    if (!bowls.has(key)) { const g = makeFish(); sceneRef.add(g); bowls.set(key, { g, seed: (x * 7 + z * 3 + y) % 6, x, y, z }); }
  }
  for (const [key, b] of bowls) if (!seen.has(key)) { sceneRef.remove(b.g); bowls.delete(key); }
}
function swimFish() {
  for (const b of bowls.values()) {
    const p = K4.fishPos(clock, b.seed);
    b.g.position.set(b.x + 0.5 + p.x, b.y + 0.5 + p.y, b.z + 0.5 + p.z);
    b.g.rotation.y = p.yaw + Math.PI / 2;
    if (b.g.userData.tail) b.g.userData.tail.rotation.y = Math.sin(clock * 12) * 0.5;
  }
}
export const bowlCount = () => bowls.size;

// ---------- the game loop ----------
export function update(dt, ctx) {
  sceneRef = ctx.scene; clock += dt;
  stepBits(dt);
  const dim = ctx.dim ? ctx.dim() : 'overworld';
  const ms = [];
  for (const m of Mobs.mobList()) {
    if (!isFarm(m) || m.hp <= 0) continue;
    const st = stateOf(m);
    K4.tickLove(st, dt);
    if (st.baby && K4.growUp(st, dt)) { setBaby(m, false); hearts(m.pos, 3); }
    ms.push({ m, kind: m.key, baby: st.baby, x: m.pos.x, z: m.pos.z });
    if (st.love > 0) { st.heartT = (st.heartT || 0) - dt; if (st.heartT <= 0) { st.heartT = 1.2; hearts({ x: m.pos.x, y: m.pos.y + m.height + 0.2, z: m.pos.z }, 2); } }
  }
  for (const a of ms) if (a.baby) followParent(a.m, info.get(a.m), ms);
  if (ms.length > 1) breedPairs(ctx.scene, ms, ctx);
  scanT -= dt;
  if (scanT <= 0) { scanT = 1.2; if (dim === 'overworld') scanBowls(ctx.player.body.pos); else clearBowls(); }
  swimFish();
}
function clearBowls() {
  for (const b of bowls.values()) sceneRef.remove(b.g);
  bowls.clear();
}

// Right-click a cow, sheep, pig, chicken or panda with its food: it falls in love; two of them make a baby.
export function use(inf, ctx) {
  sceneRef = ctx.scene;
  const held = ctx.held && ctx.held();
  if (!held) return false;
  const hit = Mobs.raycastMobs(inf.eye, inf.dir, 4.5);
  if (!hit || hit.t > inf.blockT || !isFarm(hit.mob)) return false;
  const m = hit.mob;
  if (!K4.eats(m.key, held.id, B.BAMBOO)) return false;
  const st = stateOf(m);
  if (st.baby) { ctx.toast(`🍼 ${m.def.name}`, 'Too little to eat that yet. It will grow up soon!'); return true; }
  if (st.cd > 0) { ctx.toast(`💤 ${m.def.name}`, 'Resting after having a baby.'); return true; }
  if (st.love > 0) return true;
  K4.feed(st);
  if (ctx.consume) ctx.consume();
  hearts({ x: m.pos.x, y: m.pos.y + m.height + 0.2, z: m.pos.z }, 5);
  ctx.toast(`💕 ${m.def.name}`, 'It loves that! Feed another one nearby for a baby.');
  return true;
}

// /animals baby <cow|pig|sheep|chicken|panda>: a baby farm animal next to you (cheats).
export function babyCommand(scene, key, pos) {
  if (!K4.FARM_KEYS.includes(key)) return false;
  sceneRef = scene;
  const m = Mobs.spawnMob(scene, key, { x: pos.x + 2, y: pos.y + 1, z: pos.z + 2 }, {});
  info.set(m, { kind: key, baby: true, age: 0, love: 0, cd: 0, x: 0, z: 0 });
  setBaby(m, true);
  return true;
}

export function clear(scene) {
  sceneRef = scene;
  for (const q of bits) scene.remove(q.mesh);
  bits.length = 0;
  clearBowls();
  scanT = 0;
}
