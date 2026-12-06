// Overmon in the world (game side): wild Overmon that spawn by biome, catching with a Catch Orb, your squad of 3 that follows you and
// fights monsters, Orb Stops, Overmon Arenas and the key O screen. Rules are in overmonlogic.js, screens in overmonui.js, models in
// overmonmodel.js, the places in overmonplaces.js. main.js calls the functions at the bottom.
import * as THREE from 'three';
import { getBlock, isSolid, moveBody, surfaceY, SEA, biomeAt, overmonPlacesWithin, findOvermonPlace } from './world.js';
import { B } from './blocks.js';
import { I } from './items.js';
import * as Mobs from './mobs.js';
import * as L from './overmonlogic.js';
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
  if (b.onGround && (b.bumpX || b.bumpZ) && (wx || wz)) b.vel.y = 7.5;                              // hop up steps
  b.speedNow = Math.hypot(b.vel.x, b.vel.z);
}

// ---------- wild Overmon ----------
function addWild(spId, lvl, x, y, z, float = false) {
  const b = makeBody(spId, x, y, z, rnd() * 6.28);
  b.rec = { sp: spId, lvl }; b.float = float; b.baseY = y;
  setTag(b, `${SP[spId].name} Lv${lvl}`);
  wilds.push(b);
  return b;
}
function removeWild(b) { dropBody(b); const i = wilds.indexOf(b); if (i >= 0) wilds.splice(i, 1); }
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
  spawnT = 2.5;
  if (wilds.filter(w => flat(w.pos, ppos) < L.WILD_RANGE).length >= L.WILD_CAP || rnd() < 0.25) return;
  const s = sampleSpot(ppos, ctx, dim);
  if (!s || !s.els.length) return;
  const sp = L.pickSpecies(s.els, rnd);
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
    b.uid = m.uid; b.m = m; b.f = fighterOf(m); b.atkCd = rnd() * 0.5;
    setTag(b, `${SP[m.sp].name} Lv${m.lvl}`);
    squad.push(b);
  });
}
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
    L.tickFighter(f, dt);
    if (was && f.faint <= 0) ctx.toast('💫 Back up!', `${sp.name} woke up.`);
    if (f.faint > 0) { s.group.rotation.z = Math.PI / 2; s.group.position.y = s.pos.y + 0.3; landStep(s, dt, 0, 0, 0); s.group.position.set(s.pos.x, s.pos.y + 0.3, s.pos.z); continue; }
    s.group.rotation.z = 0;
    if (flat(s.pos, pp) > L.TELEPORT_DIST || Math.abs(s.pos.y - pp.y) > 20) { s.pos.set(pp.x + (rnd() - 0.5) * 2, pp.y, pp.z + (rnd() - 0.5) * 2); s.vel.set(0, 0, 0); }
    s.atkCd = Math.max(0, s.atkCd - dt);
    // a monster near me or near you: fight it
    let foe = noFight ? null : Mobs.nearestHostile(s.pos, L.AGGRO_RANGE);
    if (!foe && !noFight) foe = Mobs.nearestHostile(pp, L.AGGRO_RANGE - 2);
    let wx = 0, wz = 0, speed = 2.4 + sp.spd / 40;
    if (foe) {
      const dx = foe.pos.x - s.pos.x, dz = foe.pos.z - s.pos.z, d = Math.hypot(dx, dz) || 1, reach = ranged ? 7 : 1.7;
      s.yaw = Math.atan2(dx, dz);
      if (d > reach) { wx = dx / d; wz = dz / d; }
      else if (s.atkCd <= 0 && Math.abs(foe.pos.y - s.pos.y) < 3) {
        s.atkCd = sp.rng > 60 ? 1.1 : 0.9;
        const at = new THREE.Vector3(foe.pos.x, foe.pos.y + foe.height * 0.5, foe.pos.z), dmg = L.worldHit(L.statOf(s.m, 'atk') * (ranged ? 0.85 : 1));
        Mobs.hitMob(foe, dmg, s.pos);
        if (ranged) shot(new THREE.Vector3(s.pos.x, s.pos.y + 0.7, s.pos.z), at, L.EL_COLOR[sp.el]);
        else { s.vel.x += dx / d * 4; s.vel.z += dz / d * 4; }
      }
    } else {
      const dx = pp.x - s.pos.x, dz = pp.z - s.pos.z, d = Math.hypot(dx, dz) || 1;
      if (d > L.FOLLOW_DIST + 0.5 * squad.indexOf(s)) { wx = dx / d; wz = dz / d; speed = Math.min(8, 2.5 + d * 0.9); s.yaw = Math.atan2(dx, dz); }
    }
    landStep(s, dt, wx, wz, speed);
    // monsters next to me hurt me; I faint at 0 and rest for a while
    const near = Mobs.hostilesWithin(s.pos, 1.9).length;
    if (near && L.hurtFighter(f, L.MOB_HIT_PER_SECOND * near * dt)) ctx.toast('💤 Fainted', `${sp.name} needs a rest. It comes back in ${L.FAINT_SECONDS} seconds.`);
  }
}

// ---------- animation ----------
function animateAll(dt) {
  for (const b of wilds) {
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

// ---------- the screens ----------
function uiFor(ctx) {
  return {
    state: () => st, save: () => {},
    orbs: () => ctx.countItem(ORB()), takeOrb: () => ctx.takeItem(ORB()),
    giveOrbs: n => { let got = 0; for (let i = 0; i < n; i++) if (ctx.addItem(ORB())) got++; return got; },
    health: () => ctx.health(), pause: () => ctx.pause(), toast: (a, b) => ctx.toast(a, b),
  };
}
export function openScreen(ctx) {
  if (UI.isOpen()) { UI.close(); return; }
  const ui = uiFor(ctx);
  if (!st.started) UI.openStarter(ui, () => syncSquad(ctx));
  else UI.openOvermon(ui, () => syncSquad(ctx));
}
function startCatch(b, ctx) {
  const ui = uiFor(ctx);
  if (!st.started) { UI.openStarter(ui, () => syncSquad(ctx)); return; }
  UI.openCatch(ui, b.rec, kind => {
    if (kind === 'caught') {
      const m = L.addMon(st, b.rec.sp, b.rec.lvl);
      st.txp += 10;
      removeWild(b);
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
    if (!st.started) { UI.openStarter(ui, () => syncSquad(ctx)); return; }
    UI.openArenaConfirm(ui, s, () => UI.openBattle(ui, s, r => { if (r) syncSquad(ctx); }));
    return;
  }
}

// ---------- the update loop ----------
export function update(dt, ctx) {
  sceneRef = ctx.scene; ctxRef = ctx;
  updateShots(dt);
  const dim = ctx.dim(), ppos = ctx.player.body.pos;
  if (dim !== lastDim) { for (const w of [...wilds]) removeWild(w); lastDim = dim; }
  syncSquad(ctx);
  for (let i = wilds.length - 1; i >= 0; i--) {
    const b = wilds[i], d = flat(b.pos, ppos);
    if (d > DESPAWN_RANGE || b.pos.y < -5) { removeWild(b); continue; }
    b.animT += dt;
    wildAI(b, dt, ppos);
  }
  updateSquad(dt, ctx);
  animateAll(dt);
  spawnTick(dt, ctx, dim, ppos);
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
    case 'heal': for (const f of fighters.values()) { f.hp = f.max; f.faint = 0; } return ['Your Overmon are healed.'];
    case 'give': {
      if (!st.started) st.started = true;
      const m = L.addMon(st, (rest[0] || '').toLowerCase(), Number(rest[1]) || 5);
      return m ? [`Added ${SP[m.sp].name} (level ${m.lvl}) to your Overmon box.`] : [`Usage: /overmon give <${L.OV_KEYS.join('|')}> [level]`];
    }
    case 'shards': st.shards += Math.max(1, Math.min(10000, Number(rest[0]) || 100)); return [`You have ${st.shards} star shards.`];
    case 'list': return st.team.length ? st.team.map(m => `${SP[m.sp].name} Lv${m.lvl}${st.squad.includes(m.uid) ? ' (squad)' : ''}`) : ['You have no Overmon yet. Press O to choose a starter.'];
    default: return ['/overmon open|list|orbs [n]|heal|give <species> [level]|shards [n]   (or press O; summon one with /summon flarret)'];
  }
}
export function locate(kind, x, z) {
  const s = findOvermonPlace(kind === 'orb_stop' ? 'orb_stop' : 'overmon_arena', x, z);
  return s ? { x: s.loc.x, y: s.loc.y, z: s.loc.z } : null;
}
export function exportState() { return L.exportState(st); }
export function importState(scene, raw) {
  sceneRef = scene;
  st = L.importState(raw);
  squadKey = '';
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
  fighters.clear();
  squadKey = ''; arenaLock = null; lastDim = null;
  st = L.newState();
}
// The presence field other players use to draw your squad (main.js adds it to the presence message).
export function presenceExtra() {
  const s = st.started ? L.packSquad(st) : '';
  return s ? { ov: s } : {};
}
export const started = () => st.started;
export const stateOf = () => st;
