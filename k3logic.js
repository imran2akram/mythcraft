// K3 Weapons and armour: the rules (no Three.js, no screen). k3.js does the drawing and the clicking; this file keeps the numbers.
import { K3_I, K3_ARMOUR, SET_SIZE } from './k3items.js';
import { POWER_CAPS } from './balance.js';

// ---------- caps ----------
export const SPECIAL_DMG_CAP = POWER_CAPS.dmg;     // no special does more than 10
export const MIN_SPECIAL_CD = 1;                    // and every special has a cooldown of at least a second

// ---------- weapons: what each one does (cooldowns in seconds, damage in half hearts) ----------
export const BOOMERANG = { dmg: 4, range: 12, outSpeed: 18, backSpeed: 20, cd: 1.5, maxT: 3 };
export const SLINGSHOT = { dmg: 3, speed: 24, cd: 0.5 };                 // costs 1 Cobblestone a shot
export const WATER_GUN = { push: 4, speed: 20, cd: 0.12, life: 0.6 };      // 0 damage
export const SNOW_CANNON = { dmg: 1, speed: 20, cd: 1.2, count: 3, spread: 0.1, push: 13 };   // costs 1 Snowball a volley
export const NINJA = { dmg: 3, speed: 28, cd: 0.3 };
export const WHIP = { pull: 5, reach: 0.5 };
export const LANCE = { base: 5, maxCharge: 3, perSpeed: 0.4 };           // never more than 8 (the Netherite Sword)
export const HAMMER = { dmg: 3, radius: 3.5, cd: 4, push: 9 };
export const ICE_SWORD = { slow: 3, mul: 0.5 };
export const LSPEAR = { dmg: 6, speed: 26, cd: 3 };

// Lance: damage on foot is 5; riding at speed (blocks a second) adds up to 3.
export const lanceDamage = (riding, speed) => LANCE.base + (riding ? Math.min(LANCE.maxCharge, Math.max(0, speed) * LANCE.perSpeed) : 0);

// Boomerang: how far from the thrower it is `t` seconds after the throw. Out at outSpeed until `range`, then back (the caller
// aims it at the thrower). Returns { out: true/false, dist }.
export const boomerangOutTime = () => BOOMERANG.range / BOOMERANG.outSpeed;
export function boomerangDist(t) {
  const to = boomerangOutTime();
  if (t <= to) return { out: true, dist: t * BOOMERANG.outSpeed };
  return { out: false, dist: Math.max(0, BOOMERANG.range - (t - to) * BOOMERANG.backSpeed) };
}

// A snowball volley: `count` directions in a little fan around `dir` ({x,y,z}); returns plain vectors.
export function fan(dir, count, spread) {
  const out = [];
  const yaw = Math.atan2(dir.x, dir.z), horiz = Math.hypot(dir.x, dir.z);
  for (let i = 0; i < count; i++) {
    const a = (i - (count - 1) / 2) * spread;
    out.push({ x: Math.sin(yaw + a) * horiz, y: dir.y, z: Math.cos(yaw + a) * horiz });
  }
  return out;
}

// A push for a mob at (mx, mz) away from (fx, fz): the knockback numbers hitMob uses (kx, kz).
export function pushVec(mx, mz, fx, fz, force) {
  const dx = mx - fx, dz = mz - fz, l = Math.hypot(dx, dz) || 1;
  return { kx: dx / l * force, kz: dz / l * force };
}
// The whip pulls toward the player instead.
export const pullVec = (mx, mz, px, pz, force) => pushVec(mx, mz, px, pz, -force);

// ---------- armour sets ----------
// How many pieces of each set a worn list (stacks or null) has: { cape: 1, knight: 3 }.
export function setCounts(worn) {
  const out = {};
  for (const s of worn || []) {
    const a = s && K3_ARMOUR[s.id];
    if (a) out[a.set] = (out[a.set] || 0) + 1;
  }
  return out;
}
const has = (worn, id) => (worn || []).some(s => s && s.id === id);
// Every small bonus from what you wear. Nothing is big: each is a few percent, or one small trick.
export function bonuses(worn) {
  const c = setCounts(worn);
  const frac = set => (c[set] || 0) / SET_SIZE[set];
  const diving = has(worn, K3_I.DIVING_HELMET) && has(worn, K3_I.DIVING_SUIT);
  return {
    slowFall: !!c.cape,                                       // Superhero Cape
    spellCdMul: 1 - 0.15 * frac('wizard'),                    // Wizard Hat and Robe: wand cooldowns x0.85 with both
    boatMul: c.pirate ? 1.25 : 1,                             // Pirate Hat
    meleeMul: c.viking ? 1.05 : 1,                            // Viking Helmet: +5%
    swingMul: 1 - 0.15 * frac('samurai'),                     // Samurai: swings up to 15% faster
    invisible: c.invis === SET_SIZE.invis,                    // the whole Invisibility set
    waterBreath: diving,                                      // Diving Helmet and Suit
    swimMul: 1 + 0.1 * (c.diving || 0),                       // each diving piece: 10% faster swimming (30% for all three)
    spaceSuit: has(worn, K3_I.SPACE_HELMET) && has(worn, K3_I.SPACE_SUIT),
    jetpack: has(worn, K3_I.JETPACK_ARMOUR),
  };
}
// Mobs lose track of an invisible player beyond this many blocks (the Invisibility Cloak is 3; this set is not perfect).
export const INVIS_RANGE = 6;

// Space suit on the Moon or Mars: low gravity under control. A little faster, a bit better jump, no fall damage.
export const isSpaceWorld = dim => dim === 'moon' || dim === 'mars';
export const spaceWalkMul = (bon, dim) => (bon.spaceSuit && isSpaceWorld(dim) ? 1.15 : 1);
export const spaceJumpMul = (bon, dim) => (bon.spaceSuit && isSpaceWorld(dim) ? 1.15 : 1);

// Slow fall: sinking never faster than this (blocks a second).
export const SLOW_FALL_SPEED = 4;
export const slowFallVel = vy => Math.max(vy, -SLOW_FALL_SPEED);

// ---------- jetpack armour ----------
// Hold Jump in the air to rise gently; hold Sneak to hover. Fuel lasts FUEL seconds of thrust and refills on the ground.
export const JET = { fuel: 5, rise: 3.2, accel: 8, hoverDrain: 0.5, refill: 1.5, minToStart: 0.3 };
// One step: state { fuel }, input { jump, sneak, onGround }. Returns { fuel, vy } where vy is the vertical speed to head for (null = leave it alone).
export function jetStep(fuel, dt, input) {
  if (input.onGround) return { fuel: Math.min(JET.fuel, fuel + JET.refill * dt), vy: null, thrusting: false };
  if (fuel <= 0) return { fuel: 0, vy: null, thrusting: false };
  if (input.jump) return { fuel: Math.max(0, fuel - dt), vy: JET.rise, thrusting: true };
  if (input.sneak) return { fuel: Math.max(0, fuel - dt * JET.hoverDrain), vy: 0, thrusting: true };
  return { fuel, vy: null, thrusting: false };
}
