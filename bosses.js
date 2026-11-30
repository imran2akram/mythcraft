// Boss rules that need no graphics, so they can be tested on their own.

// ---------- hydra heads ----------
// The hydra starts with 3 heads. Hits go to the front head; when it is cut off, two grow back after
// 5 seconds, unless the hydra gets hit in that time. It never grows past 7 heads.
export const HYDRA = { startHeads: 3, maxHeads: 7, headHp: 30, regrowDelay: 5, regrowCount: 2 };

export function newHydraHeads() {
  return { heads: Array.from({ length: HYDRA.startHeads }, () => HYDRA.headHp), regrowT: 0 };
}

// A hit lands. Returns true if it cut a head off.
export function hydraHit(h, dmg) {
  h.regrowT = 0;                                   // being hit stops any regrowing
  if (!h.heads.length) return false;               // no heads left: the body takes it all
  h.heads[0] -= dmg;
  if (h.heads[0] > 0) return false;
  h.heads.shift();
  if (h.heads.length < HYDRA.maxHeads) h.regrowT = HYDRA.regrowDelay;
  return true;
}

// Time passes. Returns how many heads just grew back.
export function hydraTick(h, dt) {
  if (h.regrowT <= 0) return 0;
  h.regrowT -= dt;
  if (h.regrowT > 0) return 0;
  h.regrowT = 0;
  const n = Math.min(HYDRA.regrowCount, HYDRA.maxHeads - h.heads.length);
  for (let i = 0; i < n; i++) h.heads.push(HYDRA.headHp);
  return n;
}

// How hard the hydra bites: more heads, more bites.
export const hydraBite = heads => Math.min(12, 4 + heads);
