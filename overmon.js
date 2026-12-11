// Overmon in the world (game side): wild Overmon that spawn by biome, catching with a Catch Orb, your squad of 3 that follows you and
// fights monsters, Orb Stops, Overmon Arenas and the key O screen. Rules are in overmonlogic.js, screens in overmonui.js, models in
// overmonmodel.js, the places in overmonplaces.js. main.js calls the functions at the bottom.
import * as THREE from 'three';
import { getBlock, isSolid, moveBody, surfaceY, SEA, biomeAt, overmonPlacesWithin, findOvermonPlace, overmonKeepersNear, findOvermonKeeper, BIOME_NAMES } from './world.js';
import { B } from './blocks.js';
import { I } from './items.js';
import * as Mobs from './mobs.js';
import * as L from './overmonlogic.js';
import * as K from './overmonkeeper.js';
import * as CMD from './overmoncmd.js';
import * as OR from './overmonorb.js';
import * as TH from './overmonthrow.js';
import * as UI from './overmonui.js';
import { buildOvermon, animateOvermon, nameTagSprite } from './overmonmodel.js';

const { SP } = L;
const GRAVITY = 26, REACH = 4.5, DESPAWN_RANGE = 96;
const rnd = Math.random;
const ORB = () => I.CATCH_ORB;
const nowSec = () => Date.now() / 1000;

let st = L.newState();                    // the saved part
const wilds = [];                         // wild Overmon in the world
const squad = [];                         // your squad's bodies: { uid, f (fighter), ... }
const fighters = new Map();               // uid -> { hp, max, faint } (kept while the squad changes)
const shots = [];                         // little bolts flying to a target
let orbT = 0, offerT = 3, order = 'follow', target = null, mineQ = [], mineT = 0, mineWait = 0, mined = 0, armed = null, animalsOk = false, prevPP = null, snapNext = true, checkT = 0;
let sceneRef = null, spawnT = 3, lastDim = null, squadKey = '', arenaLock = null, arenaT = 0, ctxRef = null;

// ---------- bodies ----------
function makeBody(spId, x, y, z, yaw = 0) {
  const group = buildOvermon(spId);
  sceneRef.add(group);
  group.position.set(x, y, z);
  return { group, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), half: 0.4, height: group.userData.height, onGround: false, bumpX: false, bumpZ: false,
    yaw, animT: rnd() * 10, speedNow: 0, wanderT: 0, wx: 0, wz: 0 };
}
function dropBody(b) { if (sceneRef) sceneRef.remove(b.group); }
function setTag(b, text) {
  if (b.tag) { b.group.remove(b.tag); if (b.tag.material.map) b.tag.material.map.dispose(); b.tag.material.dispose(); }
  b.tag = nameTagSprite(text);
  if (b.tag) { b.tag.position.y = b.height + 0.35; b.group.add(b.tag); }
  b.tagText = text;
}
const waterAt = (x, y, z) => getBlock(Math.floor(x), Math.floor(y), Math.floor(z)) === B.WATER;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Walk and fall. (wx, wz) is the wanted direction (unit or 0).
function landStep(b, dt, wx, wz, speed) {
  const k = Math.min(1, 10 * dt);
  b.vel.x += (wx * speed - b.vel.x) * k; b.vel.z += (wz * speed - b.vel.z) * k;
  b.vel.y = Math.max(b.vel.y - GRAVITY * dt, -30);
  if (waterAt(b.pos.x, b.pos.y + b.height * 0.4, b.pos.z)) b.vel.y = Math.max(b.vel.y, 2.4);      // swim up
  moveBody(b, dt);
  if (b.onGround && b.vel.y < 0) b.vel.y = 0;
  if (b.onGround && (b.bumpX || b.bumpZ) && (wx || wz)) {                                           // hop up steps
    if (b.maxStep) { const h = TH.stepAhead(isSolid, b.pos.x, b.pos.y, b.pos.z, wx, wz, b.maxStep); if (h > 0) b.vel.y = TH.jumpSpeed(h); }   // squad: jump the height it needs
    else b.vel.y = 7.5;
  }
  b.speedNow = Math.hypot(b.vel.x, b.vel.z);
}

// ---------- wild Overmon ----------
function addWild(spId, lvl, x, y, z, float = false) {
  const b = makeBody(spId, x, y, z, rnd() * 6.28);
  b.rec = { sp: spId, lvl }; b.float = float; b.baseY = y; b.f = L.newFighter(b.rec); b.angry = 0; b.atkCd = 0;
  setTag(b, `${SP[spId].name} Lv${lvl}`);
  wilds.push(b);
  return b;
}
function removeWild(b) { dropBody(b); const i = wilds.indexOf(b); if (i >= 0) wilds.splice(i, 1); }
// A wild Overmon that was hit fights back: it goes for the nearest squad member with its element moves.
function wildFight(b, dt, ctx) {
  b.angry -= dt; b.atkCd = Math.max(0, b.atkCd - dt);
  let tg = null, bd = 14;
  for (const s of squad) { const d = flat(s.pos, b.pos); if (s.f.faint <= 0 && d < bd) { bd = d; tg = s; } }
  if (!tg) return false;
  const sp = SP[b.rec.sp], ranged = L.isRanged(sp), reach = ranged ? CMD.WILD_RANGED_RANGE : CMD.WILD_ATTACK_RANGE;
  const dx = tg.pos.x - b.pos.x, dz = tg.pos.z - b.pos.z, d = Math.hypot(dx, dz) || 1;
  b.yaw = Math.atan2(dx, dz);
  if (d > reach) { if (b.float) { b.speedNow = 0; return true; } landStep(b, dt, dx / d, dz / d, 1.6 + sp.spd / 50); return true; }
  landStep(b, dt, 0, 0, 0);
  if (b.atkCd <= 0 && Math.abs(tg.pos.y - b.pos.y) < 3) {
    b.atkCd = CMD.WILD_COOLDOWN;
    if (ranged) shot(new THREE.Vector3(b.pos.x, b.pos.y + 0.7, b.pos.z), new THREE.Vector3(tg.pos.x, tg.pos.y + 0.6, tg.pos.z), L.EL_COLOR[sp.el]);
    if (L.hurtFighter(tg.f, CMD.wildMove(b.rec, tg.m))) ctx.toast('💤 Fainted', `${SP[tg.m.sp].name} needs a rest. It comes back in ${L.FAINT_SECONDS} seconds.`);
  }
  return true;
}
function wildAI(b, dt, ppos) {
  const hd = flat(b.pos, ppos);
  if (hd < 3.5) {                                            // curious: look at you and stand still
    b.yaw = Math.atan2(ppos.x - b.pos.x, ppos.z - b.pos.z);
    if (b.float) { b.speedNow = 0; return; }
    landStep(b, dt, 0, 0, 0);
    return;
  }
  b.wanderT -= dt;
  if (b.wanderT <= 0) { b.wanderT = 1.5 + rnd() * 3; const a = rnd() * 6.28; b.wx = rnd() < 0.4 ? 0 : Math.cos(a); b.wz = b.wx ? Math.sin(a) : 0; }
  const sp = SP[b.rec.sp], speed = 0.9 + sp.spd / 70;
  if (b.float) {                                             // a Tide Overmon bobbing on the sea
    const nx = b.pos.x + b.wx * 1.2, nz = b.pos.z + b.wz * 1.2;
    if (!waterAt(nx, SEA - 1, nz)) { b.wx = -b.wx; b.wz = -b.wz; b.wanderT = Math.min(b.wanderT, 0.6); }
    b.pos.x += b.wx * speed * 0.5 * dt; b.pos.z += b.wz * speed * 0.5 * dt;
    b.pos.y = b.baseY + Math.sin(b.animT * 2) * 0.08;
    b.speedNow = Math.hypot(b.wx, b.wz) * 0.5;
    if (b.wx || b.wz) b.yaw = Math.atan2(b.wx, b.wz);
    return;
  }
  if (waterAt(b.pos.x + b.wx * 1.2, b.pos.y, b.pos.z + b.wz * 1.2) && !waterAt(b.pos.x, b.pos.y, b.pos.z)) { b.wx = -b.wx; b.wz = -b.wz; }   // stay out of lakes
  if (b.wx || b.wz) b.yaw = Math.atan2(b.wx, b.wz);
  landStep(b, dt, b.wx, b.wz, speed);
}
// A random spot near the player and the elements that live there: { x, y, z, els, float } or null.
function sampleSpot(ppos, ctx, dim) {
  const a = rnd() * 6.28, d = 14 + rnd() * 18;
  const x = Math.floor(ppos.x + Math.cos(a) * d), z = Math.floor(ppos.z + Math.sin(a) * d);
  const base = { dim, storm: ctx.storm() };
  if (dim === 'nether') {                                    // find a floor with two blocks of air above, near the player's height
    for (let y = Math.floor(ppos.y) + 6; y >= Math.max(2, Math.floor(ppos.y) - 8); y--) {
      if (isSolid(x, y - 1, z) && getBlock(x, y, z) === B.AIR && getBlock(x, y + 1, z) === B.AIR) return { x, y, z, els: L.elementsAt(base), float: false };
    }
    return null;
  }
  if (dim !== 'overworld') return null;
  const sy = surfaceY(x, z);
  if (sy < 1) return null;
  const biome = biomeAt(x, z);
  if (rnd() < 0.3 && sy >= 12) {                             // under the ground: Stone Overmon
    const y = 4 + Math.floor(rnd() * (sy - 8));
    if (getBlock(x, y, z) !== B.AIR || !isSolid(x, y - 1, z) || getBlock(x, y + 1, z) !== B.AIR) return null;
    return { x, y, z, els: L.elementsAt({ ...base, biome, cave: true, deep: y < 16 }), float: false };
  }
  if (sy < SEA) {                                            // the sea: Tide Overmon float on top
    if (getBlock(x, SEA - 1, z) !== B.WATER) return null;
    return { x, y: SEA - 0.15, z, els: ['tide'], float: true };
  }
  if (getBlock(x, sy + 1, z) !== B.AIR) return null;         // not under trees
  return { x, y: sy + 1, z, els: L.elementsAt({ ...base, biome, beach: sy <= SEA + 1 }), float: false };
}
function spawnTick(dt, ctx, dim, ppos) {
  spawnT -= dt;
  if (spawnT > 0) return;
  spawnT = 2.5 * K.spawnMul(st);
  if (wilds.filter(w => flat(w.pos, ppos) < L.WILD_RANGE).length >= L.WILD_CAP || rnd() < K.spawnSkip(st)) return;
  const s = sampleSpot(ppos, ctx, dim);
  if (!s || !s.els.length) return;
  const sp = L.pickSpecies(K.withSwimmer(st, s.els), rnd);
  addWild(sp.id, L.wildLevel(L.squadTopLevel(st), rnd), s.x + 0.5, s.y, s.z + 0.5, s.float);
}

// ---------- your squad ----------
function fighterOf(m) {
  let f = fighters.get(m.uid);
  if (!f || f.max !== L.statOf(m, 'hp')) { const hp = f ? f.hp / f.max : 1; f = L.newFighter(m); f.hp = Math.max(1, Math.round(f.max * hp)); fighters.set(m.uid, f); }
  return f;
}
function syncSquad(ctx) {
  const key = st.squad.join(',') + '|' + st.team.map(m => m.uid + ':' + m.sp + ':' + m.lvl).join(',');
  if (key === squadKey) return;
  squadKey = key;
  for (const s of squad) dropBody(s);
  squad.length = 0;
  const p = ctx.player.body.pos;
  L.squadMons(st).forEach((m, i) => {
    const b = makeBody(m.sp, p.x + (i - 1) * 1.5, p.y, p.z + 1.5, 0);
    b.uid = m.uid; b.m = m; b.f = fighterOf(m); b.atkCd = rnd() * 0.5; b.maxStep = TH.jumpBlocks(SP[m.sp]); b.watch = TH.newWatch();
    setTag(b, `${SP[m.sp].name} Lv${m.lvl}`);
    squad.push(b);
  });
}
// Overmon Orbs in the bag: new Overmon get an orb, orbs show level and "out", Overmon whose orb left the bag come home.
function bagOf(ctx) { const bag = ctx.inventory ? [...ctx.inventory()] : []; const c = ctx.cursor && ctx.cursor(); if (c) bag.push(c); return bag; }
function reconcileOrbs(ctx) {
  if (!ctx.inventory || !st.started) return;
  OR.reconcile(st, bagOf(ctx), s => ctx.addStack(s));
}
const changed = ctx => { reconcileOrbs(ctx); syncSquad(ctx); };
// Right-click an Overmon Orb in your hand: send it out or recall it. Returns true when it was an orb.
export function useOrbItem(stack, ctx) {
  if (!OR.isOrbStack(stack)) return false;
  sceneRef = ctx.scene;
  const r = OR.useOrb(st, stack);
  ctx.toast(r.action === 'recall' ? '🔴 Recalled' : r.ok ? '⚪ Overmon out!' : '🐾 Orb', r.text);
  if (r.ok) { reconcileOrbs(ctx); syncSquad(ctx); }
  return true;
}
// ---------- throwing orbs (Q) ----------
const thrown = [];                        // orbs in flight or resting where they landed: { p, mesh, kind: 'catch' | 'own', stack, rest }
function orbMesh(top) {
  const g = new THREE.Group(), r = 0.17;
  const a = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: top }));
  const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.03, 14), new THREE.MeshBasicMaterial({ color: 0x222222 }));
  g.add(a, b, band);
  return g;
}
function dropThrown(t) {
  if (sceneRef) sceneRef.remove(t.mesh);
  t.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
}
// Q with an orb in your hand. A Catch Orb flies forward in an arc: it catches a wild Overmon it hits and lands (never lost) if it misses.
// One of your Overmon's orbs sends it out where it lands (or recalls it at once if it is already out). info: { eye, dir }. Returns true when it was an orb.
export function throwOrb(stack, info, ctx) {
  if (!stack) return false;
  const own = OR.isOrbStack(stack);
  if (!own && stack.id !== ORB()) return false;
  sceneRef = ctx.scene;
  if (UI.isOpen()) return true;
  if (own && (st.squad.includes(stack.om.uid) || st.squad.length >= L.SQUAD_MAX || !L.monOf(st, stack.om.uid))) return useOrbItem(stack, ctx);
  const sp = own && L.monOf(st, stack.om.uid) ? SP[L.monOf(st, stack.om.uid).sp] : null;
  const mesh = orbMesh(sp ? new THREE.Color(sp.col) : 0xe03030);
  const p = TH.newThrow(info.eye, info.dir);
  mesh.position.set(p.x, p.y, p.z); sceneRef.add(mesh);
  thrown.push({ p, mesh, kind: own ? 'own' : 'catch', stack, rest: 0 });
  return true;
}
function wildAt(x, y, z) {
  for (const b of wilds) {
    const w = 0.9, top = b.height * 1.1 + 0.45;
    if (Math.abs(x - b.pos.x) < w && Math.abs(z - b.pos.z) < w && y > b.pos.y - 0.3 && y < b.pos.y + top) return b;
  }
  return null;
}
function updateThrown(dt, ctx) {
  for (let i = thrown.length - 1; i >= 0; i--) {
    const t = thrown[i];
    if (t.rest > 0) { t.rest -= dt; if (t.rest <= 0) { dropThrown(t); thrown.splice(i, 1); } continue; }
    const r = TH.stepThrow(t.p, dt, isSolid, t.kind === 'catch' ? wildAt : () => null);
    t.mesh.position.set(t.p.x, t.p.y, t.p.z);
    t.mesh.rotation.x += dt * 12; t.mesh.rotation.z += dt * 7;
    if (r.state === 'fly') continue;
    if (r.state === 'hit') { dropThrown(t); thrown.splice(i, 1); startCatch(r.what, ctx); continue; }          // the orb hit it: catch it like a right click
    if (r.state === 'land' && t.kind === 'catch') { t.mesh.rotation.set(0, 0, 0); t.rest = 1.5; continue; }       // a miss: it lands and fades (orbs are infinite)
    dropThrown(t); thrown.splice(i, 1);
    if (r.state === 'land' && t.kind === 'own') {                                                              // your Overmon comes out where the orb landed
      const uid = t.stack.om.uid;
      if (!useOrbItem(t.stack, ctx)) continue;
      const b = squad.find(q => q.uid === uid);
      if (b) { b.pos.set(r.at.x, r.at.y, r.at.z); b.vel.set(0, 0, 0); }
    }
  }
}
// L: the whole squad that is out comes next to you (a free spot on the ground) and follows you.
export function callSquad(ctx) {
  sceneRef = ctx.scene;
  syncSquad(ctx);
  if (!st.started || !squad.length) { ctx.toast('🐾 No squad out', 'Send an Overmon out of its orb first (hold the orb and press Q), then press L.'); return false; }
  const pp = ctx.player.body.pos;
  squad.forEach((s, i) => popTo(s, pp, i));
  setOrder('follow', ctx, true);
  ctx.toast('🐾 Squad: come here!', 'Your squad ran to you and follows you.');
  return true;
}
// Team Battle: you lost your bag. Overmon whose orbs were in it go to the box.
export function orbsLost(stacks) { return OR.lostOrbs(st, stacks.filter(Boolean)); }
function shot(from, to, color) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color }));
  mesh.position.copy(from); sceneRef.add(mesh);
  shots.push({ mesh, from: from.clone(), to: to.clone(), t: 0 });
}
function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.t += dt / 0.2;
    s.mesh.position.lerpVectors(s.from, s.to, Math.min(1, s.t));
    if (s.t >= 1) { sceneRef.remove(s.mesh); s.mesh.material.dispose(); s.mesh.geometry.dispose(); shots.splice(i, 1); }
  }
}
function updateSquad(dt, ctx) {
  const pp = ctx.player.body.pos;
  const noFight = !!(ctx.noFight && ctx.noFight());
  for (const s of squad) {
    s.animT += dt;
    const sp = SP[s.m.sp], f = s.f, ranged = L.isRanged(sp);
    const was = f.faint > 0;
    L.tickFighter(f, dt * K.healMul(st));
    if (was && f.faint <= 0) ctx.toast('💫 Back up!', `${sp.name} woke up.`);
    if (f.faint > 0) { s.group.rotation.z = Math.PI / 2; s.group.position.y = s.pos.y + 0.3; landStep(s, dt, 0, 0, 0); s.group.position.set(s.pos.x, s.pos.y + 0.3, s.pos.z); continue; }
    s.group.rotation.z = 0;
    if (order !== 'stay' && CMD.tooFar(flat(s.pos, pp), s.pos.y - pp.y)) popTo(s, pp);
    s.atkCd = Math.max(0, s.atkCd - dt);
    let wx = 0, wz = 0, speed = 2.4 + sp.spd / 40;
    const tp = order === 'battle' && !noFight ? targetPos() : null;
    if (order === 'stay') { /* wait here */ }
    else if (tp) {                                             // Battle!: go for the target and hit it with an element move
      const dx = tp.x - s.pos.x, dz = tp.z - s.pos.z, d = Math.hypot(dx, dz) || 1, reach = (ranged ? CMD.MOVE_RANGE_RANGED : CMD.MOVE_RANGE_MELEE) + (tp.r || 0);
      s.yaw = Math.atan2(dx, dz);
      if (d > reach) { wx = dx / d; wz = dz / d; speed = CMD.followSpeed(d, sp.spd); }
      else if (s.atkCd <= 0 && Math.abs(tp.y - s.pos.y) < 3.5) { s.atkCd = sp.rng > 60 ? 1.1 : 0.9; hitTarget(s, tp, ranged, ctx); if (!ranged) { s.vel.x += dx / d * 4; s.vel.z += dz / d * 4; } }
    } else if (order === 'mine' && mineQ.length) {             // Mine!: walk to the block
      const q = mineQ[0], dx = q.x + 0.5 - s.pos.x, dz = q.z + 0.5 - s.pos.z, d = Math.hypot(dx, dz) || 1;
      s.yaw = Math.atan2(dx, dz);
      if (d > 1.8) { wx = dx / d; wz = dz / d; speed = CMD.followSpeed(d, sp.spd); }
    } else {
    // a monster near me or near you: fight it
    let foe = noFight ? null : Mobs.nearestHostile(s.pos, L.AGGRO_RANGE);
    if (!foe && !noFight) foe = Mobs.nearestHostile(pp, L.AGGRO_RANGE - 2);
    if (foe) {
      const dx = foe.pos.x - s.pos.x, dz = foe.pos.z - s.pos.z, d = Math.hypot(dx, dz) || 1, reach = ranged ? 7 : 1.7;
      s.yaw = Math.atan2(dx, dz);
      if (d > reach) { wx = dx / d; wz = dz / d; }
      else if (s.atkCd <= 0 && Math.abs(foe.pos.y - s.pos.y) < 3) {
        s.atkCd = sp.rng > 60 ? 1.1 : 0.9;
        const at = new THREE.Vector3(foe.pos.x, foe.pos.y + foe.height * 0.5, foe.pos.z), dmg = L.worldHit(L.statOf(s.m, 'atk') * K.atkMul(st) * (ranged ? 0.85 : 1));
        Mobs.hitMob(foe, dmg, s.pos);
        if (ranged) shot(new THREE.Vector3(s.pos.x, s.pos.y + 0.7, s.pos.z), at, L.EL_COLOR[sp.el]);
        else { s.vel.x += dx / d * 4; s.vel.z += dz / d * 4; }
      }
    } else {
      const dx = pp.x - s.pos.x, dz = pp.z - s.pos.z, d = Math.hypot(dx, dz) || 1;
      if (d > L.FOLLOW_DIST + 0.5 * squad.indexOf(s)) { wx = dx / d; wz = dz / d; speed = CMD.followSpeed(d, sp.spd); s.yaw = Math.atan2(dx, dz); }
    }
    }
    const px = s.pos.x, pz = s.pos.z;
    landStep(s, dt, wx, wz, speed);
    // stuck for a few seconds, or far away: pop next to you
    if (order !== 'stay' && s.watch && TH.watchTick(s.watch, dt, Math.hypot(s.pos.x - px, s.pos.z - pz), (wx || wz) && flat(s.pos, pp) > L.FOLLOW_DIST + 1, flat(s.pos, pp))) popTo(s, pp, squad.indexOf(s));
    // monsters next to me hurt me; I faint at 0 and rest for a while
    const near = Mobs.hostilesWithin(s.pos, 1.9).length;
    if (near && L.hurtFighter(f, L.MOB_HIT_PER_SECOND * near * dt)) ctx.toast('💤 Fainted', `${sp.name} needs a rest. It comes back in ${L.FAINT_SECONDS} seconds.`);
  }
}

// ---------- following ----------
function popTo(s, pp, i = 0) {
  const g = TH.safeSpot(isSolid, pp.x, pp.y, pp.z, i, s.height);       // a free standing spot next to you
  s.pos.set(g.x, g.y, g.z); s.vel.set(0, 0, 0);
  if (s.watch) { s.watch.stuck = 0; s.watch.far = 0; }
}
function snapAll(pp) { squad.forEach((s, i) => popTo(s, pp, i)); }

// ---------- orders: Follow, Stay, Battle!, Mine! ----------
const rulesOf = ctx => ({ getBlock, need: ctx.needTier, unbreakable: ctx.unbreakable, minable: ctx.minable });
function setOrder(o, ctx, quiet) {
  order = o; target = null; mineQ = []; mineT = 0; mineWait = 0; mined = 0; armed = null;
  if (!quiet) ctx.toast(`🐾 Overmon: ${CMD.ORDER_LABEL[o]}`, o === 'stay' ? 'Your squad waits here.' : 'Your squad follows you.');
}
const targetPos = () => (target && target.p) || null;
function updateTarget(ctx) {
  if (order !== 'battle') return;
  const t = target;
  if (!t) { setOrder('follow', ctx, true); return; }
  const pp = ctx.player.body.pos;
  let p = null;
  if (t.kind === 'mob') { if (t.mob.hp > 0 && Mobs.mobsWithin(t.mob.pos, 1).includes(t.mob)) p = { x: t.mob.pos.x, y: t.mob.pos.y, z: t.mob.pos.z, r: t.mob.half || 0.5 }; }
  else if (t.kind === 'wild') {
    if (wilds.includes(t.b)) {
      if (t.b.f.hp <= 0) { capture(t.b, ctx); setOrder('follow', ctx, true); return; }
      p = { x: t.b.pos.x, y: t.b.pos.y, z: t.b.pos.z, r: 0.4 };
    }
  } else if (t.kind === 'player') {
    const o = ctx.enemyPlayers().find(e => e.peer === t.peer);
    if (o && CMD.targetOk(t, { enemyIds: [o.peer], friend: ctx.isFriend })) p = { x: o.x, y: o.y, z: o.z, r: 0.4 };
  }
  if (!p || Math.hypot(p.x - pp.x, p.z - pp.z) > 60) { ctx.toast('🐾 Battle won', 'Your squad is back with you.'); setOrder('follow', ctx, true); return; }
  t.p = p;
}
// One element move from squad member s at the target.
function hitTarget(s, tp, ranged, ctx) {
  const t = target, att = SP[s.m.sp];
  const dmg = CMD.moveDamage(L.statOf(s.m, 'atk') * K.atkMul(st), ranged, att.el, t.kind === 'wild' ? SP[t.b.rec.sp].el : null);
  if (t.kind === 'mob') Mobs.hitMob(t.mob, dmg, s.pos);
  else if (t.kind === 'wild') { L.hurtFighter(t.b.f, dmg); t.b.angry = 20; }
  else if (t.kind === 'player') ctx.hitPlayer(t.peer, dmg);
  if (ranged) shot(new THREE.Vector3(s.pos.x, s.pos.y + 0.7, s.pos.z), new THREE.Vector3(tp.x, tp.y + 0.6, tp.z), L.EL_COLOR[att.el]);
}
// A wild Overmon your squad knocked out: it joins your squad (or the box) at its level with full health.
function capture(b, ctx) {
  const sp = SP[b.rec.sp], r = CMD.captureWild(st, b.rec.sp, b.rec.lvl);
  for (let i = 0; i < 12; i++) {                              // the catch effect: a ring of sparks
    const a = i / 12 * 6.28, from = new THREE.Vector3(b.pos.x, b.pos.y + 0.7, b.pos.z);
    shot(from, new THREE.Vector3(from.x + Math.cos(a) * 1.4, from.y + 0.8 + (i % 2) * 0.5, from.z + Math.sin(a) * 1.4), L.EL_COLOR[sp.el]);
  }
  removeWild(b);
  reconcileOrbs(ctx);
  if (!r) { ctx.toast('📦 Your box is full', `${sp.name} got away.`); return; }
  ctx.toast(`🎉 ${CMD.caughtText(b.rec.sp)}`, `Level ${r.mon.lvl}, full health. ${r.where === 'squad' ? 'It joined your squad.' : 'It is in your Overmon box.'}`);
  syncSquad(ctx);
}
function mineTick(dt, ctx) {
  if (order !== 'mine') return;
  const q = mineQ[0], alive = squad.filter(s => s.f.faint <= 0);
  if (!q || !alive.length) { if (mined) ctx.toast('⛏️ Mined', `${mined} block${mined > 1 ? 's' : ''}. The drops are in your bag.`); setOrder('follow', ctx, true); return; }
  if (getBlock(q.x, q.y, q.z) !== q.id) { mineQ.shift(); mineT = 0; mineWait = 0; return; }
  mineWait += dt;
  const near = alive.some(s => Math.hypot(s.pos.x - (q.x + 0.5), s.pos.y - q.y, s.pos.z - (q.z + 0.5)) < 3.6);
  if (!near && mineWait < 6) return;                          // walk there first (after 6 seconds they just reach it)
  mineT += dt;
  if (mineT < CMD.mineSeconds(L.squadMons(st)) * K.mineMul(st)) return;
  ctx.mineBlock(q.x, q.y, q.z); mined++;
  const c = L.EL_COLOR[SP[alive[0].m.sp].el], from = new THREE.Vector3(alive[0].pos.x, alive[0].pos.y + 0.7, alive[0].pos.z);
  shot(from, new THREE.Vector3(q.x + 0.5, q.y + 0.5, q.z + 0.5), c);
  mineQ.shift(); mineT = 0; mineWait = 0;
}
// What the player points at: the nearest creature (before any block in the way), else the block.
function aimedCreature(info, ctx, maxT) {
  let best = null;
  const w = raycast(wilds, info.eye, info.dir, Math.min(CMD.BATTLE_REACH, maxT));
  if (w) best = { t: w.t, kind: 'wild', b: w.b };
  const m = Mobs.raycastMobs(info.eye, info.dir, Math.min(CMD.BATTLE_REACH, maxT));
  if (m && (!best || m.t < best.t)) { const d = m.mob.def; best = { t: m.t, kind: d.friendly || d.invulnerable ? 'friendly' : d.animal ? 'animal' : 'mob', mob: m.mob }; }
  const p = ctx.raycastPlayers ? ctx.raycastPlayers(info.eye, info.dir, Math.min(CMD.BATTLE_REACH, maxT)) : null;
  if (p && (!best || p.t < best.t)) best = { t: p.t, kind: 'player', peer: p.peer };
  return best;
}
// You hit something: your squad joins in (unless told to Stay, busy mining, or fighting is off here).
// what: { mob } for a monster you hit, or { peer } for an enemy player.
export function assist(what, ctx) {
  if (!st.started || !squad.length || order === 'stay' || order === 'mine' || (ctx.noFight && ctx.noFight())) return;
  const c = what.mob ? (what.mob.def.friendly || what.mob.def.invulnerable || what.mob.def.animal ? null : { kind: 'mob', mob: what.mob })
    : what.peer ? { kind: 'player', peer: what.peer } : null;
  if (!c || !CMD.targetOk(c, { animals: animalsOk, enemyIds: ctx.enemyPlayers().map(o => o.peer), friend: ctx.isFriend })) return;
  if (order === 'battle' && target && (target.mob ? target.mob === c.mob : target.peer === c.peer)) return;   // already on it
  setOrder('battle', ctx, true); target = c;
  ctx.toast('⚔️ Squad attack!', 'Your squad attacks what you hit!');
}
// Key P (and the screen buttons). kind: 'auto' (what you point at), 'follow', 'stay', 'battle', 'mine'. info: { eye, dir }.
export function giveOrder(kind, info, ctx) {
  sceneRef = ctx.scene;
  if (!st.started || !squad.length) { ctx.toast('🐾 No squad yet', 'Press O to choose your first Overmon.'); return; }
  if (kind === 'follow' || kind === 'stay') { setOrder(kind, ctx); return; }
  const want = kind === 'auto' ? armed : kind;
  const hit = ctx.raycast(info.eye, info.dir, CMD.MINE_REACH), blockT = hit ? hit.t : Infinity;
  const c = want === 'mine' ? null : aimedCreature(info, ctx, blockT);
  if (c && want !== 'mine') {
    const ok = CMD.targetOk(c, { animals: animalsOk, enemyIds: ctx.enemyPlayers().map(o => o.peer), friend: ctx.isFriend });
    if (!ok) { ctx.toast('🐾 Not that one', c.kind === 'animal' ? 'Turn on "Battle animals" on the Overmon screen (O) first.' : CMD.targetWhy(c)); armed = null; return; }
    setOrder('battle', ctx, true); target = c;
    ctx.toast('⚔️ Battle!', c.kind === 'wild' ? `Your squad goes for the wild ${SP[c.b.rec.sp].name}. Knock it out to catch it!` : 'Your squad attacks!');
    return;
  }
  if (hit && want !== 'battle') {
    const tier = CMD.squadMineTier(L.squadMons(st)), rules = rulesOf(ctx);
    const set = CMD.mineSet(hit, tier, rules);
    if (!set.length) { ctx.toast('⛏️ Mine!', CMD.canMineBlock(getBlock(hit.x, hit.y, hit.z), tier, rules).why || 'The squad cannot mine that.'); armed = null; return; }
    setOrder('mine', ctx, true); mineQ = set;
    ctx.toast('⛏️ Mine!', `Your squad mines ${set.length} block${set.length > 1 ? 's' : ''}.`);
    return;
  }
  if (want) { ctx.toast(want === 'mine' ? '⛏️ Mine!' : '⚔️ Battle!', want === 'mine' ? 'Point at a block, then press the full stop key (.).' : 'Point at a monster or a wild Overmon, then press . (full stop).'); return; }
  setOrder(CMD.toggleStay(order === 'stay' ? 'stay' : 'follow'), ctx);          // nothing aimed at: Follow <-> Stay
}

// ---------- animation ----------
function animateAll(dt) {
  for (const b of wilds) {
    if (b.angry > 0) { const t = `${SP[b.rec.sp].name} Lv${b.rec.lvl} ${Math.ceil(b.f.hp)}/${b.f.max}`; if (b.tagText !== t) setTag(b, t); }
    b.group.position.copy(b.pos);
    let diff = b.yaw - b.group.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    b.group.rotation.y += diff * Math.min(1, dt * 8);
    animateOvermon(b.group, b.animT, Math.min(1, b.speedNow / 2));
  }
  for (const b of squad) {
    if (b.f.faint <= 0) {
      b.group.position.copy(b.pos);
      let diff = b.yaw - b.group.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      b.group.rotation.y += diff * Math.min(1, dt * 8);
      animateOvermon(b.group, b.animT, Math.min(1, b.speedNow / 2));
    }
    const text = b.f.faint > 0 ? `${SP[b.m.sp].name} zzz ${Math.ceil(b.f.faint)}` : `${SP[b.m.sp].name} Lv${b.m.lvl}`;
    if (b.tagText !== text && (b.f.faint <= 0 || Math.ceil(b.f.faint) !== b.lastSec)) { b.lastSec = Math.ceil(b.f.faint); setTag(b, text); }
  }
}

// ---------- Overmon Keepers ----------
const keepers = new Map();                // key -> { k: { key, x, y, z, biome }, group }
let keeperT = 0;
const keeperDay = ctx => (ctx.day ? ctx.day() : 0);
function keeperMesh() {                   // a person in a white lab coat with a red stripe and a cap
  const g = new THREE.Group(), box = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); g.add(m); return m; };
  box(0.22, 0.7, 0.26, -0.13, 0.35, 0, 0x3a2f6a); box(0.22, 0.7, 0.26, 0.13, 0.35, 0, 0x3a2f6a);
  box(0.6, 0.75, 0.34, 0, 1.05, 0, 0xf4f1ff); box(0.62, 0.08, 0.36, 0, 1.2, 0, 0xe03030);
  box(0.16, 0.65, 0.2, -0.38, 1.05, 0, 0xf4f1ff); box(0.16, 0.65, 0.2, 0.38, 1.05, 0, 0xf4f1ff);
  box(0.46, 0.46, 0.46, 0, 1.65, 0, 0xf1c9a0); box(0.5, 0.14, 0.5, 0, 1.92, 0, 0xe03030);
  box(0.08, 0.08, 0.02, -0.1, 1.68, 0.24, 0x1c1433); box(0.08, 0.08, 0.02, 0.1, 1.68, 0.24, 0x1c1433);
  return g;
}
function dropKeeper(e) { if (sceneRef) sceneRef.remove(e.group); e.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
function keepersTick(dt, ctx, dim, ppos) {
  keeperT -= dt;
  if (keeperT <= 0) {
    keeperT = 1;
    const near = dim === 'overworld' ? overmonKeepersNear(ppos.x, ppos.z, 70) : [];
    const keep = new Set(near.map(k => k.key));
    for (const [key, e] of [...keepers]) if (!keep.has(key)) { dropKeeper(e); keepers.delete(key); }
    for (const k of near) {
      if (keepers.has(k.key)) continue;
      const group = keeperMesh(), tag = nameTagSprite(K.KEEPER_NAME);
      if (tag) { tag.position.y = 2.4; tag.scale.multiplyScalar(0.5); group.add(tag); }
      group.position.set(k.x, k.y, k.z); sceneRef.add(group);
      keepers.set(k.key, { k, group });
    }
  }
  for (const e of keepers.values()) e.group.rotation.y = Math.atan2(ppos.x - e.k.x, ppos.z - e.k.z);       // looks at you
}
function keeperAt(info, maxD) {
  let best = null;
  for (const e of keepers.values()) {
    const t = rayBox(info.eye, info.dir, [e.k.x - 0.45, e.k.y, e.k.z - 0.45], [e.k.x + 0.45, e.k.y + 2.1, e.k.z + 0.45], maxD);
    if (t !== null && (!best || t < best.t)) best = { e, t };
  }
  return best;
}
// Right click at an Overmon Keeper (main.js calls this before held items, so an orb in your hand does not get in the way).
export function useKeeper(info, ctx) {
  if (UI.isOpen() || ctx.dim() !== 'overworld' || ctx.sneaking()) return false;
  sceneRef = ctx.scene;
  const kp = keeperAt(info, Math.min(REACH + 1, info.blockT === undefined ? Infinity : info.blockT));
  if (!kp) return false;
  talkKeeper(kp.e.k, ctx);
  return true;
}
function talkKeeper(k, ctx) {
  const ui = uiFor(ctx);
  if (!st.started) { ctx.toast('🎒 Overmon Keeper', 'Welcome! Choose your first Overmon first (press O), then come and ask me.'); return; }
  UI.openKeeper(ui, k, () => changed(ctx));
}
const elsAtBiome = biome => L.elementsAt({ dim: 'overworld', biome });
// ---------- where to get Overmon: "Show me" ----------
function pointAt(ctx, title, spot) {
  const p = ctx.player.body.pos;
  if (!spot) { ctx.toast(title, 'None found nearby. Explore a bit and try again (they need Generate Structures).'); return; }
  const d = Math.round(Math.hypot(spot.x - p.x, spot.z - p.z));
  ctx.toast(title, `${ctx.arrow ? ctx.arrow(spot.x, spot.z) + ' ' : ''}About ${d} blocks ${K.compass(p, spot)}, at ${Math.floor(spot.x)}, ${Math.floor(spot.z)}.`);
}
function nearestBiome(ids, p) {            // look in growing rings for the nearest biome of these
  const set = new Set(ids);
  for (let r = 0; r <= 480; r += 16) {
    const n = r ? 16 : 1;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = Math.round(p.x + Math.cos(a) * r), z = Math.round(p.z + Math.sin(a) * r); if (set.has(biomeAt(x, z))) return { x, z }; }
  }
  return null;
}
function show(kind, arg, ctx) {
  const p = ctx.player.body.pos;
  if (ctx.dim() !== 'overworld') { ctx.toast('🧭 Overmon', 'Go to the Overworld first: these places are there.'); return; }
  if (kind === 'keeper') { const k = findOvermonKeeper(p.x, p.z); pointAt(ctx, '🧭 Nearest Keeper', k); return; }
  if (kind === 'orb_stop' || kind === 'overmon_arena') { const s = findOvermonPlace(kind, p.x, p.z); pointAt(ctx, kind === 'orb_stop' ? '🧭 Nearest Orb Stop' : '🧭 Nearest Arena', s && { x: s.loc.x, z: s.loc.z }); return; }
  if (kind === 'biome' && L.isSpecies(arg)) {
    const ids = K.habitatBiomes(arg), spot = ids.length ? nearestBiome(ids, p) : null, extra = K.habitatExtra(arg);
    if (!spot && extra.length) { ctx.toast(`🧭 ${SP[arg].name}`, `Look in ${extra.join(' or ')}.`); return; }
    pointAt(ctx, `🧭 ${SP[arg].name} lives here`, spot); return;
  }
  if (kind === 'player') {
    const o = playersNear(ctx, 1e9).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    pointAt(ctx, '🧭 Nearest player', o); return;
  }
}
// ---------- trading with players (multiplayer, gm kinds ovt_offer, ovt_ans, ovt_give) ----------
let outTrade = null, inTrade = null;      // my offer: { id, to, uid }; an offer I accepted: { id, from, sp, lvl }
const playersAll = ctx => (ctx.players ? ctx.players() : []);
function playersNear(ctx, r) {
  const p = ctx.player.body.pos;
  return playersAll(ctx).filter(o => !o.isMe && o.dim === ctx.dim() && Number.isFinite(o.x) && Math.hypot(o.x - p.x, o.z - p.z) <= r);
}
const myPeer = ctx => { const m = playersAll(ctx).find(o => o.isMe); return m ? m.peer : null; };
function sendOffer(ctx, to, uid) {
  const m = L.monOf(st, uid), can = K.canTradeAway(st, uid);
  if (!can.ok) return can;
  const id = Math.random().toString(36).slice(2, 10);
  outTrade = { id, to, uid };
  ctx.sendGm({ k: 'ovt_offer', id, to, sp: m.sp, lvl: m.lvl });
  return { ok: true, text: `You offered ${SP[m.sp].name}. Waiting for an answer...` };
}
// Returns true when the message was an Overmon trade message.
export function onGame(d, peer, ctx) {
  if (!d || typeof d.k !== 'string' || !d.k.startsWith('ovt_')) return false;
  const m = K.cleanTrade(d);
  if (!m || m.to !== myPeer(ctx)) return true;
  const from = playersAll(ctx).find(o => o.peer === peer);
  if (m.k === 'ovt_offer') {
    if (!from || !st.started || UI.isOpen() || playersNear(ctx, K.TRADE_RANGE).every(o => o.peer !== peer)) return true;
    UI.openTradeAsk(uiFor(ctx), { sp: m.sp, lvl: m.lvl, name: String(from.name || 'A player').slice(0, 20) }, ok => {
      if (ok) inTrade = { id: m.id, from: peer, sp: m.sp, lvl: m.lvl };
      ctx.sendGm({ k: 'ovt_ans', id: m.id, to: peer, ok });
      if (!ok) ctx.toast('🔁 Trade', 'You said no thanks.');
    });
  } else if (m.k === 'ovt_ans') {
    if (!outTrade || outTrade.id !== m.id || outTrade.to !== peer) return true;
    const o = outTrade; outTrade = null;
    if (!m.ok) { ctx.toast('🔁 Trade', 'They said no thanks. Your Overmon stays with you.'); return true; }
    const mon = L.monOf(st, o.uid);
    if (!mon || !K.tradeAway(st, o.uid)) { ctx.toast('🔁 Trade', 'The trade could not finish.'); return true; }
    ctx.sendGm({ k: 'ovt_give', id: o.id, to: peer, sp: mon.sp, lvl: mon.lvl });
    ctx.toast('🔁 Traded!', `${SP[mon.sp].name} went to its new trainer.`);
    changed(ctx);
  } else if (m.k === 'ovt_give') {
    if (!inTrade || inTrade.id !== m.id || inTrade.from !== peer || inTrade.sp !== m.sp || inTrade.lvl !== m.lvl) return true;
    inTrade = null;
    const mon = K.tradeReceive(st, m.sp, m.lvl);
    ctx.toast(mon ? '🎁 Traded!' : '📦 Box full', mon ? `${SP[m.sp].name} (level ${m.lvl}) joined you.` : 'Your box is full, so the trade was lost. Make room next time!');
    changed(ctx);
  }
  return true;
}

// ---------- the first start: trainer, starter, Catch Orbs ----------
function firstRun(ctx) {
  const ui = uiFor(ctx), after = m => { if (!m) return; changed(ctx); const n = ui.giveOrbs(L.START_ORBS); ctx.toast('🎁 Catch Orbs!', n ? `You were given ${n} Catch Orbs. They are in your hotbar: hold one, aim and press Q (or right-click a wild Overmon).` : 'Make room in your bag for Catch Orbs.'); };
  if (!st.trainer) UI.openTrainer(ui, () => UI.openStarter(ui, after));
  else UI.openStarter(ui, after);
}

// ---------- the screens ----------
function uiFor(ctx) {
  return {
    state: () => st, save: () => {},
    // Catch Orbs never run out: you always have one, and throwing it doesn't use it up.
    orbs: () => { if (!ctx.countItem(ORB())) ctx.addItem(ORB()); return ctx.countItem(ORB()) ? '∞' : 0; }, takeOrb: () => ctx.countItem(ORB()) > 0,
    giveOrbs: n => { let got = 0; for (let i = 0; i < n; i++) if (ctx.addItem(ORB())) got++; return got; },
    biomeName: i => BIOME_NAMES[i] || 'somewhere', show: (kind, arg) => show(kind, arg, ctx),
    keeperText: () => { const p = ctx.player.body.pos, k = ctx.dim() === 'overworld' ? findOvermonKeeper(p.x, p.z) : null; return k ? K.keeperHint(p, k) : 'No Keeper found nearby yet (they need Generate Structures).'; },
    ask: k => { const r = K.askKeeper(st, k.key, keeperDay(ctx), elsAtBiome(k.biome), rnd); if (r.ok) changed(ctx); return r; },
    canTrade: () => playersNear(ctx, 1e9).length > 0 && !!ctx.sendGm,
    tradePlayers: () => playersNear(ctx, K.TRADE_RANGE).map(o => ({ peer: o.peer, name: String(o.name || 'Player').slice(0, 20) })),
    offer: (to, uid) => sendOffer(ctx, to, uid),
    health: () => ctx.health(), pause: () => ctx.pause(), toast: (a, b) => ctx.toast(a, b),
    inBag: uid => OR.uidsIn(bagOf(ctx)).has(uid),
    callBack: uid => OR.callBack(st, uid),
    makeOrb: uid => OR.makeOrb(st, uid, s => ctx.addStack(s)),
    orders: {
      current: () => order, label: o => CMD.ORDER_LABEL[o], animals: () => animalsOk, setAnimals: v => { animalsOk = !!v; },
      help: 'Follow and Stay work at once. Battle! and Mine!: close this, point at a monster, a wild Overmon (knock it out to catch it) or a block, and press . (full stop). The same key alone toggles Follow / Stay.',
      set: o => { if (o === 'follow' || o === 'stay') { setOrder(o, ctx); return false; } armed = o; ctx.toast(`🐾 ${CMD.ORDER_LABEL[o]}`, o === 'mine' ? 'Point at a block and press . (full stop).' : 'Point at a target and press . (full stop).'); return true; },
    },
  };
}
export function openScreen(ctx) {
  if (UI.isOpen()) { UI.close(); return; }
  const ui = uiFor(ctx);
  if (!st.started) firstRun(ctx);
  else UI.openOvermon(ui, () => changed(ctx));
}
function startCatch(b, ctx) {
  const ui = uiFor(ctx);
  if (!st.started) { firstRun(ctx); return; }
  UI.openCatch(ui, b.rec, kind => {
    if (kind === 'caught') {
      const m = L.addMon(st, b.rec.sp, b.rec.lvl);
      st.txp += 10;
      removeWild(b);
      reconcileOrbs(ctx);
      if (m) ctx.toast('🎉 Caught!', `${SP[m.sp].name} (level ${m.lvl}) is in your Overmon box.${st.squad.includes(m.uid) ? ' It joined your squad.' : ''}`);
      syncSquad(ctx);
    } else if (kind === 'ran') removeWild(b);
  });
}

// ---------- Orb Stops ----------
function useStop(s, ctx) {
  const key = `${s.x},${s.z}`, now = nowSec(), ready = st.stops[key] || 0;
  if (!L.stopReady(ready, now)) { ctx.toast('🔮 Orb Stop', `It is recharging. Come back in ${L.stopWait(ready, now)} seconds.`); return true; }
  let got = 0;
  for (let i = 0; i < L.STOP_ORBS; i++) if (ctx.addItem(ORB())) got++;
  if (!got) { ctx.toast('🎒 Inventory full', 'Make room for Catch Orbs first.'); return true; }
  st.stops[key] = now + L.STOP_SECONDS;
  ctx.toast('🔮 Orb Stop', `You got ${got} Catch Orbs. It refills in ${L.STOP_SECONDS} seconds.`);
  return true;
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
function raycast(list, o, d, maxD) {
  let best = null;
  for (const b of list) {
    const w = 0.55, top = b.height * 1.1 + 0.1;
    const t = rayBox(o, d, [b.pos.x - w, b.pos.y - 0.2, b.pos.z - w], [b.pos.x + w, b.pos.y + top, b.pos.z + w], maxD);
    if (t !== null && (!best || t < best.t)) best = { b, t };
  }
  return best;
}
// Right click. info: { eye, dir, blockT, hit }. Returns true when it did something.
export function use(info, ctx) {
  if (UI.isOpen() || ctx.dim() === 'end') return false;
  const held = ctx.held(), id = held ? held.id : 0;
  const blockT = info.blockT === undefined ? Infinity : info.blockT;
  const w = raycast(wilds, info.eye, info.dir, Math.min(REACH, blockT));
  if (w) {
    const sp = SP[w.b.rec.sp];
    if (id === ORB() || !st.started) { startCatch(w.b, ctx); return true; }       // (before the first starter this opens the starter screen)
    ctx.toast(`${sp.name} Lv${w.b.rec.lvl}`, `A wild ${sp.el} Overmon. Hold a Catch Orb and right-click it to catch it.`);
    return true;
  }
  const mine = raycast(squad, info.eye, info.dir, Math.min(REACH, blockT));
  if (mine) {
    const m = mine.b.m, sp = SP[m.sp];
    ctx.toast(`${sp.name} Lv${m.lvl}`, `${sp.el} · HP ${Math.ceil(mine.b.f.hp)}/${mine.b.f.max} · Atk ${L.statOf(m, 'atk')}. Press O for your Overmon.`);
    return true;
  }
  const h = info.hit;
  if (h && !ctx.sneaking()) {                                 // the Orb Stop's pillar
    for (const s of overmonPlacesWithin('orb_stop', h.x, h.z, 4)) {
      if (h.x === s.x && h.z === s.z && h.y > s.y && h.y <= s.y + 3) return useStop(s, ctx);
    }
  }
  return false;
}

// ---------- Overmon Arenas ----------
function arenaTick(dt, ctx, dim, ppos) {
  arenaT -= dt;
  if (arenaT > 0) return;
  arenaT = 0.5;
  if (dim !== 'overworld' || UI.isOpen() || ctx.dead() || (ctx.noFight && ctx.noFight())) return;     // Classic Minecraft rules: no Overmon battles
  const near = overmonPlacesWithin('overmon_arena', ppos.x, ppos.z, 12);
  if (arenaLock && !near.some(s => s.x === arenaLock.x && s.z === arenaLock.z && flat(s, ppos) < 8)) arenaLock = null;     // you walked away: it can ask again
  for (const s of near) {
    if (arenaLock || flat(s, ppos) > 3 || Math.abs(ppos.y - (s.y + 1)) > 2.5) continue;
    arenaLock = s;
    const ui = uiFor(ctx);
    if (!st.started) { firstRun(ctx); return; }
    UI.openArenaConfirm(ui, s, () => UI.openBattle(ui, s, r => { if (r) syncSquad(ctx); }));
    return;
  }
}

// ---------- the update loop ----------
export function update(dt, ctx) {
  sceneRef = ctx.scene; ctxRef = ctx;
  updateShots(dt);
  updateThrown(dt, ctx);
  const dim = ctx.dim(), ppos = ctx.player.body.pos;
  const dimChanged = lastDim !== null && dim !== lastDim;
  if (dim !== lastDim) { for (const w of [...wilds]) removeWild(w); lastDim = dim; }
  if (!st.started && offerT > 0 && !UI.isOpen() && !ctx.dead() && (offerT -= dt) <= 0) firstRun(ctx);       // a new world: offer the first Overmon (Not now to choose later)
  orbT -= dt;
  if (orbT <= 0) { orbT = 0.5; reconcileOrbs(ctx); }
  syncSquad(ctx);
  // the squad follows through portals, pads, mirrors, /tp, pearls, rides and loading a world
  if (CMD.shouldSnap(prevPP, ppos, dimChanged, snapNext) && (order !== 'stay' || dimChanged || snapNext)) snapAll(ppos);
  prevPP = { x: ppos.x, y: ppos.y, z: ppos.z }; snapNext = false;
  for (let i = wilds.length - 1; i >= 0; i--) {
    const b = wilds[i], d = flat(b.pos, ppos);
    if (d > DESPAWN_RANGE || b.pos.y < -5) { removeWild(b); continue; }
    b.animT += dt;
    if (!(b.angry > 0 && wildFight(b, dt, ctx))) wildAI(b, dt, ppos);
  }
  updateTarget(ctx);
  mineTick(dt, ctx);
  updateSquad(dt, ctx);
  animateAll(dt);
  spawnTick(dt, ctx, dim, ppos);
  keepersTick(dt, ctx, dim, ppos);
  arenaTick(dt, ctx, dim, ppos);
}

// ---------- summon, commands, saves, presence ----------
export const KEYS = L.OV_KEYS;
export function summon(scene, key, pos) {
  sceneRef = scene;
  if (!L.isSpecies(key)) return null;
  return addWild(key, L.wildLevel(L.squadTopLevel(st), rnd), pos.x, pos.y, pos.z);
}
export function command(sub, ctx, rest = []) {
  switch (sub) {
    case 'open': openScreen(ctx); return ['Opened the Overmon screen (key O).'];
    case 'orbs': { const n = Math.max(1, Math.min(64, Number(rest[0]) || 10)); let got = 0; for (let i = 0; i < n; i++) if (ctx.addItem(ORB())) got++; return [`Gave you ${got} Catch Orbs.`]; }
    case 'keeper': {
      const p = ctx.player.body.pos, k = findOvermonKeeper(p.x, p.z);
      if (!k) return ['No Overmon Keeper found nearby. They need Generate Structures (not Superflat) and the Overworld.'];
      ctx.tp(k.x, k.y + 0.1, k.z + 2);
      return [`Teleported next to the Overmon Keeper at ${Math.floor(k.x)}, ${Math.floor(k.y)}, ${Math.floor(k.z)}. Right-click it.`];
    }
    case 'follow': case 'stay': setOrder(sub, ctx, true); return [`Your squad will ${sub}.`];
    case 'orbs2': return ['Use /overmon orbs [n] for Catch Orbs. Overmon Orbs are the items named after each Overmon: right-click one to send it out.'];
    case 'heal': for (const f of fighters.values()) { f.hp = f.max; f.faint = 0; } return ['Your Overmon are healed.'];
    case 'give': {
      if (!st.started) st.started = true;
      const m = L.addMon(st, (rest[0] || '').toLowerCase(), Number(rest[1]) || 5);
      return m ? [`Added ${SP[m.sp].name} (level ${m.lvl}) to your Overmon box.`] : [`Usage: /overmon give <${L.OV_KEYS.join('|')}> [level]`];
    }
    case 'shards': st.shards += Math.max(1, Math.min(10000, Number(rest[0]) || 100)); return [`You have ${st.shards} star shards.`];
    case 'list': return st.team.length ? st.team.map(m => `${SP[m.sp].name} Lv${m.lvl}${st.squad.includes(m.uid) ? ' (squad)' : ''}`) : ['You have no Overmon yet. Press O to choose a starter.'];
    default: return ['/overmon open|list|keeper|follow|stay|orbs [n]|heal|give <species> [level]|shards [n]   (or press O; summon one with /summon flarret)'];
  }
}
export function locate(kind, x, z) {
  if (kind === 'overmon_lab') { const k = findOvermonKeeper(x, z); return k ? { x: Math.floor(k.x), y: k.y, z: Math.floor(k.z) } : null; }
  const s = findOvermonPlace(kind === 'orb_stop' ? 'orb_stop' : 'overmon_arena', x, z);
  return s ? { x: s.loc.x, y: s.loc.y, z: s.loc.z } : null;
}
export function exportState() { return { ...L.exportState(st), ...K.exportExtra(st) }; }
export function importState(scene, raw) {
  sceneRef = scene;
  st = K.importExtra(L.importState(raw), raw);
  squadKey = ''; snapNext = true; prevPP = null; order = 'follow'; target = null; mineQ = []; armed = null; offerT = 3;
  fighters.clear();
}
export function clear(scene) {
  sceneRef = scene;
  UI.close();
  for (const w of [...wilds]) removeWild(w);
  for (const s of squad) dropBody(s);
  squad.length = 0;
  for (const s of shots) { scene.remove(s.mesh); }
  shots.length = 0;
  for (const t of thrown) dropThrown(t);
  thrown.length = 0;
  for (const e of keepers.values()) dropKeeper(e);
  keepers.clear(); keeperT = 0; outTrade = null; inTrade = null;
  fighters.clear();
  squadKey = ''; arenaLock = null; lastDim = null; snapNext = true; prevPP = null; order = 'follow'; target = null; mineQ = []; armed = null; offerT = 3;
  st = L.newState();
}
// The presence field other players use to draw your squad (main.js adds it to the presence message).
export function presenceExtra() {
  const s = st.started ? L.packSquad(st) : '';
  return s ? { ov: s } : {};
}
export const started = () => st.started;
export const stateOf = () => st;

// The Block Lab test world does not interrupt with the first-Overmon offer.
export function skipStarterOffer() { offerT = 0; }
