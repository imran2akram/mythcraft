// Team Battle (Survive) PEACE TIME rules: "no following". During peace time enemies can't see or track each other and are
// gently pushed apart if they come within 16 blocks. All of it is off once peace time ends. Spectators (out players) are
// not affected. Pure functions: no imports, tests load this file alone.

export const KEEP_R = 16;       // enemies this close get pushed apart (no following)
export const PUSH_STEP = 0.2;   // how far the one who moved closer is nudged each frame

const validTeam = t => t === 'r' || t === 'b';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const isPos = p => !!p && Number.isFinite(p.x) && Number.isFinite(p.z);

// Are the peace rules on at all? Only in the peace phase of a started battle.
export const peaceOn = phase => phase === 'peace';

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
