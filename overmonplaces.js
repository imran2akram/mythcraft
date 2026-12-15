// Overmon places (no Three.js, so Node tests can use it): Orb Stops and Overmon Arenas.
//   orb_stop       a small quartz pedestal with a Sea Lantern on a stone-brick floor; right click it for catch orbs
//   overmon_arena  a round stone-brick arena (3 tiers by colour); walk onto the middle to start a battle
//   overmon_lab    a small quartz lab where an Overmon Keeper stands (one is always near spawn; villages get their own, see structures.js)
// Each kind has its own area size and chance (like the Legends): at most one site per area, the same every time for a seed,
// only on dry, fairly flat land. A chunk asks `writeChunk` for the places that reach into it. No new blocks.
import { B } from './blocks.js';

export const PLACE_KINDS = ['orb_stop', 'overmon_arena', 'overmon_lab'];
export const PLACE_NAMES = { orb_stop: 'Orb Stop', overmon_arena: 'Overmon Arena', overmon_lab: 'Overmon Lab' };
const AIR = 0, SEA = 20, TOP_LIMIT = 38;

// Tier colours: [ring block, spoke block, pillar cap].
export const TIER_BLOCKS = {
  1: [B.EMERALD_BLOCK, B.MOSSY_COBBLE, B.EMERALD_BLOCK],
  2: [B.GOLD_BLOCK, B.RED_BLOCK, B.GOLD_BLOCK],
  3: [B.OBSIDIAN, B.GLOWSTONE, B.GLOWSTONE],
};

const flatSite = (env, x, z, r, maxDiff) => {
  const c = env.col(x, z);
  if (c.biome === env.biome.OCEAN || c.h < SEA + 1 || c.h > TOP_LIMIT) return null;
  for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r]]) {
    const o = env.col(x + dx, z + dz);
    if (o.h < SEA + 1 || Math.abs(o.h - c.h) > maxDiff) return null;
  }
  return c.h;
};

function stopSite(env, x, z) {
  const h = flatSite(env, x, z, 3, 2);
  if (h === null) return null;
  return { x, z, y: h, loc: { x, y: h + 1, z }, core: { x, y: h + 3, z } };
}
function arenaSite(env, x, z, dir, tier) {
  const h = flatSite(env, x, z, 9, 3);
  if (h === null) return null;
  return { x, z, y: h, tier, loc: { x, y: h + 1, z } };
}

function labSite(env, x, z) {
  const h = flatSite(env, x, z, 4, 2);
  if (h === null) return null;
  return { x, z, y: h, loc: { x, y: h + 1, z }, keeper: { x, y: h + 1, z: z - 1 } };
}

// Level the ground in a disc of radius `r` to height `h` and clear what is above.
function level(env, s, r, put) {
  for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
    if (Math.hypot(dx, dz) > r + 0.3) continue;
    const x = s.x + dx, z = s.z + dz, g = env.col(x, z).h;
    const top = Math.min(46, Math.max(g, s.y) + 9);
    for (let y = s.y + 1; y <= top; y++) put(x, y, z, AIR);                    // cut a hill, clear trees and rock above the floor
    for (let y = g + 1; y < s.y; y++) put(x, y, z, B.DIRT);                     // fill a dip
    put(x, s.y, z, B.GRASS);
  }
}

function buildStop(s, put, env) {
  level(env, s, 3, put);
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) put(s.x + dx, s.y, s.z + dz, (Math.abs(dx) === 2 && Math.abs(dz) === 2) ? B.IRON_BLOCK : B.STONE_BRICKS);
  put(s.x, s.y + 1, s.z, B.QUARTZ_BLOCK); put(s.x, s.y + 2, s.z, B.QUARTZ_BLOCK); put(s.x, s.y + 3, s.z, B.SEA_LANTERN);
  for (const [dx, dz] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) put(s.x + dx, s.y + 1, s.z + dz, B.GLOWSTONE);
}

// The lab: a 7x7 quartz room with a red roof stripe, a door gap on the south side, a counter and a Sea Lantern. The Keeper stands inside.
function buildLab(s, put, env) {
  level(env, s, 5, put);
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    const x = s.x + dx, z = s.z + dz, edge = Math.abs(dx) === 3 || Math.abs(dz) === 3;
    put(x, s.y, z, B.STONE_BRICKS);
    if (edge) {
      const door = dz === 3 && Math.abs(dx) <= 0, win = !door && ((Math.abs(dx) === 3 && dz === 0) || (Math.abs(dz) === 3 && Math.abs(dx) === 2));
      for (let y = 1; y <= 3; y++) put(x, s.y + y, z, door && y <= 2 ? AIR : win && y === 2 ? B.GLASS : B.QUARTZ_BLOCK);
    }
    put(x, s.y + 4, z, (Math.abs(dx) <= 0 || Math.abs(dz) <= 0) ? B.RED_BLOCK : B.QUARTZ_BLOCK);
  }
  put(s.x, s.y + 3, s.z, B.SEA_LANTERN);
  for (let dx = -2; dx <= 2; dx++) put(s.x + dx, s.y + 1, s.z - 2, B.QUARTZ_BLOCK);                  // the counter along the back wall
  put(s.x, s.y + 1, s.z + 4, B.GLOWSTONE);                                                           // a lamp by the door
}

const ARENA_R = 9;
function buildArena(s, put, env) {
  const [ring, spoke, cap] = TIER_BLOCKS[s.tier] || TIER_BLOCKS[1];
  level(env, s, ARENA_R + 2, put);
  for (let dx = -ARENA_R; dx <= ARENA_R; dx++) for (let dz = -ARENA_R; dz <= ARENA_R; dz++) {
    const d = Math.hypot(dx, dz);
    if (d > ARENA_R + 0.3) continue;
    const x = s.x + dx, z = s.z + dz;
    let floor = ((dx + dz) & 1) ? B.STONE_BRICKS : B.MOSSY_COBBLE;
    if (d >= 4.2 && d <= 5.4) floor = ring;                                        // the coloured ring
    if (Math.abs(dx) <= 0 || Math.abs(dz) <= 0) if (d > 5.4 && d < 8) floor = spoke;   // four spokes
    if (d < 2.2) floor = B.QUARTZ_BLOCK;                                           // the middle plate
    put(x, s.y, z, floor);
    if (d > ARENA_R - 0.8) {                                                       // a low wall with four gaps
      const gap = (Math.abs(dx) <= 1 || Math.abs(dz) <= 1);
      if (!gap) { put(x, s.y + 1, z, B.STONE_BRICKS); put(x, s.y + 2, z, ((dx + dz) & 1) ? B.STONE_BRICKS : AIR); }
    }
  }
  put(s.x, s.y, s.z, B.SEA_LANTERN);
  for (const [dx, dz] of [[6, 6], [-6, 6], [6, -6], [-6, -6]]) {                    // four pillars with glowing caps
    for (let y = 1; y <= 4; y++) put(s.x + dx, s.y + y, s.z + dz, B.STONE_BRICKS);
    put(s.x + dx, s.y + 5, s.z + dz, cap);
  }
}

const DEFS = {
  orb_stop: { salt: 7301, region: 72, edge: 8, chance: 0.5, reach: 6, site: (env, x, z) => stopSite(env, x, z), build: buildStop },
  overmon_arena: { salt: 7411, region: 176, edge: 16, chance: 0.5, reach: 14,
    site: (env, x, z, dir, rx, rz) => arenaSite(env, x, z, dir, 1 + Math.floor(env.hash(rx, rz, env.seed() + 7499) * 3)), build: buildArena },
  overmon_lab: { salt: 7517, region: 96, edge: 10, chance: 0.4, reach: 9, site: (env, x, z) => labSite(env, x, z), build: buildLab },
};

export function createOvermonPlaces(env) {
  const cache = new Map();
  function siteIn(kind, rx, rz) {
    const def = DEFS[kind], seed = env.seed(), k = `${kind}:${seed}:${rx},${rz}`;
    if (cache.has(k)) return cache.get(k);
    let found = null;
    if (kind === 'overmon_lab' && env.spawn) found = spawnLab(def, rx, rz, seed);          // the region with spawn always has a lab near it
    if (!found && !(kind === 'overmon_lab' && spawnRegion(def, rx, rz)) && env.hash(rx, rz, seed + def.salt) < def.chance) {
      for (let t = 0; t < 8 && !found; t++) {
        const x = rx * def.region + def.edge + Math.floor(env.hash(rx, rz, seed + def.salt + 1 + t * 7) * (def.region - 2 * def.edge));
        const z = rz * def.region + def.edge + Math.floor(env.hash(rx, rz, seed + def.salt + 2 + t * 7) * (def.region - 2 * def.edge));
        const dir = Math.floor(env.hash(rx, rz, seed + def.salt + 3 + t * 7) * 4);
        const s = def.site(env, x, z, dir, rx, rz);
        if (s) found = { kind, ...s };
      }
    }
    cache.set(k, found);
    return found;
  }
  const spawnRegion = (def, rx, rz) => { if (!env.spawn) return false; const c = env.spawn(); return Math.floor(c.x / def.region) === rx && Math.floor(c.z / def.region) === rz; };
  // Near spawn: try spots in rings round it (kept inside this region so chunks find it), the first flat dry one wins.
  function spawnLab(def, rx, rz, seed) {
    if (!spawnRegion(def, rx, rz)) return null;
    const c = env.spawn(), lo = (v) => v * def.region + def.edge, hi = (v) => (v + 1) * def.region - def.edge;
    const a0 = env.hash(rx, rz, seed + def.salt + 5) * 6.28;
    for (let t = 0; t < 60; t++) {
      const a = a0 + t * 2.4, d = 12 + (t % 6) * 5 + Math.floor(t / 12) * 4;
      const x = Math.max(lo(rx), Math.min(hi(rx), Math.round(c.x + Math.cos(a) * d))), z = Math.max(lo(rz), Math.min(hi(rz), Math.round(c.z + Math.sin(a) * d)));
      const s = def.site(env, x, z);
      if (s) return { kind: 'overmon_lab', ...s };
    }
    return null;
  }
  function eachNear(kind, x0, z0, x1, z1, pad, fn) {
    const region = DEFS[kind].region;
    for (let rz = Math.floor((z0 - pad) / region); rz <= Math.floor((z1 + pad) / region); rz++) {
      for (let rx = Math.floor((x0 - pad) / region); rx <= Math.floor((x1 + pad) / region); rx++) {
        const s = siteIn(kind, rx, rz);
        if (s) fn(s);
      }
    }
  }
  return {
    clear: () => cache.clear(),
    siteIn,
    find(kind, x, z) {                                            // the nearest site of this kind, or null
      if (!env.enabled()) return null;
      const region = DEFS[kind].region, rx0 = Math.floor(x / region), rz0 = Math.floor(z / region);
      let best = null, bd = Infinity;
      for (let ring = 0; ring <= 6 && !best; ring++) {
        for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
          if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring) continue;
          const s = siteIn(kind, rx, rz), d = s ? Math.hypot(s.x - x, s.z - z) : Infinity;
          if (d < bd) { bd = d; best = s; }
        }
      }
      return best;
    },
    within(kind, x, z, r) {                                       // every site of this kind within r blocks
      const out = [];
      if (env.enabled()) eachNear(kind, x, z, x, z, r, s => { if (Math.hypot(s.x - x, s.z - z) <= r) out.push(s); });
      return out;
    },
    writeChunk(x0, z0, size, put) {                               // build the parts of every site that reach into this chunk
      if (!env.enabled()) return;
      for (const kind of PLACE_KINDS) eachNear(kind, x0, z0, x0 + size, z0 + size, DEFS[kind].reach, s => DEFS[kind].build(s, put, env));
    },
  };
}
