// The Bedrock Golem: the mob definition, its slow walk, its raised-arm attack and where it spawns. No Three.js import
// (mobs.js builds the model from `parts`), so Node tests can load it. mobs.js adds BEDROCK_MOBS and calls golemStep / golemSpawnSpot.
import { GOLEM_HEIGHT, GOLEM_HALF, GOLEM_HP, GOLEM_WINDUP, GOLEM_COOLDOWN, GOLEM_CAP, golemCanReach, canSpawnGolem, bedrockHeight } from './bedrockdim.js';

const DARK = 0x3a3a3e, MID = 0x4a4a50, LIGHT = 0x5c5c64;
// Model parts: [width, height, depth, x, y, z, color]. Ten boxes. The arms are parts 4 and 5 (they are raised before a hit).
const ARM_Y = 24.5;
export const GOLEM_PARTS = [
  [2.6, 16, 2.8, -1.8, 8, 0, DARK], [2.6, 16, 2.8, 1.8, 8, 0, DARK],             // legs
  [6.4, 4, 3.6, 0, 18, 0, MID],                                                   // hips
  [8, 18, 4.6, 0, 29, 0, LIGHT],                                                  // chest
  [2.6, 25, 2.8, -5.6, ARM_Y, 0, MID], [2.6, 25, 2.8, 5.6, ARM_Y, 0, MID],       // arms (hands at the bottom)
  [6, 6.4, 5, 0, 41.2, 0.3, LIGHT],                                               // head
  [1.8, 3.6, 1.8, 0, 46.2, 0.3, DARK],                                            // the crown spike: its top is at 48
  [1.2, 0.9, 0.3, -1.3, 41.6, 2.9, 0xff8a3a], [1.2, 0.9, 0.3, 1.3, 41.6, 2.9, 0xff8a3a],       // eyes
];
export const BEDROCK_MOBS = {
  bedrock_golem: { name: 'Bedrock Golem', bedrock: true, w: GOLEM_HALF * 2, h: GOLEM_HEIGHT, hp: GOLEM_HP, dmg: 0, speed: 1.6, jump: true, parts: GOLEM_PARTS },
};

// One frame of a golem. c: { player, dx, dz, dy, hd, callbacks, opts, moveBody }. Returns true (it did everything itself).
export function golemStep(m, dt, c) {
  const { hd, dy, dx, callbacks, opts } = c;
  if (m.freezeT > 0) {                                   // Freeze Time: it stands still, tinted blue
    m.freezeT -= dt; m.vel.x = m.vel.z = 0; m.bgWind = 0;
    m.group.position.copy(m.pos);
    for (const mat of m.group.userData.mats) mat.emissive.setHex(0x2266ff);
    return true;
  }
  m.bgOpen = false;                                     // a hit this frame has been dealt with (mobs.js hitMob only hurts it when a Bedrock weapon opened it)
  if (m.knockT > 0) { m.knockT = 0; m.vel.y = Math.min(m.vel.y, 0); }      // far too big to be pushed
  const calm = opts.peaceful || (opts.friendly && m.playerHit <= 0) || (opts.invisible && hd > (opts.invisRange || 3));
  const chase = !calm && hd < 64 && (m.fearT || 0) <= 0;
  const reach = golemCanReach(hd, dy);
  // slow walk towards the player, stopping when the body is next to them
  const want = chase && hd > GOLEM_HALF + 1.2 && (m.bgWind || 0) <= 0;
  const sp = m.def.speed * (opts.mobSpeed || 1) * (m.slowT > 0 ? m.slowMul : 1);
  m.vel.x = want && hd > 0.01 ? dx / hd * sp : 0;
  m.vel.z = want && hd > 0.01 ? c.dz / hd * sp : 0;
  m.vel.y = Math.max(m.vel.y - 28 * dt, -30);
  const h = m.height; m.height = 3;                     // it walks like a 3 block high body: its 48 block height goes through arches
  c.moveBody(m, dt);
  m.height = h;
  if (m.onGround && (m.bumpX || m.bumpZ)) m.vel.y = 9;
  if (m.onGround && m.vel.y < 0) m.vel.y = 0;
  // the attack: raise the arm, then bring it down; it only hurts if you are still within reach
  if (!chase) m.bgWind = 0;
  else if ((m.bgWind || 0) > 0) {
    m.bgWind -= dt;
    if (m.bgWind <= 0) { m.bgWind = 0; m.atkCd = GOLEM_COOLDOWN; if (reach && callbacks.onBedrockHit) callbacks.onBedrockHit(m); }
  } else if (reach && m.atkCd <= 0) m.bgWind = GOLEM_WINDUP;
  // look
  if (hd > 0.01 && chase) m.group.rotation.y = Math.atan2(dx, c.dz);
  const k = m.bgWind > 0 ? Math.min(1, (GOLEM_WINDUP - m.bgWind) / (GOLEM_WINDUP * 0.6)) : 0;
  const kids = m.group.children;
  for (const i of [4, 5]) if (kids[i]) { kids[i].position.y = ARM_Y + k * 9; kids[i].rotation.x = -k * 0.9; }
  m.group.position.copy(m.pos);
  const lit = m.hurt > 0 ? 0xff3333 : 0x000000;
  for (const mat of m.group.userData.mats) mat.emissive.setHex(lit);
  return true;
}

// A place for a new golem 42 to 62 blocks from the player, on the ground; or null. h: { rnd, standable(x, y, z), clear(x, y, z), seed }.
// (Active golems are at most GOLEM_CAP, and not close together.)
export function golemSpawnSpot(playerPos, golems, h) {
  for (let tries = 0; tries < 6; tries++) {
    const a = h.rnd() * Math.PI * 2, d = 42 + h.rnd() * 20;
    const x = Math.floor(playerPos.x + Math.cos(a) * d), z = Math.floor(playerPos.z + Math.sin(a) * d);
    let nearest = Infinity;
    for (const g of golems) nearest = Math.min(nearest, Math.hypot(g.pos.x - x, g.pos.z - z));
    if (!canSpawnGolem(golems.length, nearest)) continue;                 // spread out: a few per area, never crowded
    const y = bedrockHeight(h.seed, x, z) + 1;
    if (h.standable(x, y, z) && h.clear(x + 0.5, y, z + 0.5)) return { x: x + 0.5, y, z: z + 0.5 };
  }
  return null;
}
export { GOLEM_CAP };
