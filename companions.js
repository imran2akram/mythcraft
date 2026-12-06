// Mythic Companions: wild myths in the world, taming them, and companions that follow you, fight with their one power, help
// you mine and can be ridden when they fly. Rules (spawn tables, offerings, levels, saves, presence) are in companionlogic.js;
// the Companion Book and the command menu are in companionsui.js. main.js calls the functions at the bottom.
import * as THREE from 'three';
import { getBlock, moveBody, surfaceY, SEA, biomeAt, locateSkyKingdom, placeAround, standableAt, worldSeed } from './world.js';
import { B } from './blocks.js';
import { buildPlayer } from './playermodel.js';
import { lookFor } from './characters.js';
import { hostilesWithin, nearestHostile, hitMob } from './mobs.js';
import { POWER_CAPS } from './balance.js';
import * as L from './companionlogic.js';
import * as UI from './companionsui.js';

const GRAVITY = 26, REACH = 5, DESPAWN = 90, TELEPORT = 24;
const rnd = Math.random;
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

let owned = [];                  // the Companion Book: records (companionlogic.newCompanion)
const wilds = [];                // wild myths in the world
const crew = new Map();          // record -> the entity following you
const bits = [];                 // little sparkles
let sceneRef = null, spawnT = 4, lastDim = null, spawnRnd = L.seededRnd(1), riding = null, prevSneak = false, mineXpT = 0;

// ---------- entities ----------
function nameTag(text, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, 256, 48);
  g.fillStyle = color; g.font = '24px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 26);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(1.6, 0.3, 1);
  s.position.y = 2.35;
  return s;
}
function setTag(e, text, color = '#ffffff') {
  if (e.tag) { e.group.remove(e.tag); e.tag.material.map.dispose(); e.tag.material.dispose(); }
  e.tag = nameTag(text, color);
  e.group.add(e.tag);
  e.tagText = text;
}
const hearts = (p, n) => '♥'.repeat(Math.round(p * n)) + '♡'.repeat(n - Math.round(p * n));

function makeEnt(id, x, y, z) {
  const c = L.charOf(id), look = lookFor(id) || {};
  const model = buildPlayer(look);
  const scale = look.scale || 1;
  const e = {
    id, char: c, model, group: model.group, scale, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), half: 0.35 * scale, height: 1.8 * scale,
    onGround: false, bumpX: false, bumpZ: false, yaw: rnd() * 6.28, fly: L.isFlyer(c), sea: L.SEA_IDS.has(id), animT: rnd() * 9,
    wx: 0, wz: 0, wy: 0, wanderT: 0, power: L.pickPower(id), powerCd: 2, angry: 0, hitCd: 0, hurtCd: 0, ridden: false, atkT: 0, rec: null, wild: null, tag: null, tagText: '',
  };
  sceneRef.add(e.group);
  e.group.position.copy(e.pos);
  return e;
}
function removeEnt(e) {
  if (riding === e) riding = null;
  sceneRef.remove(e.group);
}

// ---------- sparkles ----------
const cube = new THREE.BoxGeometry(1, 1, 1);
const puffMats = new Map();
function puff(pos, color, n = 6, spread = 0.6, up = 1.4, size = 0.16, life = 0.8) {
  if (!sceneRef) return;
  if (!puffMats.has(color)) puffMats.set(color, new THREE.MeshBasicMaterial({ color }));
  for (let i = 0; i < n && bits.length < 200; i++) {
    const mesh = new THREE.Mesh(cube, puffMats.get(color));
    mesh.position.set(pos.x + (rnd() - 0.5) * spread, pos.y + (rnd() - 0.5) * spread * 0.5, pos.z + (rnd() - 0.5) * spread);
    mesh.scale.setScalar(size);
    sceneRef.add(mesh);
    bits.push({ mesh, vel: new THREE.Vector3((rnd() - 0.5) * spread * 2, up * (0.4 + rnd() * 0.6), (rnd() - 0.5) * spread * 2), life, max: life, size });
  }
}
function updateBits(dt) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const q = bits[i];
    q.life -= dt;
    q.mesh.position.addScaledVector(q.vel, dt);
    q.vel.y -= 2 * dt;
    q.mesh.scale.setScalar(Math.max(0.001, q.size * q.life / q.max));
    if (q.life <= 0) { sceneRef.remove(q.mesh); bits.splice(i, 1); }
  }
}
// A row of sparkles from one spot to another: how a power looks.
function beam(from, to, color) {
  const n = 8;
  for (let i = 0; i <= n; i++) puff({ x: from.x + (to.x - from.x) * i / n, y: from.y + (to.y - from.y) * i / n, z: from.z + (to.z - from.z) * i / n }, color, 1, 0.2, 0.2, 0.2, 0.4);
}
const chest = e => ({ x: e.pos.x, y: e.pos.y + e.height * 0.6, z: e.pos.z });

// ---------- movement ----------
const waterAt = (x, y, z) => getBlock(Math.floor(x), Math.floor(y), Math.floor(z)) === B.WATER;
function groundStep(e, dt, wx, wz, speed) {
  const k = Math.min(1, 10 * dt);
  e.vel.x += (wx * speed - e.vel.x) * k;
  e.vel.z += (wz * speed - e.vel.z) * k;
  e.vel.y = Math.max(e.vel.y - GRAVITY * dt, -30);
  if (waterAt(e.pos.x, e.pos.y + e.height * 0.4, e.pos.z)) e.vel.y = Math.max(e.vel.y, 2.4);   // swim at the top
  moveBody(e, dt);
  if (e.onGround && e.vel.y < 0) e.vel.y = 0;
  if (e.onGround && (e.bumpX || e.bumpZ) && (wx || wz)) e.vel.y = 8.5;                           // hop up steps
}
function flyStep(e, dt, wx, wz, vy, speed, vspeed) {
  const k = Math.min(1, 6 * dt);
  e.vel.x += (wx * speed - e.vel.x) * k;
  e.vel.z += (wz * speed - e.vel.z) * k;
  e.vel.y += (vy * vspeed - e.vel.y) * k;
  moveBody(e, dt);
}
// Sea myths float on the surface and only swim where there is water ahead.
function seaStep(e, dt, wx, wz, speed) {
  const ahead = (wx || wz) && waterAt(e.pos.x + wx * 1.5, SEA - 1, e.pos.z + wz * 1.5);
  const k = Math.min(1, 6 * dt);
  e.vel.x += ((ahead ? wx : 0) * speed - e.vel.x) * k;
  e.vel.z += ((ahead ? wz : 0) * speed - e.vel.z) * k;
  e.vel.y = (SEA - 1.0 - e.pos.y) * 3;
  moveBody(e, dt);
}
function teleportNear(e, ppos) {
  for (let t = 0; t < 12; t++) {
    const a = rnd() * 6.28, r = 2 + rnd() * 2;
    const x = Math.floor(ppos.x + Math.cos(a) * r), z = Math.floor(ppos.z + Math.sin(a) * r);
    if (e.fly) { e.pos.set(x + 0.5, ppos.y + 2.5, z + 0.5); e.vel.set(0, 0, 0); return; }
    for (let y = Math.floor(ppos.y) + 3; y >= Math.floor(ppos.y) - 4; y--) {
      if (standableAt(x, y, z)) { e.pos.set(x + 0.5, y, z + 0.5); e.vel.set(0, 0, 0); return; }
    }
  }
  e.pos.set(ppos.x, ppos.y + 0.5, ppos.z);
  e.vel.set(0, 0, 0);
}
// Turn the body to its way of moving and swing the legs; keeps the model on the entity.
function sync(e, dt, before) {
  const moved = Math.hypot(e.pos.x - before.x, e.pos.z - before.z);
  if (Math.hypot(e.vel.x, e.vel.z) > 0.4) {
    const want = Math.atan2(e.vel.x, e.vel.z);
    let d = want - e.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    e.yaw += d * Math.min(1, dt * 10);
  }
  e.group.position.copy(e.pos);
  e.group.rotation.y = e.yaw;
  e.model.update(Math.min(0.5, moved));
}

// ---------- powers ----------
// What a companion's power does to monsters near `at` (and, for projectiles, along the line to the target).
// Returns how many monsters it hit. `kills` counts the ones it finished.
function castOnMobs(e, ctx, target, lvl) {
  const pw = e.power, fx = pw.fx, at = e.pos, dmg = L.powerDamage(fx, lvl);
  let list;
  if (pw.kind === 'proj') list = target ? [target] : [];
  else if (fx.nearest) list = target ? [target] : [];
  else list = hostilesWithin(at, L.powerRadius(fx)).slice(0, fx.max || 8);
  const res = { hit: 0, kills: 0 };
  for (const m of list) {
    const before = m.hp;
    if (dmg) hitMob(m, dmg, at);
    if (fx.slow) { m.slowT = Math.min(POWER_CAPS.freeze, fx.slow[0]); m.slowMul = fx.slow[1]; }
    if (fx.fear) m.fearT = Math.min(POWER_CAPS.freeze, fx.fear);
    if (fx.push) { const dx = m.pos.x - at.x, dz = m.pos.z - at.z, l = Math.hypot(dx, dz) || 1; m.kx = dx / l * fx.push; m.kz = dz / l * fx.push; m.knockT = 0.5; }
    res.hit++;
    if (before > 0 && m.hp <= 0) res.kills++;
    beam(chest(e), { x: m.pos.x, y: m.pos.y + 1, z: m.pos.z }, fx.color || 0xffffff);
  }
  if (!list.length) return res;
  if (fx.drain && ctx.player.health < 20) ctx.heal(Math.min(3, res.hit * 1.5));
  if (pw.kind === 'area') puff(chest(e), fx.color || 0xffffff, 10, 1.4, 1.2, 0.2, 0.5);
  return res;
}
// Heal the owner (Healing Light companions).
function castHeal(e, ctx) {
  ctx.heal(e.power.fx.amount || 4);
  puff({ x: ctx.player.body.pos.x, y: ctx.player.body.pos.y + 1, z: ctx.player.body.pos.z }, 0x9affb0, 10, 0.8, 1.5);
  puff(chest(e), 0x9affb0, 6, 0.8, 1.5);
}
// A power at an enemy player (Team Battle and manhunt only; the game's list leaves out teammates and we filter again).
function castOnPlayers(e, ctx, lvl) {
  const fx = e.power.fx, reach = e.power.kind === 'proj' ? 14 : L.powerRadius(fx) + 1;
  const foes = L.targetablePlayers(ctx.enemies(), ctx.myTeam(), null).filter(o => Math.hypot(o.x - e.pos.x, o.y - e.pos.y, o.z - e.pos.z) <= reach);
  if (!foes.length || e.power.heal || !(fx.dmg > 0)) return false;
  ctx.hitPlayer(foes[0].peer, L.playerDamage(fx));
  beam(chest(e), { x: foes[0].x, y: foes[0].y + 1, z: foes[0].z }, fx.color || 0xffffff);
  return true;
}
const reachOf = pw => (pw.kind === 'proj' ? 14 : pw.fx.nearest ? 8 : Math.max(2.5, L.powerRadius(pw.fx) - 0.5));
const gainXp = (rec, n, ctx) => {
  if (L.addXp(rec, n)) { ctx.toast(`⭐ ${rec.name} is level ${L.levelOf(rec.xp)}!`, 'It is stronger and has more health.'); puff({ x: ctx.player.body.pos.x, y: ctx.player.body.pos.y + 1, z: ctx.player.body.pos.z }, 0xffe14a, 14, 1.2, 2, 0.2, 1); }
};

// ---------- companions ----------
function ensureCrew(ctx) {
  const pp = ctx.player.body.pos;
  for (const rec of owned) {
    if (rec.active && !crew.has(rec)) {
      const e = makeEnt(rec.id, pp.x, pp.y, pp.z);
      e.rec = rec;
      teleportNear(e, pp);
      setTag(e, `${rec.name} Lv${L.levelOf(rec.xp)}`, '#ffd86b');
      crew.set(rec, e);
      puff(chest(e), 0xc06bff, 10, 1, 1.5);
    }
  }
  for (const [rec, e] of crew) if (!rec.active || !owned.includes(rec)) { removeEnt(e); crew.delete(rec); }
}
function crewAI(e, dt, ctx) {
  const rec = e.rec, pl = ctx.player, pp = pl.body.pos, lvl = L.levelOf(rec.xp), state = rec.state;
  e.powerCd = Math.max(0, e.powerCd - dt);
  e.hurtCd = Math.max(0, e.hurtCd - dt);
  const d = dist2(e.pos, pp);
  if (d > TELEPORT || Math.abs(e.pos.y - pp.y) > 14) { teleportNear(e, pp); return; }
  // look for something to use the power on
  const centre = state === 'guard' && rec.gx ? { x: rec.gx, y: rec.gy, z: rec.gz } : e.pos;
  const range = L.ATTACK_RANGE[state];
  const noFight = !!(ctx.noFight && ctx.noFight());                       // Classic Minecraft rules: companions do not fight
  const target = noFight ? null : nearestHostile(centre, range);
  const pw = e.power, reach = reachOf(pw);
  const td = target ? Math.hypot(target.pos.x - e.pos.x, target.pos.y - e.pos.y, target.pos.z - e.pos.z) : Infinity;
  if (e.powerCd <= 0 && (state !== 'stay' || td <= 4)) {
    if (pw.heal) {
      if (pl.health < 14 && d < 10) { castHeal(e, ctx); e.powerCd = L.cooldownOf(pw); gainXp(rec, 1, ctx); }
    } else if (target && td <= reach) {
      const res = castOnMobs(e, ctx, target, lvl);
      e.powerCd = L.cooldownOf(pw);
      if (res.hit) gainXp(rec, res.hit + res.kills * 3, ctx);
    } else if (!noFight && castOnPlayers(e, ctx, lvl)) {
      e.powerCd = L.cooldownOf(pw);
    }
  }
  // hostiles that reach it hurt it a little; with 0 health it faints and goes home
  e.hurtT = (e.hurtT || 0) - dt;
  const near = hostilesWithin(e.pos, 1.6 + e.half);
  if (near.length && e.hurtT <= 0) {
    e.hurtT = 1.2;
    if (L.hurt(rec, Math.min(3, near.reduce((n, m) => n + (m.def.dmg || 1) * 0.4, 0)))) {
      ctx.toast(`💤 ${rec.name} needs a rest`, 'It went back to the Companion Book to heal. Press J.');
      puff(chest(e), 0xaaaaaa, 10, 1, 1.5);
      return;
    }
  } else if (!near.length && rec.hp < L.maxHp(lvl)) rec.hp = Math.min(L.maxHp(lvl), rec.hp + 0.3 * dt);
  // where to go
  let tx = pp.x, tz = pp.z, ty = pp.y, stop = e.fly ? 3 : 3.2;
  if (state === 'stay') { tx = e.pos.x; tz = e.pos.z; stop = 99; }
  else if (state === 'guard' && rec.gx) { tx = rec.gx; tz = rec.gz; ty = rec.gy; stop = 2; }
  else if (state === 'mine') stop = 2.5;
  else if (state === 'fight' && target && !pw.heal) { tx = target.pos.x; tz = target.pos.z; ty = target.pos.y; stop = Math.max(1.5, Math.min(reach, 6) - 1); }
  const dx = tx - e.pos.x, dz = tz - e.pos.z, hd = Math.hypot(dx, dz);
  const speed = (e.fly ? 9 : 5.5) * (hd > 10 ? 1.4 : 1);
  if (e.fly) {
    const side = state === 'follow' || state === 'mine' ? new THREE.Vector3(Math.cos(pl.yaw), 0, -Math.sin(pl.yaw)) : new THREE.Vector3();
    const slot = [...crew.keys()].indexOf(rec) - 1;
    const gx = (state === 'stay' ? e.pos.x : tx + side.x * 2.5 * slot) - e.pos.x, gz = (state === 'stay' ? e.pos.z : tz + side.z * 2.5 * slot) - e.pos.z;
    const gy = (state === 'stay' ? Math.max(0, surfaceY(e.pos.x, e.pos.z) + 1.5 - e.pos.y) : ty + 1.8 + Math.sin(e.animT * 1.3) * 0.4 - e.pos.y);
    const gl = Math.hypot(gx, gz) || 1;
    flyStep(e, dt, gx / gl * (gl > 1.5 ? Math.min(1, gl / 4) : 0), gz / gl * (gl > 1.5 ? Math.min(1, gl / 4) : 0), Math.max(-1, Math.min(1, gy)), speed, 5);
    return;
  }
  if (hd > stop) groundStep(e, dt, dx / hd, dz / hd, speed);
  else {
    e.wanderT -= dt;
    if (e.wanderT <= 0) { e.wanderT = 2 + rnd() * 3; const a = rnd() * 6.28; e.wx = rnd() < 0.6 ? 0 : Math.cos(a) * 0.5; e.wz = e.wx ? Math.sin(a) * 0.5 : 0; }
    groundStep(e, dt, state === 'stay' ? 0 : e.wx, state === 'stay' ? 0 : e.wz, speed * 0.5);
  }
}

// ---------- wild myths ----------
function wildAI(e, dt, ctx, d) {
  const wasAngry = e.angry > 0;
  e.angry = Math.max(0, e.angry - dt);
  e.powerCd = Math.max(0, e.powerCd - dt);
  e.hitCd = Math.max(0, e.hitCd - dt);
  const pp = ctx.player.body.pos;
  let wx = 0, wz = 0;
  if (e.angry > 0) {                                    // defend itself with ONE power, capped (a healer or mover just strikes)
    const pw = e.power.heal ? L.STRIKE : e.power;
    const reach = pw.kind === 'proj' ? 12 : Math.max(2.5, L.powerRadius(pw.fx)) + 1;
    if (d < reach && e.powerCd <= 0) {
      e.powerCd = L.cooldownOf(pw);
      if (!ctx.peaceful()) ctx.hurt(L.playerDamage(pw.fx), e.pos);
      beam(chest(e), { x: pp.x, y: pp.y + 1, z: pp.z }, pw.fx.color || 0xffffff);
      puff(chest(e), pw.fx.color || 0xffffff, 8, 1.2, 1, 0.2, 0.5);
    } else if (d > 3 && !e.fly && !e.sea) { wx = (pp.x - e.pos.x) / (d || 1); wz = (pp.z - e.pos.z) / (d || 1); }
  } else {
    e.wanderT -= dt;
    if (e.wanderT <= 0) { e.wanderT = 2 + rnd() * 4; const a = rnd() * 6.28; const go = rnd() < 0.5; e.wx = go ? Math.cos(a) : 0; e.wz = go ? Math.sin(a) : 0; }
    wx = e.wx * 0.5; wz = e.wz * 0.5;
  }
  const speed = e.angry > 0 ? 4.5 : 2.5;
  if (e.sea) seaStep(e, dt, wx, wz, speed);
  else if (e.fly) {
    const ground = surfaceY(e.pos.x, e.pos.z) + 1;
    const want = Math.max(ground + 3.5, e.sky ? e.pos.y : 0) + Math.sin(e.animT * 1.1) * 0.5;
    flyStep(e, dt, wx, wz, Math.max(-1, Math.min(1, want - e.pos.y)), speed, 3);
  } else groundStep(e, dt, wx, wz, speed);
  if (wasAngry && e.angry <= 0) setTag(e, e.wild.tame > 0 ? `${e.char.name} ${hearts(e.wild.tame, 5)}` : e.char.name);
}

function spawnWild(ctx, id, x, y, z, sky) {
  const e = makeEnt(id, x, y, z);
  e.wild = { id, tame: 0, hits: 0 };
  e.sky = !!sky;
  setTag(e, e.char.name);
  wilds.push(e);
  puff(chest(e), 0xc06bff, 8, 1, 1.5);
  return e;
}
// One try at a wild myth near the player.
function spawnTick(dt, ctx, dim) {
  spawnT -= dt;
  if (spawnT > 0) return;
  spawnT = L.SPAWN_EVERY;
  if (dim !== 'overworld' || wilds.length >= L.MAX_WILD) return;
  const pp = ctx.player.body.pos;
  const a = spawnRnd() * 6.28, d = 16 + spawnRnd() * 20;
  const x = Math.floor(pp.x + Math.cos(a) * d), z = Math.floor(pp.z + Math.sin(a) * d);
  const sy = surfaceY(x, z);
  if (sy < 1) return;
  const place = placeAround(pp.x, pp.z);
  const skyNear = locateSkyKingdom(pp.x, pp.z);
  const sky = !!skyNear && Math.hypot(skyNear.x - pp.x, skyNear.z - pp.z) < 90 && spawnRnd() < 0.5;
  const sea = !sky && sy < SEA;
  const env = { biome: biomeAt(x, z), sea, place: place ? place.id : null, sky, dim };
  const id = L.tryWild(env, spawnRnd, wilds.map(w => w.id), owned.map(r => r.id));
  if (!id) return;
  const fly = L.isFlyer(L.charOf(id));
  if (sky) {
    const sx = Math.floor(skyNear.x + (spawnRnd() - 0.5) * 50), sz = Math.floor(skyNear.z + (spawnRnd() - 0.5) * 50), sky_y = skyNear.y + 3 + spawnRnd() * 8;
    if (getBlock(sx, Math.floor(sky_y), sz) !== B.AIR) return;
    spawnWild(ctx, id, sx + 0.5, sky_y, sz + 0.5, true);
    return;
  }
  if (sea) { spawnWild(ctx, id, x + 0.5, SEA - 1, z + 0.5); return; }
  if (getBlock(x, sy + 1, z) !== B.AIR || getBlock(x, sy + 2, z) !== B.AIR) return;
  spawnWild(ctx, id, x + 0.5, sy + 1 + (fly ? 3 : 0), z + 0.5);
}

// ---------- riding ----------
function mount(e, ctx) {
  if (!L.canRide(e.id)) { ctx.toast(e.rec.name, 'This one cannot be ridden. Only flying creatures can.'); return; }
  riding = e; e.ridden = true;
  ctx.toast(`🐉 Riding ${e.rec.name}`, 'WASD flies, Space up, Shift down (land to get off). Left-click uses its power.');
}
function dismount() { if (riding) { riding.ridden = false; riding = null; } }
function rideStep(e, dt, input, ctx) {
  e.powerCd = Math.max(0, e.powerCd - dt);
  flyStep(e, dt, input.wx, input.wz, (input.jump ? 1 : 0) - (input.sneak ? 1 : 0), 9 * (input.sprint ? 1.4 : 1), 7);
  if (input.wx || input.wz) e.yaw = Math.atan2(input.wx, input.wz);
  const pl = ctx.player;
  pl.body.pos.set(e.pos.x, e.pos.y + 1.1 * e.scale, e.pos.z);
  pl.body.vel.set(0, 0, 0);
  pl.body.onGround = true;
  pl.fallPeak = pl.body.pos.y;
}

// ---------- per frame ----------
// Returns true while the player is riding a companion (main.js then lets it carry the player).
export function update(dt, input, ctx) {
  sceneRef = ctx.scene;
  updateBits(dt);
  const dim = ctx.dim(), pp = ctx.player.body.pos;
  if (dim !== lastDim) {
    for (const e of wilds) removeEnt(e);
    wilds.length = 0;
    for (const e of crew.values()) removeEnt(e);
    crew.clear();
    riding = null;
    lastDim = dim;
  }
  if (riding && (ctx.player.dead || !riding.rec.active)) dismount();
  const snk = !!input.sneak;
  if (riding && snk && !prevSneak && riding.onGround) dismount();           // Shift gets you off once it has landed
  prevSneak = snk;
  ensureCrew(ctx);
  for (let i = wilds.length - 1; i >= 0; i--) {
    const e = wilds[i], d = dist2(e.pos, pp);
    if (d > DESPAWN) { removeEnt(e); wilds.splice(i, 1); continue; }
    const before = e.pos.clone();
    e.animT += dt;
    wildAI(e, dt, ctx, d);
    sync(e, dt, before);
  }
  for (const [rec, e] of crew) {
    const before = e.pos.clone();
    e.animT += dt;
    if (e.ridden) rideStep(e, dt, input, ctx);
    else crewAI(e, dt, ctx);
    if (!rec.active) continue;                                              // (it fainted this frame: ensureCrew removes it)
    sync(e, dt, before);
    const label = `${rec.name} Lv${L.levelOf(rec.xp)}`;
    if (label !== e.tagText) setTag(e, label, '#ffd86b');
  }
  spawnTick(dt, ctx, dim);
  return !!riding;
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
function raycastEnts(o, d, maxD) {
  let best = null;
  for (const e of [...wilds, ...crew.values()]) {
    if (e.ridden) continue;
    const w = Math.max(e.half, 0.4);
    const t = rayBox(o, d, [e.pos.x - w, e.pos.y, e.pos.z - w], [e.pos.x + w, e.pos.y + e.height + 0.2, e.pos.z + w], maxD + e.half);
    if (t !== null && (!best || t < best.t)) best = { e, t };
  }
  return best;
}
function tameDone(e, ctx) {
  const rec = L.addCompanion(owned, e.id);
  if (!rec) { ctx.toast('📖 The Companion Book is full', 'Send one away first.'); return; }
  const status = L.summon(owned, rec);
  puff(chest(e), 0xff7be8, 16, 1.4, 2, 0.2, 1);
  const i = wilds.indexOf(e);
  removeEnt(e);
  if (i >= 0) wilds.splice(i, 1);
  ctx.toast(`💖 ${e.char.name} is your companion!`, status === 'ok' ? 'It follows you now. Press J for the Companion Book, M to give orders.' : 'It waits in the Companion Book (J). You already have 3 following.');
}
function wildClick(e, ctx) {
  const held = ctx.held(), off = L.offeringFor(e.id);
  if (held && off.items.includes(held.id)) {
    ctx.consume();
    const r = L.offer(e.wild, held.id);
    puff(chest(e), 0xff7be8, 8, 1, 1.5);
    setTag(e, `${e.char.name} ${hearts(e.wild.tame, 5)}`);
    if (r.tamed) tameDone(e, ctx);
    else ctx.toast(`💗 ${e.char.name} likes it!`, `${hearts(e.wild.tame, 5)}  A few more ${off.name} gifts.`);
    return true;
  }
  ctx.toast(`${e.char.name}${e.angry > 0 ? ' is cross!' : ''}`, `${e.char.blurb ? e.char.blurb.split('. ')[0] + '. ' : ''}It wants ${off.name} (right-click while holding it). ${hearts(e.wild.tame, 5)}`);
  return true;
}
function hitWild(e, ctx) {
  if (e.hitCd > 0) return;
  e.hitCd = 0.5;
  e.angry = 20;
  puff(chest(e), 0xff5050, 6, 0.8, 1);
  if (L.scare(e.wild)) {                                // hit three times: it flies off in sparkles
    puff(chest(e), 0xffffff, 16, 1.4, 2, 0.2, 1);
    ctx.toast(`${e.char.name} flew away`, 'Wild myths do not like being hit. Be kind next time!');
    removeEnt(e);
    wilds.splice(wilds.indexOf(e), 1);
  } else setTag(e, `${e.char.name} !`, '#ff9a9a');
}
export function use(info, ctx) {
  sceneRef = ctx.scene;
  if (riding) return false;
  const hit = raycastEnts(info.eye, info.dir, REACH);
  if (!hit || hit.t > info.blockT) return false;
  const e = hit.e;
  if (e.wild) return wildClick(e, ctx);
  if (ctx.sneaking() && L.canRide(e.id)) { mount(e, ctx); return true; }
  UI.openMenu(uiApi(ctx), e.rec);
  return true;
}
export function leftClick(info, ctx) {
  sceneRef = ctx.scene;
  if (riding) {                                          // a ridden companion uses its power on the nearest monster
    const e = riding, pw = e.power;
    if (e.powerCd > 0 || pw.heal || (ctx.noFight && ctx.noFight())) return false;
    const t = nearestHostile(e.pos, Math.min(14, reachOf(pw) + 2));
    if (!t) return false;
    const res = castOnMobs(e, ctx, t, L.levelOf(e.rec.xp));
    e.powerCd = L.cooldownOf(pw);
    if (res.hit) gainXp(e.rec, res.hit + res.kills * 3, ctx);
    return true;
  }
  const hit = raycastEnts(info.eye, info.dir, REACH);
  if (!hit || hit.t > info.blockT) return false;
  if (hit.e.wild) { hitWild(hit.e, ctx); return true; }
  ctx.toast(hit.e.rec.name, 'That is your friend! Right-click for orders.');
  return true;
}

// ---------- the book, orders and mining ----------
function uiApi(ctx) {
  return {
    list: () => owned,
    levelOf: rec => L.levelOf(rec.xp),
    maxHp: rec => L.maxHp(L.levelOf(rec.xp)),
    pause: () => ctx.pause(),
    toast: ctx.toast,
    canRide: rec => L.canRide(rec.id),
    summon(rec) {
      const r = L.summon(owned, rec);
      if (r === 'full') ctx.toast('🐾 Three are already with you', 'Send one home first.');
      else if (r === 'ok') ensureCrew(ctx);
      return r;
    },
    home(rec) { L.sendHome(rec); ensureCrew(ctx); },
    rename(rec, name) { rec.name = L.cleanName(name, rec.name); },
    order(rec, state) { L.setState(rec, state, ctx.player.body.pos); },
    ride(rec) { const e = crew.get(rec); if (e) mount(e, ctx); },
  };
}
export function toggleBook(ctx) { sceneRef = ctx.scene; if (UI.isOpen()) UI.close(); else UI.openBook(uiApi(ctx)); }
export const isBookOpen = () => UI.isOpen();
// M: give every companion that follows you the next order.
export function cycleOrder(ctx) {
  const act = L.activeOf(owned);
  if (!act.length) { ctx.toast('🐾 No companions with you', 'Tame a wild myth, then press J to bring it out.'); return; }
  const next = L.nextState(act[0].state);
  for (const r of act) L.setState(r, next, ctx.player.body.pos);
  ctx.toast(`🐾 Orders: ${L.STATE_LABEL[next]}`, act.map(r => r.name).join(', '));
}
// Helpers that are told to Help mine sometimes find an extra drop: how many extra copies of a mined block's drop (0 to 2).
export function mineBonus(ctx) {
  let extra = 0;
  for (const [rec, e] of crew) {
    if (rec.state !== 'mine' || !rec.active || dist2(e.pos, ctx.player.body.pos) > 12) continue;
    if (rnd() < 0.1 + 0.02 * L.levelOf(rec.xp)) { extra++; puff(chest(e), 0xffe14a, 5, 0.6, 1.2); }
    mineXpT -= 1;
    if (mineXpT <= 0) { mineXpT = 6; gainXp(rec, 1, ctx); }
  }
  return Math.min(2, extra);
}

// ---------- saving, multiplayer, commands ----------
export const exportState = () => L.packAll(owned);
export function clear(scene) {
  for (const e of wilds) scene.remove(e.group);
  for (const e of crew.values()) scene.remove(e.group);
  for (const q of bits) scene.remove(q.mesh);
  wilds.length = 0; crew.clear(); bits.length = 0;
  owned = []; riding = null; lastDim = null; sceneRef = scene;
  UI.close();
}
export function importState(scene, data) {
  clear(scene);
  owned = L.unpackAll(data);
  spawnRnd = L.seededRnd((worldSeed() ^ 0x5bd1e995) >>> 0);
}
export function presenceExtra() {
  const s = L.packPresence(owned);
  return s ? { mc: s } : {};
}
export const wildCount = () => wilds.length;
export const ownedList = () => owned;
export const isRiding = () => !!riding;
export function dropRider() { dismount(); }

// /companion list | wild <character> | tame <character> | level <n>
export function command(sub, ctx, arg) {
  sceneRef = ctx.scene;
  const pp = ctx.player.body.pos;
  if (sub === 'list' || !sub) return [`${owned.length} companions (${L.activeOf(owned).length} out), ${wilds.length} wild myths loaded: ` + owned.map(r => `${r.name} Lv${L.levelOf(r.xp)}`).join(', ')];
  const id = (arg || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (sub === 'wild') {
    if (!L.isCompanionId(id)) return [`No such character "${arg || ''}". Try /companion wild dragon`];
    const fly = L.isFlyer(L.charOf(id)), x = Math.floor(pp.x + 4), z = Math.floor(pp.z);
    const e = spawnWild(ctx, id, x + 0.5, Math.max(surfaceY(x, z) + 1, L.SEA_IDS.has(id) ? SEA - 1 : 0) + (fly ? 2 : 0), z + 0.5);
    return [`A wild ${e.char.name} appeared. It wants ${L.offeringFor(id).name}.`];
  }
  if (sub === 'tame') {
    if (!L.isCompanionId(id)) return [`No such character "${arg || ''}".`];
    const rec = L.addCompanion(owned, id);
    if (!rec) return [`You already have ${L.nameOf(id)} (or the book is full).`];
    L.summon(owned, rec); ensureCrew(ctx);
    return [`${rec.name} is your companion now.`];
  }
  if (sub === 'level') {
    const act = L.activeOf(owned);
    for (const r of act) L.addXp(r, L.xpForLevel(Math.max(2, Math.min(L.MAX_LEVEL, Number(arg) || 2))) - r.xp);
    return [`${act.length} active companions set to level ${Math.max(2, Math.min(L.MAX_LEVEL, Number(arg) || 2))}.`];
  }
  return ['Usage: /companion list | wild <character> | tame <character> | level <n>'];
}
