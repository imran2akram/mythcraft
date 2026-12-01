// Behaviour of the structure mobs: villagers (work in the day, go home at night, run from monsters), the wandering
// trader, iron golems (hit monsters), snow golems (throw snowballs), guardians (laser beam), evokers (summon vexes)
// and vexes. mobs.js calls structAI for every mob that has an `sx` field; it returns true when it moved the mob itself.
import { moveBody } from './world.js';
import { hitMob, spawnMob } from './mobs.js';
import { fxSpawn, fxBurst } from './fx.js';
import { villagerShouldBeHome, FATIGUE_SECONDS } from './structlogic.js';

// Shared with structfx.js: the time of day, whether a raid is on, the Elder Guardian's Mining Fatigue, the scene.
export const sxState = { scene: null, dayTime: 0.25, raidOn: false, fatigue: 0, onFatigue: null };

const rnd = Math.random;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Walk (dx, dz is a direction, 0 to stop) with gravity and hopping up one block, like the animals do.
function step(m, dt, dx, dz, speed) {
  const l = Math.hypot(dx, dz);
  if (m.knockT > 0) { m.vel.x = m.kx; m.vel.z = m.kz; }
  else { m.vel.x = l > 0.001 ? dx / l * speed : 0; m.vel.z = l > 0.001 ? dz / l * speed : 0; }
  m.vel.y = Math.max(m.vel.y - 28 * dt, -30);
  moveBody(m, dt);
  if (m.knockT <= 0 && m.onGround && (m.bumpX || m.bumpZ) && m.def.jump && l > 0.001) m.vel.y = 8;
  if (m.onGround && m.vel.y < 0) m.vel.y = 0;
  if (l > 0.001) m.group.rotation.y = Math.atan2(dx, dz);
  m.group.position.copy(m.pos);
  const flash = m.hurt > 0 ? 0xff3333 : 0x000000;
  for (const mat of m.group.userData.mats) mat.emissive.setHex(flash);
}

// Walk towards a point; returns how far away it still is.
function goTo(m, dt, tx, tz, speed) {
  const dx = tx - m.pos.x, dz = tz - m.pos.z, d = Math.hypot(dx, dz);
  step(m, dt, d > 0.5 ? dx : 0, d > 0.5 ? dz : 0, speed);
  return d;
}

const isMonster = o => !o.def.animal && !o.def.friendly && !o.ally && o.hp > 0 && !o.def.passive;
function nearestMonster(m, mobs, r) {
  let best = null, bd = r;
  for (const o of mobs) {
    if (!isMonster(o)) continue;
    const d = Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z, (o.pos.y - m.pos.y) * 0.5);
    if (d < bd) { bd = d; best = o; }
  }
  return best && { mob: best, d: bd };
}

// ---------- villagers and the trader ----------
function npc(m, dt, mobs) {
  const home = m.homePos, work = m.workPos;
  const scared = nearestMonster(m, mobs, 9);
  if (scared) {                                              // run away from monsters
    const dx = m.pos.x - scared.mob.pos.x, dz = m.pos.z - scared.mob.pos.z;
    step(m, dt, dx, dz, 3.6);
    return true;
  }
  if (m.def.sx === 'villager' && home && work && villagerShouldBeHome(sxState.dayTime, sxState.raidOn)) {
    // night (or a raid): out the door first, then in to the bed
    const atDoor = Math.hypot(m.pos.x - work.x, m.pos.z - work.z) < 1.6;
    const inside = Math.hypot(m.pos.x - home.x, m.pos.z - home.z) < 3.2;
    if (inside || atDoor || m.toHome) { m.toHome = true; goTo(m, dt, home.x, home.z, 2.4); }
    else goTo(m, dt, work.x, work.z, 2.4);
    if (Math.hypot(m.pos.x - home.x, m.pos.z - home.z) < 0.9) m.toHome = false;
    return true;
  }
  m.toHome = false;
  // daytime: leave the house, then wander about near the door
  const base = m.def.sx === 'trader' ? (home || m.pos) : (work || m.pos);
  if (m.def.sx === 'villager' && home && Math.hypot(m.pos.x - home.x, m.pos.z - home.z) < 3.2) { goTo(m, dt, work.x, work.z, 2); return true; }
  m.wanderT = (m.wanderT || 0) - dt;
  if (m.wanderT <= 0) {
    m.wanderT = 2 + rnd() * 4;
    const far = flat(m.pos, base) > 7;
    const a = far ? Math.atan2(base.z - m.pos.z, base.x - m.pos.x) : rnd() * Math.PI * 2;
    const idle = !far && rnd() < 0.4;
    m.wanderDir.set(idle ? 0 : Math.cos(a), idle ? 0 : Math.sin(a));
  }
  step(m, dt, m.wanderDir.x, m.wanderDir.y, m.def.speed);
  return true;
}

// ---------- golems ----------
function golem(m, dt, player, mobs) {
  const t = nearestMonster(m, mobs, 16);
  if (t) {
    const dx = t.mob.pos.x - m.pos.x, dz = t.mob.pos.z - m.pos.z, hd = Math.hypot(dx, dz);
    step(m, dt, hd > 1.8 ? dx : 0, hd > 1.8 ? dz : 0, 3.4);
    if (hd < 2.4 && m.atkCd <= 0) {
      hitMob(t.mob, 12 + Math.floor(rnd() * 8), m.pos);
      t.mob.vel.y = 9;                                       // flings the monster up
      t.mob.playerHit = 0;
      m.atkCd = 1.2;
      fxBurst(t.mob.pos.x, t.mob.pos.y + 1, t.mob.pos.z, 8, 0xdddddd, 3, 0.6);
    }
    return true;
  }
  // idle: stay near where it started (a village), or follow the player if it was built by hand
  const home = m.homePos;
  const target = home || (flat(m.pos, player.pos) > 6 && flat(m.pos, player.pos) < 40 ? player.pos : null);
  if (target && flat(m.pos, target) > (home ? 9 : 5)) { goTo(m, dt, target.x, target.z, 2.2); return true; }
  m.wanderT = (m.wanderT || 0) - dt;
  if (m.wanderT <= 0) { m.wanderT = 3 + rnd() * 4; const a = rnd() * Math.PI * 2, idle = rnd() < 0.55; m.wanderDir.set(idle ? 0 : Math.cos(a), idle ? 0 : Math.sin(a)); }
  step(m, dt, m.wanderDir.x, m.wanderDir.y, 1.2);
  return true;
}

// ---------- snow golems ----------
function snowman(m, dt, player, mobs) {
  const t = nearestMonster(m, mobs, 11);
  if (t && m.atkCd <= 0) {
    m.atkCd = 1.1;
    const from = { x: m.pos.x, y: m.pos.y + 1.5, z: m.pos.z }, to = { x: t.mob.pos.x, y: t.mob.pos.y + t.mob.height * 0.6, z: t.mob.pos.z };
    for (let i = 0; i < 8; i++) {                            // a little trail of snow flying to the monster
      const k = i / 8;
      fxSpawn(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, from.z + (to.z - from.z) * k, 0, 0.2, 0, 0xffffff, 0.35, 2);
    }
    hitMob(t.mob, 2.5, m.pos);
    t.mob.kx *= 0.3; t.mob.kz *= 0.3;                        // snowballs only push a little
  }
  if (t) m.group.rotation.y = Math.atan2(t.mob.pos.x - m.pos.x, t.mob.pos.z - m.pos.z);
  m.wanderT = (m.wanderT || 0) - dt;
  if (m.wanderT <= 0) { m.wanderT = 3 + rnd() * 4; const a = rnd() * Math.PI * 2, idle = rnd() < 0.6; m.wanderDir.set(idle ? 0 : Math.cos(a), idle ? 0 : Math.sin(a)); }
  step(m, dt, t ? 0 : m.wanderDir.x, t ? 0 : m.wanderDir.y, 0.9);
  if (t) m.group.rotation.y = Math.atan2(t.mob.pos.x - m.pos.x, t.mob.pos.z - m.pos.z);
  return true;
}

// ---------- guardians: the beam ----------
function guardianBeam(m, dt, player, cb, opts) {
  const bm = m.def.beam;
  const dx = player.pos.x - m.pos.x, dy = player.pos.y + 0.9 - (m.pos.y + 0.5), dz = player.pos.z - m.pos.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < bm.range && !(opts && opts.invisible && dist > 4)) {
    m.beamT = (m.beamT || 0) + dt;
    if (rnd() < 0.5) fxSpawn(m.pos.x, m.pos.y + 0.5, m.pos.z, 0, 0.4, 0, 0xffe080, 0.4, 0);          // charging sparks
    if (m.beamT >= bm.charge) {
      m.beamT = 0;
      for (let i = 0; i <= 14; i++) {                        // the beam
        const k = i / 14;
        fxSpawn(m.pos.x + dx * k, m.pos.y + 0.5 + dy * k, m.pos.z + dz * k, 0, 0, 0, i % 2 ? 0xffd060 : 0x66ffee, 0.5, 0);
      }
      cb.onHurt(bm.dmg * ((opts && opts.dmgMul) || 1), m.pos);
      if (m.def.elder) { sxState.fatigue = FATIGUE_SECONDS; if (sxState.onFatigue) sxState.onFatigue(); }
    }
  } else m.beamT = Math.max(0, (m.beamT || 0) - dt);
}

// ---------- evokers: summon vexes ----------
function evokerSummon(m, dt, player, mobs) {
  const s = m.def.summon;
  m.summonT = (m.summonT === undefined ? 3 : m.summonT) - dt;
  if (m.summonT > 0) return;
  const d = Math.hypot(player.pos.x - m.pos.x, player.pos.z - m.pos.z);
  if (d > s.range) return;
  if (!sxState.scene || mobs.filter(o => o.key === s.key && o.hp > 0).length >= s.max) return;
  m.summonT = s.cd;
  fxBurst(m.pos.x, m.pos.y + 1, m.pos.z, 14, 0x8a50d8, 3, 0.8);
  for (let i = 0; i < s.n; i++) {
    const a = rnd() * Math.PI * 2;
    spawnMob(sxState.scene, s.key, { x: m.pos.x + Math.cos(a) * 1.2, y: m.pos.y + 1.4, z: m.pos.z + Math.sin(a) * 1.2 }, {});
  }
}

// mobs.js calls this for every mob with an `sx` field. True means "I moved it, skip the usual movement".
export function structAI(m, dt, player, cb, opts, mobs) {
  const def = m.def;
  if (def.ttl && m.ttl === undefined) m.ttl = def.ttl;
  switch (def.sx) {
    case 'villager': case 'trader': return npc(m, dt, mobs);
    case 'golem': return golem(m, dt, player, mobs);
    case 'snowman': return snowman(m, dt, player, mobs);
    case 'guardian': guardianBeam(m, dt, player, cb, opts); return false;
    case 'evoker': evokerSummon(m, dt, player, mobs); return false;
    default: return false;
  }
}
