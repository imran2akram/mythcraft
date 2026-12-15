// Generic power effects. A power in powers.js can list `fx`: small parts like
// { kind: 'proj', dmg: 9 } or { kind: 'area', r: 6, slow: [4, 0] }. Many powers share this code.
// Kinds: proj, area, lunge, buff, heal, status, summon, radar, build, emp, loot.
// Old powers (Dash, Blast, ...) stay in main.js; everything else runs here.
import * as THREE from 'three';
import { isSolid } from './world.js';
import { hostilesWithin, nearestHostile, hostilesInCone, hitMob, raiseAllies } from './mobs.js';
import { I } from './items.js';
import { POWERS } from './powers.js';
import { capFx } from './balance.js';

const fresh = () => ({
  speedT: 0, speedMul: 1, strT: 0, strMul: 1, shieldT: 0, shieldMul: 1, regenT: 0, regen: 0,
  waterT: 0, nightT: 0, floatT: 0, noFallT: 0, empT: 0,
  lungeT: 0, lunge: null, radar: null, shots: [],
});
let S = fresh();

// What a player's own powers can do to another player: capped so powers stay fair.
const playerDmg = (fx, dmg) => Math.max(1, Math.min(8, fx.pdmg ?? Math.ceil(dmg / 2)));

export function createFx(game) {
  const g = game;

  const enemyNear = (pos, r) => g.enemies().filter(o => Math.hypot(o.x - pos.x, o.y - pos.y, o.z - pos.z) <= r);

  // ---- projectiles ----
  function shoot(fx) {
    const dir = g.dir();
    const from = g.eye().clone().addScaledVector(dir, 0.8);
    const size = fx.size || 0.3;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshBasicMaterial({ color: fx.color || 0xffffff }));
    mesh.position.copy(from);
    g.scene.add(mesh);
    S.shots.push({ mesh, pos: from, vel: dir.clone().multiplyScalar(fx.speed || 28), life: fx.life || 1.5, fx, hit: new Set() });
    return true;
  }

  function hitWith(fx, m) {
    hitMob(m, fx.dmg || 5, g.player.body.pos);
    if (fx.slow) { m.slowT = fx.slow[0]; m.slowMul = fx.slow[1]; }
  }

  function moveShots(dt) {
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const s = S.shots[i];
      s.pos.addScaledVector(s.vel, dt);
      s.mesh.position.copy(s.pos);
      s.life -= dt;
      let done = s.life <= 0 || isSolid(Math.floor(s.pos.x), Math.floor(s.pos.y), Math.floor(s.pos.z));
      const mid = { x: s.pos.x, y: s.pos.y - 0.9, z: s.pos.z };
      for (const m of hostilesWithin(mid, 1.4 + (s.fx.size || 0.3))) {
        if (s.hit.has(m)) continue;
        s.hit.add(m);
        hitWith(s.fx, m);
        if (!s.fx.pierce) { done = true; break; }
      }
      for (const o of enemyNear({ x: s.pos.x, y: s.pos.y - 0.9, z: s.pos.z }, 1.2)) {
        if (s.hit.has(o.peer)) continue;
        s.hit.add(o.peer);
        g.hitPlayer(o.peer, playerDmg(s.fx, s.fx.dmg || 5));
        if (!s.fx.pierce) done = true;
      }
      if (done) { g.scene.remove(s.mesh); S.shots.splice(i, 1); }
    }
  }

  // ---- area effects ----
  function area(fx) {
    const at = g.player.body.pos;
    const eye = g.eye();
    let list;
    if (fx.nearest) {
      const t = nearestHostile(at, fx.r);
      list = t ? [t] : [];
    } else if (fx.cone) {
      list = hostilesInCone(eye, g.dir(), fx.r, Math.cos(Math.PI / 5));
    } else {
      list = hostilesWithin(at, fx.r);
    }
    if (fx.max) list = list.slice(0, fx.max);
    if (!list.length && !fx.always) return false;
    for (const m of list) {
      if (fx.dmg) hitMob(m, fx.dmg, at);
      if (fx.slow) { m.slowT = fx.slow[0]; m.slowMul = fx.slow[1]; }
      if (fx.fear) m.fearT = fx.fear;
      if (fx.pull) pullMob(m, at, fx.pull);
      if (fx.push) pushOne(m, at, fx.push);
      if (fx.drain) g.heal(Math.min(8, list.length * 1.5));
    }
    if (fx.pdmg || fx.hitPlayers) {
      for (const o of enemyNear(at, fx.r)) g.hitPlayer(o.peer, playerDmg(fx, fx.dmg || 4));
    }
    return true;
  }
  function pushOne(m, from, force) {
    const dx = m.pos.x - from.x, dz = m.pos.z - from.z, l = Math.hypot(dx, dz) || 1;
    m.kx = dx / l * force; m.kz = dz / l * force; m.knockT = 0.5;
  }
  function pullMob(m, to, force) {
    const dx = to.x - m.pos.x, dz = to.z - m.pos.z, l = Math.hypot(dx, dz) || 1;
    m.kx = dx / l * force; m.kz = dz / l * force; m.knockT = 0.5;
  }

  // ---- lunge: a leap forward, maybe floating down ----
  function lunge(fx) {
    const b = g.player.body;
    const f = g.forward();
    S.lunge = { speed: fx.speed || 12, dmg: fx.dmg || 0, pdmg: fx.pdmg, hit: new Set(), x: f.x, z: f.z };
    S.lungeT = fx.secs || 0.3;
    b.vel.y = fx.up || 8;
    b.vel.x = f.x * S.lunge.speed;
    b.vel.z = f.z * S.lunge.speed;
    if (fx.float) S.floatT = fx.float;
    S.noFallT = Math.max(S.noFallT, fx.noFall || (fx.float ? 5 : 0));
    return true;
  }
  function moveLunge(dt) {
    if (S.lungeT <= 0) return;
    S.lungeT -= dt;
    const b = g.player.body, L = S.lunge;
    if (!L.dmg) return;
    for (const m of hostilesWithin(b.pos, 1.8)) {
      if (!L.hit.has(m)) { L.hit.add(m); hitMob(m, L.dmg, b.pos); }
    }
    for (const o of enemyNear(b.pos, 2)) {
      if (!L.hit.has(o.peer)) { L.hit.add(o.peer); g.hitPlayer(o.peer, playerDmg(L, L.dmg)); }
    }
  }

  // ---- buffs and statuses ----
  function buff(fx) {
    const secs = fx.secs || 8;
    if (fx.speed) { S.speedMul = fx.speed; S.speedT = secs; }
    if (fx.str) { S.strMul = fx.str; S.strT = secs; }
    if (fx.shield) { S.shieldMul = fx.shield; S.shieldT = secs; }
    if (fx.regen) { S.regen = fx.regen; S.regenT = secs; }
    return true;
  }
  function status(fx) {
    if (fx.what === 'water') S.waterT = fx.secs;
    if (fx.what === 'night') S.nightT = fx.secs;
    if (fx.what === 'invis') g.player.invisT = fx.secs;
    return true;
  }

  // ---- radar: arrows to players (or monsters) shown on the HUD ----
  const radar = fx => { S.radar = { ...fx, t: fx.secs || 15 }; return true; };
  function radarLines() {
    const R = S.radar;
    if (!R) return '';
    const me = g.player.body.pos;
    const rows = [];
    if (R.mobs) for (const m of hostilesWithin(me, R.range)) rows.push({ name: m.def.name, x: m.pos.x, z: m.pos.z, y: m.pos.y });
    for (const o of g.players()) {
      if (o.isMe || !Number.isFinite(o.x) || (R.maxHp && o.hp > R.maxHp)) continue;
      rows.push({ name: o.name, x: o.x, z: o.z, y: o.y });
    }
    rows.forEach(r => { r.d = Math.hypot(r.x - me.x, r.z - me.z); });
    const shown = rows.filter(r => r.d <= R.range).sort((a, b) => a.d - b.d).slice(0, R.max || 3);
    if (!shown.length) return `👁 ${R.label || 'Tracking'}: nobody found (${Math.ceil(R.t)}s)`;
    return shown.map(r => `👁 ${r.name}: ${Math.round(r.d)} blocks ${g.arrow(r.x, r.z)}`).join('\n');
  }

  // ---- other kinds ----
  function build(fx) {
    const f = g.forward(), p = g.player.body.pos;
    const y = Math.floor(p.y) - 1;
    let n = 0;
    for (let d = 1; d <= fx.len; d++) {
      for (const w of [-1, 0, 1]) {
        const x = Math.floor(p.x + f.x * d - f.z * w), z = Math.floor(p.z + f.z * d + f.x * w);
        if (g.getBlock(x, y, z) === 0) { g.changeBlock(x, y, z, fx.block); n++; }
      }
    }
    g.rebuild();
    return n > 0;
  }
  function loot() {
    const prizes = [I.IRON_INGOT, I.COAL, I.ARROW, I.REDSTONE, I.STICK];
    for (let i = 0; i < 4; i++) g.giveItem(prizes[Math.floor(Math.random() * prizes.length)]);
    g.toast('🍀 Lucky find!', 'You found some treasure.');
    return true;
  }
  function emp(fx) { g.sendEmp(fx.secs); g.toast('⚡ EMP!', 'Every player\'s powers are off for a few seconds.'); return true; }

  const PARTS = {
    proj: shoot, area, lunge, buff, status, radar, build, emp, loot,
    heal: fx => { g.heal(fx.amount); return true; },
    summon: fx => { raiseAllies(g.scene, g.player.body.pos, fx.count); return true; },
  };

  // Run every part of a power. Returns true if anything happened (then the cooldown starts).
  function useList(list) {
    let did = false;
    for (const part of list) did = PARTS[part.kind](capFx(part)) || did;       // balance.js: no power goes over the caps
    return did;
  }
  const use = k => useList(POWERS[k].fx);

  // Every frame.
  function update(dt) {
    const dec = key => { S[key] = Math.max(0, S[key] - dt); };
    for (const key of ['speedT', 'strT', 'shieldT', 'regenT', 'waterT', 'nightT', 'floatT', 'noFallT', 'empT']) dec(key);
    if (S.speedT <= 0) S.speedMul = 1;
    if (S.strT <= 0) S.strMul = 1;
    if (S.shieldT <= 0) S.shieldMul = 1;
    if (S.regenT > 0) g.heal(S.regen * dt);
    if (S.radar && (S.radar.t -= dt) <= 0) S.radar = null;
    moveLunge(dt);
    moveShots(dt);
  }

  return {
    use, useList, update, radarLines,
    // While leaping, main.js uses this instead of walking velocity.
    lungeVel: () => (S.lungeT > 0 ? { x: S.lunge.x * S.lunge.speed, z: S.lunge.z * S.lunge.speed } : null),
    reset() { for (const s of S.shots) g.scene.remove(s.mesh); S = fresh(); },
    speedMul: () => S.speedMul,
    strMul: () => S.strMul,
    shieldMul: () => S.shieldMul,
    waterOn: () => S.waterT > 0,
    nightOn: () => S.nightT > 0,
    floating: () => S.floatT > 0,
    noFall: () => S.noFallT > 0,
    emped: () => S.empT > 0,
    empFor(secs) { S.empT = Math.max(S.empT, secs); },
  };
}
