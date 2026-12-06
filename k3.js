// K3 Weapons and armour at run time: thrown and shot things (boomerang, pebbles, water, snowballs, ninja stars, lightning spear),
// the melee tricks (whip, lance, hammer, ice sword), and what the suits and costumes do. Numbers and rules: k3logic.js.
// main.js gives us a ctx; the rest we import.
import * as THREE from 'three';
import { isSolid } from './world.js';
import { B } from './blocks.js';
import { I } from './items.js';
import { mobsWithin, hitMob, hostilesWithin } from './mobs.js';
import { fxBurst, fxSpawn } from './fx.js';
import { K3_I, K3_DUR } from './k3items.js';
import * as L from './k3logic.js';

let ctx = null, scene = null;
const shots = [];                     // things in the air: { mesh, pos, vel, kind, life, grav, dmg }
let boom = null;                      // the boomerang in flight
let fuel = L.JET.fuel, fuelMsg = 0, jetOn = false;
let ridingNow = false, lastPos = null, speedNow = 0;
let bon = L.bonuses([]);              // what you wear, refreshed every frame

export function init(scn, c) { scene = scn; ctx = c; }
export function clear() {
  for (const s of shots) scene.remove(s.mesh);
  shots.length = 0;
  if (boom) scene.remove(boom.mesh);
  boom = null; fuel = L.JET.fuel; jetOn = false;
}
export const noteRiding = r => { ridingNow = !!r; };

// ---------- small helpers ----------
const held = () => { const s = ctx.held(); return s ? s.id : 0; };
const creative = () => ctx.gamemode() === 'creative';
const cdKey = id => `k3:${id}`;
const ready = id => (ctx.player().cd[cdKey(id)] || 0) <= 0;
const setCd = (id, s) => { ctx.player().cd[cdKey(id)] = s; };
const wait = (id, name) => { const w = Math.ceil(ctx.player().cd[cdKey(id)] || 0); ctx.toast(`⏳ ${name} is recharging`, `Ready in ${w} second${w === 1 ? '' : 's'}.`); };
const wear = n => { if (K3_DUR[held()]) ctx.wearHeld(n); };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- what you wear ----------
export const bonusNow = () => bon;
export const swingMul = () => bon.swingMul;
export const meleeMul = () => bon.meleeMul;
export const spellCdMul = () => bon.spellCdMul;
export const boatMul = () => bon.boatMul;
export const invisible = () => bon.invisible;
export const invisRange = () => L.INVIS_RANGE;
export const waterBreathing = () => bon.waterBreath;
export const walkMul = swimming => (swimming ? bon.swimMul : 1) * L.spaceWalkMul(bon, ctx.dimension());
export const jumpMul = () => L.spaceJumpMul(bon, ctx.dimension());
export const reachBonus = () => (held() === K3_I.WHIP ? L.WHIP.reach : 0);

// Extra melee damage from what is in your hand (the Lance, when you charge on a mount).
export function meleeAdd() {
  if (held() !== K3_I.LANCE) return 0;
  return L.lanceDamage(ridingNow, speedNow) - L.LANCE.base;
}

// ---------- right click ----------
const eye = () => ctx.eyePos().clone();
const dirv = () => ctx.lookDir().clone().normalize();
export function use(id) {
  switch (id) {
    case K3_I.BOOMERANG: return throwBoomerang();
    case K3_I.SLINGSHOT: return shootSling();
    case K3_I.WATER_GUN: return true;                         // the stream comes from update() while you hold the button
    case K3_I.SNOWBALL_CANNON: return fireCannon();
    case K3_I.NINJA_STAR: return throwStar();
    case K3_I.LIGHTNING_SPEAR: return throwSpear();
    default: return false;
  }
}

function addShot(kind, from, vel, o) {
  const mesh = new THREE.Mesh(o.geo, o.mat);
  mesh.position.copy(from);
  scene.add(mesh);
  shots.push({ mesh, pos: from.clone(), vel: vel.clone(), kind, life: o.life || 3, grav: o.grav ?? 10, dmg: o.dmg || 0, push: o.push || 0, spin: !!o.spin });
}
const geoBox = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const MATS = {};
const mat = c => (MATS[c] = MATS[c] || new THREE.MeshBasicMaterial({ color: c }));

function throwBoomerang() {
  if (boom) return true;
  if (!ready(K3_I.BOOMERANG)) { wait(K3_I.BOOMERANG, 'Boomerang'); return true; }
  const mesh = new THREE.Mesh(geoBox(0.7, 0.08, 0.2), mat(0xc98a2b));
  const from = eye(), d = dirv();
  scene.add(mesh);
  boom = { mesh, from, dir: d, t: 0, hit: new Set(), pos: from.clone() };
  setCd(K3_I.BOOMERANG, L.BOOMERANG.cd + L.boomerangOutTime() * 2);
  return true;
}
function shootSling() {
  if (!ready(K3_I.SLINGSHOT)) return true;
  if (!creative() && !ctx.takeItem(B.COBBLE)) { ctx.toast('🪨 Slingshot', 'You need Cobblestone for pebbles.'); return true; }
  const d = dirv();
  addShot('pebble', eye().addScaledVector(d, 0.5), d.multiplyScalar(L.SLINGSHOT.speed), { geo: geoBox(0.12, 0.12, 0.12), mat: mat(0x8a8a8a), dmg: L.SLINGSHOT.dmg, grav: 14, life: 3 });
  setCd(K3_I.SLINGSHOT, L.SLINGSHOT.cd);
  wear(1);
  return true;
}
function fireCannon() {
  if (!ready(K3_I.SNOWBALL_CANNON)) { wait(K3_I.SNOWBALL_CANNON, 'Snowball Cannon'); return true; }
  if (!creative() && !ctx.takeItem(I.SNOWBALL)) { ctx.toast('❄️ Snowball Cannon', 'You need a Snowball to load it.'); return true; }
  const o = eye();
  for (const v of L.fan(dirv(), L.SNOW_CANNON.count, L.SNOW_CANNON.spread)) {
    addShot('snow', o.clone().addScaledVector(v, 0.6), new THREE.Vector3(v.x, v.y, v.z).multiplyScalar(L.SNOW_CANNON.speed), { geo: geoBox(0.2, 0.2, 0.2), mat: mat(0xffffff), dmg: L.SNOW_CANNON.dmg, push: L.SNOW_CANNON.push, grav: 8, life: 2.5 });
  }
  setCd(K3_I.SNOWBALL_CANNON, L.SNOW_CANNON.cd);
  wear(1);
  return true;
}
function throwStar() {
  if (!ready(K3_I.NINJA_STAR)) return true;
  if (!creative() && !ctx.takeItem(K3_I.NINJA_STAR)) return true;
  const d = dirv();
  addShot('star', eye().addScaledVector(d, 0.5), d.multiplyScalar(L.NINJA.speed), { geo: geoBox(0.3, 0.03, 0.3), mat: mat(0x3b3f48), dmg: L.NINJA.dmg, grav: 4, life: 2.5, spin: true });
  setCd(K3_I.NINJA_STAR, L.NINJA.cd);
  return true;
}
function throwSpear() {
  if (!ready(K3_I.LIGHTNING_SPEAR)) { wait(K3_I.LIGHTNING_SPEAR, 'Lightning Spear'); return true; }
  const d = dirv();
  addShot('lspear', eye().addScaledVector(d, 0.6), d.multiplyScalar(L.LSPEAR.speed), { geo: geoBox(0.08, 0.08, 1.1), mat: mat(0xffe14a), dmg: L.LSPEAR.dmg, grav: 6, life: 3 });
  setCd(K3_I.LIGHTNING_SPEAR, L.LSPEAR.cd);            // the spear comes back to your hand at once: you throw its lightning
  wear(1);
  return true;
}

// ---------- melee tricks (main.js calls this after a hit on a monster) ----------
export function afterMelee(m, id, from) {
  if (!m || m.hp === undefined) return;
  if (id === K3_I.ICE_SWORD) {
    m.slowT = Math.max(m.slowT || 0, L.ICE_SWORD.slow); m.slowMul = Math.min(m.slowMul < 1 && m.slowT > 0 ? m.slowMul : 1, L.ICE_SWORD.mul);
    fxBurst(m.pos.x, m.pos.y + m.height / 2, m.pos.z, 10, 0xbfeaff, 3, 0.7);
  } else if (id === K3_I.WHIP) {
    const v = L.pullVec(m.pos.x, m.pos.z, from.x, from.z, L.WHIP.pull);
    m.kx = v.kx; m.kz = v.kz; m.knockT = 0.25;
    fxBurst(m.pos.x, m.pos.y + 1, m.pos.z, 6, 0xc99a5a, 2, 0.4);
  } else if (id === K3_I.SHOCKWAVE_HAMMER && ready(id)) {
    setCd(id, L.HAMMER.cd);
    for (const o of hostilesWithin(m.pos, L.HAMMER.radius)) {
      if (o === m) continue;
      hitMob(o, L.HAMMER.dmg, m.pos);
    }
    ring(m.pos.x, m.pos.y + 0.2, m.pos.z, L.HAMMER.radius, 0xf5b52a);
  }
  wear(1);
}
function ring(x, y, z, r, color) {
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2;
    fxSpawn(x + Math.cos(a) * r * 0.3, y, z + Math.sin(a) * r * 0.3, Math.cos(a) * r * 1.6, 1.2, Math.sin(a) * r * 1.6, color, 0.5, 6);
  }
}
// A small lightning flash where the spear lands: a thin bright column (no damage of its own, no fire).
function bolt(x, y, z) {
  const m = new THREE.Mesh(geoBox(0.12, 6, 0.12), new THREE.MeshBasicMaterial({ color: 0xfff6a0, transparent: true, opacity: 0.9, depthWrite: false }));
  m.position.set(x, y + 3, z);
  scene.add(m);
  shots.push({ mesh: m, pos: m.position.clone(), vel: new THREE.Vector3(), kind: 'flash', life: 0.18, grav: 0, dmg: 0, push: 0 });
  fxBurst(x, y + 0.3, z, 14, 0xffe14a, 4, 0.5);
}

// ---------- moving things ----------
const hitsBox = (p, m) => Math.abs(p.x - m.pos.x) < m.half + 0.2 && Math.abs(p.z - m.pos.z) < m.half + 0.2 && p.y > m.pos.y - 0.2 && p.y < m.pos.y + m.height + 0.2;
function strike(s, m) {
  const from = { x: s.pos.x - s.vel.x * 0.2, z: s.pos.z - s.vel.z * 0.2, y: s.pos.y };
  if (s.dmg > 0) hitMob(m, s.dmg, from);
  const v = L.pushVec(m.pos.x, m.pos.z, from.x, from.z, s.push || L.WATER_GUN.push);
  if (s.push || s.dmg === 0) { m.kx = v.kx; m.kz = v.kz; m.knockT = 0.3; }
}
export function update(dt) {
  if (!ctx) return;
  const p = ctx.body().pos;
  if (lastPos) speedNow = Math.hypot(p.x - lastPos.x, p.z - lastPos.z) / Math.max(dt, 1e-3);
  lastPos = { x: p.x, z: p.z };
  bon = L.bonuses(ctx.worn());
  if (held() === K3_I.WATER_GUN && ctx.mouseRight() && ctx.active() && ready(K3_I.WATER_GUN)) squirt();
  if (boom) stepBoomerang(dt);
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.life -= dt;
    let done = s.life <= 0;
    if (!done && s.kind !== 'flash') done = stepShot(s, dt);
    if (done) {
      if (s.kind === 'lspear') bolt(s.pos.x, s.pos.y, s.pos.z);
      scene.remove(s.mesh); shots.splice(i, 1);
    }
  }
}
function squirt() {
  setCd(K3_I.WATER_GUN, L.WATER_GUN.cd);
  const d = dirv();
  d.x += (Math.random() - 0.5) * 0.06; d.z += (Math.random() - 0.5) * 0.06;
  d.normalize();
  addShot('water', eye().addScaledVector(d, 0.6).add(new THREE.Vector3(0, -0.2, 0)), d.multiplyScalar(L.WATER_GUN.speed), { geo: geoBox(0.1, 0.1, 0.1), mat: mat(0x4fb4ff), dmg: 0, grav: 10, life: L.WATER_GUN.life });
}
function stepShot(s, dt) {
  // two small steps a frame so a fast one can't skip through a thin wall
  for (let k = 0; k < 2; k++) {
    s.vel.y -= s.grav * dt / 2;
    s.pos.addScaledVector(s.vel, dt / 2);
    if (isSolid(Math.floor(s.pos.x), Math.floor(s.pos.y), Math.floor(s.pos.z))) {
      if (s.kind === 'water') puff(s);
      return true;
    }
    const m = mobsWithin(s.pos, 1).find(o => hitsBox(s.pos, o));
    if (m) {
      if (s.kind === 'water') { m.burnT = 0; m.waterT = 1; }
      strike(s, m);
      fxBurst(s.pos.x, s.pos.y, s.pos.z, s.kind === 'water' ? 4 : 6, s.kind === 'water' ? 0x4fb4ff : 0xdddddd, 2, 0.4);
      return true;
    }
  }
  if (s.kind === 'water' && Math.random() < 0.4) fxSpawn(s.pos.x, s.pos.y, s.pos.z, 0, 0, 0, 0x7fd0ff, 0.3, 6);
  s.mesh.position.copy(s.pos);
  if (s.spin) s.mesh.rotation.y += dt * 25;
  else if (s.kind !== 'water') s.mesh.lookAt(s.pos.x + s.vel.x, s.pos.y + s.vel.y, s.pos.z + s.vel.z);
  return false;
}
// Water that hits a block puts out a fire next to it (and drips).
function puff(s) {
  fxBurst(s.pos.x, s.pos.y, s.pos.z, 3, 0x7fd0ff, 1.5, 0.3);
  const near = ctx.player().burnT > 0 && Math.hypot(s.pos.x - ctx.body().pos.x, s.pos.z - ctx.body().pos.z) < 2.2;
  if (near) ctx.player().burnT = 0;                        // spray a wall right beside you and you are out of the flames
}

function stepBoomerang(dt) {
  const b = boom, target = ctx.eyePos();
  b.t += dt;
  const out = b.t <= L.boomerangOutTime();
  const pos = b.pos.clone();
  if (out) pos.copy(b.from).addScaledVector(b.dir, L.boomerangDist(b.t).dist);
  else {
    if (!b.turned) { b.turned = true; b.hit.clear(); }
    pos.addScaledVector(target.clone().sub(pos).normalize(), L.BOOMERANG.backSpeed * dt);
  }
  if (out && isSolid(Math.floor(pos.x), Math.floor(pos.y), Math.floor(pos.z))) { b.t = L.boomerangOutTime() + 1e-3; pos.copy(b.pos); }   // bounced off a wall: come back
  b.pos.copy(pos);
  b.mesh.position.copy(pos);
  b.mesh.rotation.y += dt * 30;
  for (const m of mobsWithin(pos, 1)) {
    if (b.hit.has(m) || !hitsBox(pos, m)) continue;
    b.hit.add(m);
    hitMob(m, L.BOOMERANG.dmg, { x: pos.x - b.dir.x, z: pos.z - b.dir.z, y: pos.y });
    wear(1);
  }
  if ((!out && pos.distanceTo(target) < 1.2) || b.t > L.BOOMERANG.maxT) { scene.remove(b.mesh); boom = null; }
}

// ---------- the body: Superhero Cape, Jetpack Armour, Space Suit (main.js calls this after the usual movement) ----------
export function move(dt, jump, sneak) {
  if (!ctx) return;
  const body = ctx.body(), p = ctx.player();
  if (p.flying || p.dead) return;
  if (bon.slowFall && body.vel.y < -L.SLOW_FALL_SPEED) { body.vel.y = L.slowFallVel(body.vel.y); }
  if (bon.slowFall && body.vel.y < -1) p.fallPeak = body.pos.y;                       // a soft landing
  if (bon.spaceSuit && L.isSpaceWorld(ctx.dimension())) p.fallPeak = body.pos.y;     // low gravity under control: no fall damage up there
  if (!bon.jetpack) { jetOn = false; return; }
  const r = L.jetStep(creative() ? L.JET.fuel : fuel, dt, { jump, sneak, onGround: body.onGround });
  if (!creative()) fuel = r.fuel;
  if (r.vy !== null) {
    body.vel.y += (r.vy - body.vel.y) * Math.min(1, L.JET.accel * dt);
    p.fallPeak = body.pos.y;
    for (let i = 0; i < 2; i++) fxSpawn(body.pos.x + (Math.random() - 0.5) * 0.4, body.pos.y + 0.6, body.pos.z + (Math.random() - 0.5) * 0.4, 0, -3, 0, Math.random() < 0.5 ? 0xff8a1a : 0xffd24a, 0.3, 2);
  }
  jetOn = r.thrusting;
  fuelMsg = Math.max(0, fuelMsg - dt);
  if (fuel <= 0 && jump && !body.onGround && fuelMsg <= 0) { ctx.toast('🚀 Jetpack Armour is out of fuel', 'Land to fill it up again.'); fuelMsg = 4; }
}
export const fuelPercent = () => (bon.jetpack ? Math.round(fuel / L.JET.fuel * 100) : -1);
