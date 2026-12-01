// Team Battle PEACE TIME rules: the Base Flag block, the 24-block base zone, and "no following".
// During peace time (1) a player can't walk into the other team's base zone (they are pushed out), and (2) enemies
// can't see or track each other and are gently pushed apart if they come within 16 blocks. All of it is off once peace
// time ends. Spectators (out players) are not affected. Pure functions: no imports, tests load this file alone.
// blocks.js adds the Base Flag to B, BLOCKS, TILE_NAMES and the texture painter (ids follow on from the Coin Store).

export const FIRST_ID = 464;
export const BASE_FLAG_BLOCK = { name: 'Base Flag', hard: 1, top: 'flag_top', side: 'flag_side', bottom: 'flag_top' };
export const PEACE_B = { BASE_FLAG: FIRST_ID };
export const PEACE_BLOCKS = [BASE_FLAG_BLOCK];
export const LAST_ID = FIRST_ID;

export const ZONE_R = 24;       // the base zone around a flag
export const KEEP_R = 16;       // enemies this close get pushed apart (no following)
export const PUSH_STEP = 0.2;   // how far the one who moved closer is nudged each frame

const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const PEACE_TILES = {
  flag_top: (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? rgb('#5a3a1a') : rgb('#7a5230')),
  flag_side: (x, y) => {
    if (x >= 3 && x <= 4) return rgb('#e8e0c8');                        // the pole
    if (x >= 5 && x <= 13 && y >= 2 && y <= 9) return (x + y) % 5 === 0 ? rgb('#ffffff') : rgb('#e03a3a');   // the flag
    return y > 13 ? rgb('#5a3a1a') : rgb('#7a5230');
  },
};
export const PEACE_TILE_NAMES = Object.keys(PEACE_TILES);
export const PEACE_COLORS = { flag_top: '#7a5230', flag_side: '#e03a3a' };
export function paintPeaceTile(ctx, ox, oy, name, r) {
  const fn = PEACE_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y);
    const k = 1 + (r() - 0.5) * 0.08;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}

const validTeam = t => t === 'r' || t === 'b';
const otherTeam = t => (t === 'r' ? 'b' : 'r');
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const isPos = p => !!p && Number.isFinite(p.x) && Number.isFinite(p.z);

// Are the peace rules on at all? Only in the peace phase of a started battle.
export const peaceOn = phase => phase === 'peace';

// Is this horizontal position inside the zone around `flag` ({x, z} or null = no flag, no zone)?
export const inZone = (pos, flag, r = ZONE_R) => isPos(pos) && isPos(flag) && flat(pos, flag) < r;

// Which team's zone stops me? `flags`: { r, b }. Returns the zone's team when I (team `mine`) am inside an ENEMY zone
// during peace time, else null. Spectators (`out`) are never stopped.
export function blockedZone(mine, flags, phase, pos, out = false) {
  if (out || !peaceOn(phase) || !validTeam(mine)) return null;
  const t = otherTeam(mine);
  return inZone(pos, flags[t]) ? t : null;
}

// Where to put a player who is inside a zone: the nearest spot just outside it, in a straight line from the flag.
// Returns { x, z } (or null if they are not inside).
export function pushOutOfZone(pos, flag, r = ZONE_R, margin = 0.4) {
  if (!inZone(pos, flag, r)) return null;
  let dx = pos.x - flag.x, dz = pos.z - flag.z;
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) { dx = 1; dz = 0; } else { dx /= len; dz /= len; }
  return { x: flag.x + dx * (r + margin), z: flag.z + dz * (r + margin) };
}

// Can `me` and `other` (teams) see each other? No: enemies are hidden from each other during peace time. Teammates,
// players without a team and spectators always can. (Spectators are not drawn anyway.)
export function canSee(myTeam, otherTeamId, phase, meOut = false, otherOut = false) {
  if (meOut || otherOut || !peaceOn(phase)) return true;
  return !(validTeam(myTeam) && validTeam(otherTeamId) && myTeam !== otherTeamId);
}

// Keep tracking powers and items quiet: filter a list of players ({ tm, ot, ... }) down to the ones I may track.
export const trackable = (myTeam, phase, meOut, list) => list.filter(o => canSee(myTeam, o.tm, phase, meOut, !!o.ot));

// No following: I moved from `prev` to `now`, an enemy stands at `enemy`. If we are within KEEP_R and I got closer,
// return the gentle nudge { x, z } (a vector of length <= PUSH_STEP, away from them); otherwise null.
export function followPush(prev, now, enemy, r = KEEP_R, step = PUSH_STEP) {
  if (!isPos(prev) || !isPos(now) || !isPos(enemy)) return null;
  const d1 = flat(now, enemy);
  if (d1 >= r || d1 >= flat(prev, enemy)) return null;
  let dx = now.x - enemy.x, dz = now.z - enemy.z;
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) { dx = 1; dz = 0; } else { dx /= len; dz /= len; }
  const s = Math.min(step, r - d1);
  return { x: dx * s, z: dz * s };
}
