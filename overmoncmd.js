// Overmon squad orders (rules only: no Three.js, no world access, so Node tests can load it). The game side is overmon.js.
// Follow everywhere (dimension changes, teleports, rides, loading), the orders Follow / Stay / Battle! / Mine!, which blocks the
// squad may mine, who it may fight, and capturing a wild Overmon that your squad knocks out.
import * as L from './overmonlogic.js';

// ---------- following ----------
export const SNAP_DIST = 24;                 // farther than this from you (on the ground) and an Overmon pops to your side
export const JUMP_DIST = 10;                 // you moved this far in one frame: a portal, pad, mirror, /tp or pearl
// Should the squad pop next to you now? `prev` and `now` are your positions (x, y, z), `dimChanged` is true in the frame the dimension changed.
export function shouldSnap(prev, now, dimChanged, loaded = false) {
  if (dimChanged || loaded || !prev) return true;
  return Math.hypot(now.x - prev.x, now.y - prev.y, now.z - prev.z) > JUMP_DIST;
}
// One Overmon far from you (flat distance d, height gap dy): does it pop to you?
export const tooFar = (d, dy) => d > SNAP_DIST || Math.abs(dy) > 20;
// How fast a follower runs to catch up: it keeps pace with a ride.
export const followSpeed = (d, baseSpd) => Math.min(14, Math.max(2.4 + baseSpd / 40, 2.5 + d * 0.9));

// ---------- orders ----------
export const ORDERS = ['follow', 'stay', 'battle', 'mine'];
export const ORDER_LABEL = { follow: 'Follow', stay: 'Stay', battle: 'Battle!', mine: 'Mine!' };
export const isOrder = o => ORDERS.includes(o);
// The order key (full stop) and the screen buttons: it toggles Follow / Stay when nothing is aimed at.
export const toggleStay = o => (o === 'stay' ? 'follow' : 'stay');

// ---------- Mine! ----------
export const MINE_REACH = 24;                // how far from you you can point the squad at a block
export const MINE_MAX = 9;
// Pickaxe tier for an Overmon level (1 wood, 2 stone, 3 iron, 4 diamond). Netherite (5) is never reached.
export const mineTier = lvl => (lvl >= 9 ? 4 : lvl >= 6 ? 3 : lvl >= 3 ? 2 : 1);
export const squadMineTier = mons => mineTier(Math.max(1, ...mons.map(m => m.lvl)));
// Seconds the squad takes for each block: higher levels and a bigger squad are quicker.
export const mineSeconds = (mons, hard = 1) => Math.max(0.5, Math.min(3, (0.6 + 0.4 * Math.max(1, hard)) * 1.6 / (1 + 0.1 * Math.max(0, squadMineTier(mons) - 1) + 0.15 * (mons.length - 1))));
// rules: { getBlock(x,y,z), need(id) -> pickaxe tier needed (0 none), unbreakable(id) -> bool, minable(id) -> bool (not air, water, lava...) }
export function canMineBlock(id, tier, rules) {
  if (!id || !rules.minable(id) || rules.unbreakable(id)) return { ok: false, why: 'The squad cannot mine that.' };
  const need = rules.need(id) || 0;
  if (need > tier) return { ok: false, why: need >= 5 ? 'Nothing the squad has can break that.' : 'That block is too hard for your squad. Level them up for a better pickaxe.' };
  return { ok: true };
}
// The blocks to mine when pointing at (x, y, z) on a face with normal (nx, ny, nz): the 3x3 wall behind that face when all nine are the same kind
// (and mineable at this tier), otherwise just the one block. At most 9.
export function mineSet(hit, tier, rules) {
  const { x, y, z } = hit, id = rules.getBlock(x, y, z);
  if (!canMineBlock(id, tier, rules).ok) return [];
  const nx = Math.abs(hit.nx | 0), ny = Math.abs(hit.ny | 0);
  const axes = ny ? [[1, 0, 0], [0, 0, 1]] : nx ? [[0, 1, 0], [0, 0, 1]] : [[1, 0, 0], [0, 1, 0]];
  const out = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const px = x + axes[0][0] * a + axes[1][0] * b, py = y + axes[0][1] * a + axes[1][1] * b, pz = z + axes[0][2] * a + axes[1][2] * b;
    if (rules.getBlock(px, py, pz) !== id) return [{ x, y, z, id }];
    out.push({ x: px, y: py, z: pz, id });
  }
  return out.slice(0, MINE_MAX);
}

// ---------- Battle! ----------
export const BATTLE_REACH = 30;              // how far you can point at a target
export const MOVE_RANGE_MELEE = 1.7, MOVE_RANGE_RANGED = 7;
// Damage of one element move on a target of element `def` (null for monsters, animals and players: x1). Never above HIT_CAP (10).
export const moveDamage = (atk, ranged, att, def) => Math.max(1, Math.min(L.HIT_CAP, Math.round(L.worldHit(atk * (ranged ? 0.85 : 1)) * (def ? L.elementMul(att, def) : 1))));
// May the squad fight this target? t: { kind: 'mob' | 'animal' | 'wild' | 'player' , ... }.
// opts: { animals: bool (the player chose to), enemyIds: peers on the other side (manhunt / Team Battle), friend(peer) -> bool, mate(peer) -> bool }.
export function targetOk(t, opts = {}) {
  if (!t) return false;
  if (t.kind === 'mob') return !t.ally;
  if (t.kind === 'animal') return opts.animals !== false;
  if (t.kind === 'wild') return true;
  if (t.kind === 'player') {
    const enemies = opts.enemyIds || [];
    if (!enemies.includes(t.peer)) return false;                               // only the other side, and only in Team Battle or a manhunt
    if (opts.friend && opts.friend(t.peer)) return false;
    if (opts.mate && opts.mate(t.peer)) return false;
    return true;
  }
  return false;
}
// What a squad is told when the target is not allowed.
export const targetWhy = t => (t && t.kind === 'player' ? 'Your squad only battles players on the other side of a Team Battle or manhunt.' : 'Point at a monster, an animal or a wild Overmon.');

// ---------- the wild fights back ----------
export const WILD_ATTACK_RANGE = 1.7, WILD_RANGED_RANGE = 6, WILD_COOLDOWN = 1.2;
export const wildMove = (wildMon, att) => moveDamage(L.statOf(wildMon, 'atk'), L.isRanged(L.SP[wildMon.sp]), L.SP[wildMon.sp].el, L.SP[att.sp].el);

// ---------- capture by battle ----------
// A wild Overmon dropped to 0 HP: it joins your squad if there is room, else the box, at its level, full health. Returns { mon, where } or null (box full).
export function captureWild(st, sp, lvl) {
  const room = st.squad.length < L.SQUAD_MAX;
  const m = L.addMon(st, sp, lvl);
  if (!m) return null;
  st.txp += 10;
  return { mon: m, where: room ? 'squad' : 'box', fighter: L.newFighter(m) };
}
export const caughtText = spId => `You caught ${L.SP[spId].name}!`;
