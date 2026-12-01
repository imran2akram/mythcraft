import { B } from './blocks.js';

// Legends: five rare Overworld structures (no Three.js here, so Node tests can use it).
//   ice_dragon    a frozen lair on an ice mound in the snow, with the Ice Dragon's chest
//   pirate_ship   a ship on the deep sea: cannons, a crew, a captain and treasure in the hold
//   goblin_shop   a stair down into a hill: a small cave shop with a goblin shopkeeper
//   haunted_house a dark house with a secret room behind a bookshelf
//   slime_arena   a mossy swamp crater where the Giant Slime lives
// Each kind has its own area size and chance (like the boss lairs): at most one site per area, found the same
// way every time for a seed, and only where the land suits it. A chunk asks `writeChunk` for the buildings that
// reach into it. The moon base is in moon.js.

export const LEGEND_IDS = ['ice_dragon', 'pirate_ship', 'goblin_shop', 'haunted_house', 'slime_arena'];
export const LEGEND_NAMES = {
  ice_dragon: "Ice Dragon's Lair", pirate_ship: 'Pirate Ship', goblin_shop: 'Goblin Gem Shop', haunted_house: 'Haunted House',
  slime_arena: 'Slime Arena', moon_base: 'Moon Base',
};

const AIR = 0;
const SEA = 20;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
// (a, b) in a structure's own frame -> the offset in the world, for dir 0 to 3.
export function rot(dir, a, b) {
  switch (dir & 3) {
    case 0: return [a, b];
    case 1: return [-b, a];
    case 2: return [-a, -b];
    default: return [b, -a];
  }
}

// ---------- the Ice Dragon's lair ----------
const ICE_R = 13, ICE_TOP = 6;
function iceSite(env, x, z) {
  const c = env.col(x, z);
  if (c.biome !== env.biome.SNOW && c.biome !== env.biome.ICE_SPIKES) return null;
  if (c.h < SEA + 2 || c.h > 28) return null;
  const ty = Math.min(c.h + ICE_TOP, 34);
  return { x, z, y: ty + 1, ty, h: c.h, loc: { x, y: ty + 1, z: z + 3 }, spawn: { x: x + 0.5, y: ty + 9, z: z + 0.5 }, chests: [[x, ty + 1, z]] };
}

function buildIce(s, put, env) {
  for (let dx = -ICE_R; dx <= ICE_R; dx++) for (let dz = -ICE_R; dz <= ICE_R; dz++) {
    const d = Math.hypot(dx, dz);
    if (d > ICE_R) continue;
    const x = s.x + dx, z = s.z + dz, g = env.col(x, z).h;
    const surf = s.ty - Math.max(0, Math.ceil((d - 6) * 0.9));
    if (surf > g) for (let y = g + 1; y < surf; y++) put(x, y, z, B.PACKED_ICE);
    if (surf >= g || d <= 7) {
      if (d <= 7) for (let y = surf + 1; y <= Math.max(g, s.ty) + 12; y++) put(x, y, z, AIR);   // clear trees and rock above the plateau
      put(x, surf, z, d <= 6 ? ((dx + dz) & 1 ? B.ICE : B.PACKED_ICE) : B.SNOW);
    }
  }
  // spikes round the rim, a back wall, and four pillars round the chest
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, x = s.x + Math.round(6 * Math.cos(a)), z = s.z + Math.round(6 * Math.sin(a));
    for (let y = 1; y <= 3 + (i % 3) * 2; y++) put(x, s.ty + y, z, y > 5 ? B.ICE : B.PACKED_ICE);
  }
  for (let i = -5; i <= 5; i++) for (let y = 1; y <= 4; y++) put(s.x + i, s.ty + y, s.z - 7, y === 2 && i % 3 === 0 ? B.ICE : B.PACKED_ICE);
  for (const [dx, dz] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) for (let y = 1; y <= 3; y++) put(s.x + dx, s.ty + y, s.z + dz, y === 3 ? B.ICE : B.PACKED_ICE);
  put(s.x, s.ty + 1, s.z, B.LAIR_CHEST);
}

// ---------- the pirate ship ----------
// u runs along the ship (the bow is +u), v across it. Deck at SEA + 2, hold below it.
const SHIP_LEN = 10;
const hullHalf = u => (u <= 5 ? 3 : u <= 7 ? 2 : u <= 9 ? 1 : 0);
function shipSite(env, x, z, dir) {
  const c = env.col(x, z);
  if (c.biome !== env.biome.OCEAN || c.h > SEA - 2) return null;
  for (let u = -SHIP_LEN; u <= SHIP_LEN; u += 5) for (const v of [-4, 0, 4]) {
    const [dx, dz] = rot(dir, u, v);
    if (env.col(x + dx, z + dz).h > SEA - 1) return null;
  }
  const at = (u, v, y) => { const [dx, dz] = rot(dir, u, v); return { x: x + dx, y, z: z + dz }; };
  const cannons = [];
  for (const u of [0, 4]) for (const v of [-3, 3]) cannons.push({ ...at(u, v, SEA + 3), out: rot(dir, 0, Math.sign(v)) });
  return {
    x, z, y: SEA, dir, loc: { x, y: SEA + 3, z },
    captain: at(-8, 0, SEA + 3), crew: [at(-3, -1, SEA + 3), at(4, 1, SEA + 3), at(7, 0, SEA + 3), at(-4, 1, SEA + 3)],
    cannons, chests: [[at(-6, 0, SEA - 1).x, SEA - 1, at(-6, 0, SEA - 1).z]],
  };
}

function buildShip(s, put) {
  const P = (u, v, y, id) => { const [dx, dz] = rot(s.dir, u, v); put(s.x + dx, y, s.z + dz, id); };
  for (let u = -SHIP_LEN; u <= SHIP_LEN; u++) {
    const hw = hullHalf(u);
    for (let v = -hw; v <= hw; v++) {
      const wall = Math.abs(v) === hw || u === -SHIP_LEN || u === SHIP_LEN;
      P(u, v, SEA - 2, B.DARK_PLANKS);                                         // keel
      for (let y = SEA - 1; y <= SEA + 1; y++) P(u, v, y, wall ? B.DARK_PLANKS : AIR);   // hull walls, an empty hold
      P(u, v, SEA + 2, B.DARK_PLANKS);                                         // deck
      for (let y = SEA + 3; y <= SEA + 5; y++) P(u, v, y, AIR);
      if (wall) P(u, v, SEA + 3, B.PLANKS);                                    // railing
    }
  }
  // hatch with a scaffolding ladder down to the hold
  for (let y = SEA - 1; y <= SEA + 2; y++) P(-2, 0, y, B.SCAFFOLDING);
  P(-2, 1, SEA + 2, AIR);
  // the cannons stand where the railing would be
  for (const c of s.cannons) put(c.x, c.y, c.z, B.SHIP_CANNON);
  // main mast and black sail, a flag on top
  for (let y = SEA + 3; y <= SEA + 12; y++) P(2, 0, y, B.WOOD);
  for (let v = -2; v <= 2; v++) for (let y = SEA + 5; y <= SEA + 10; y++) if (!(y > SEA + 8 && Math.abs(v) === 2)) P(2, v, y, B.BLACK_BLOCK);
  P(2, 0, SEA + 13, B.RED_BLOCK); P(2, 1, SEA + 13, B.RED_BLOCK);
  // captain's cabin at the stern
  for (let u = -SHIP_LEN; u <= -6; u++) for (let v = -3; v <= 3; v++) {
    const edge = Math.abs(v) === 3 || u === -SHIP_LEN || u === -6;
    for (let y = SEA + 3; y <= SEA + 5; y++) P(u, v, y, edge ? (y === SEA + 4 && (u + v) % 2 === 0 ? B.GLASS : B.DARK_PLANKS) : AIR);
    P(u, v, SEA + 6, B.DARK_PLANKS);
  }
  P(-6, 0, SEA + 3, AIR); P(-6, 0, SEA + 4, AIR);                              // the cabin door
  P(-9, 0, SEA + 3, B.CRAFTING); P(-9, 2, SEA + 3, B.BED);
  P(-7, 2, SEA + 3, B.SOUL_LANTERN); P(-7, -2, SEA + 3, B.SOUL_LANTERN);
  // treasure in the hold
  put(s.chests[0][0], SEA - 1, s.chests[0][2], B.LAIR_CHEST);
  P(-7, 0, SEA - 1, B.GOLD_BLOCK); P(-6, 1, SEA - 1, B.GOLD_BLOCK); P(-6, -1, SEA - 1, B.GOLD_BLOCK);
  P(-4, 2, SEA - 1, B.SOUL_LANTERN); P(-4, -2, SEA - 1, B.SOUL_LANTERN);
}

// ---------- the goblin gem shop ----------
// A stair of 8 steps goes down into a hill (a is the way in, b across), then a small brick room.
const GOB_STEPS = 8;
function goblinSite(env, x, z, dir) {
  const c = env.col(x, z);
  const ok = [env.biome.PLAINS, env.biome.FOREST, env.biome.MOUNTAINS, env.biome.SNOW, env.biome.JUNGLE];
  if (!ok.includes(c.biome) || c.h < SEA + 7 || c.h > 40) return null;
  const fy = c.h - GOB_STEPS + 1;                       // floor of the room (the stair ends at this height)
  const at = (a, b, y) => { const [dx, dz] = rot(dir, a, b); return { x: x + dx, y, z: z + dz }; };
  const e = at(-2, 0, c.h + 1);
  return { x, z, y: fy + 1, h: c.h, fy, dir, loc: { x: e.x, y: env.col(e.x, e.z).h + 1, z: e.z }, goblin: at(14, 0, fy + 1), chests: [] };
}

function buildGoblin(s, put) {
  const P = (a, b, y, id) => { const [dx, dz] = rot(s.dir, a, b); put(s.x + dx, y, s.z + dz, id); };
  for (let i = 0; i < GOB_STEPS; i++) {                 // the stair: step i is one lower than the one before
    for (let b = -1; b <= 1; b++) {
      P(i, b, s.h - i, B.STONE_BRICKS);
      for (let y = s.h - i + 1; y <= s.h - i + 3; y++) P(i, b, y, AIR);
    }
    for (const b of [-2, 2]) for (let y = s.h - i; y <= s.h - i + 3; y++) P(i, b, y, B.COBBLE);   // side walls
  }
  // the entrance arch above ground
  for (const b of [-2, 2]) { for (let y = 1; y <= 4; y++) P(0, b, s.h + y, B.STONE_BRICKS); P(0, b, s.h + 5, B.GLOWSTONE); }
  for (let b = -2; b <= 2; b++) P(0, b, s.h + 4, B.STONE_BRICKS);
  // the room: a 9 x 9 floor of brick, with walls and a ceiling
  for (let a = GOB_STEPS; a <= GOB_STEPS + 9; a++) for (let b = -5; b <= 5; b++) {
    const wall = Math.abs(b) === 5 || a === GOB_STEPS + 9;
    P(a, b, s.fy, B.STONE_BRICKS);
    for (let y = s.fy + 1; y <= s.fy + 4; y++) P(a, b, y, wall ? B.STONE_BRICKS : AIR);
    P(a, b, s.fy + 5, B.STONE_BRICKS);
  }
  for (const [a, b] of [[GOB_STEPS + 1, 4], [GOB_STEPS + 1, -4], [GOB_STEPS + 7, 4], [GOB_STEPS + 7, -4]]) P(a, b, s.fy + 4, B.GLOWSTONE);
  for (let b = -3; b <= 3; b++) P(GOB_STEPS + 4, b, s.fy + 1, B.PLANKS);       // the counter
  for (const b of [-3, 3]) P(GOB_STEPS + 8, b, s.fy + 1, B.CRYSTAL_BLUE);      // gems on show
  P(GOB_STEPS + 8, 0, s.fy + 1, B.AMETHYST_BLOCK); P(GOB_STEPS + 8, -1, s.fy + 1, B.CRYSTAL_PINK); P(GOB_STEPS + 8, 1, s.fy + 1, B.CRYSTAL_PINK);
  P(GOB_STEPS + 8, 4, s.fy + 1, B.GOLD_BLOCK); P(GOB_STEPS + 8, -4, s.fy + 1, B.GOLD_BLOCK);
}

// ---------- the haunted house ----------
// a across, b from the front door (b = -5) to the back wall (b = 5). y0 is the floor height.
function hauntedSite(env, x, z, dir) {
  const c = env.col(x, z);
  if ((c.biome !== env.biome.FOREST && c.biome !== env.biome.PLAINS) || c.h < SEA + 2 || c.h > 34) return null;
  for (let dx = -7; dx <= 7; dx += 3) for (let dz = -7; dz <= 7; dz += 3) {
    const g = env.col(x + dx, z + dz).h;
    if (Math.abs(g - c.h) > 2 || g < SEA + 1) return null;
  }
  const y0 = c.h;
  const at = (a, b, y) => { const [dx, dz] = rot(dir, a, b); return { x: x + dx + 0.5, y, z: z + dz + 0.5 }; };
  const chest = rot(dir, 0, 8);
  return {
    x, z, y: y0 + 1, y0, dir, loc: { ...at(0, -8, y0 + 1), x: Math.floor(at(0, -8, 0).x), z: Math.floor(at(0, -8, 0).z) },
    ghosts: [at(0, 0, y0 + 1), at(-3, 2, y0 + 1), at(2, -2, y0 + 5), at(0, -8, y0 + 1)],
    chests: [[x + chest[0], y0 + 1, z + chest[1]]],
  };
}

function buildHaunted(s, put, env) {
  const y0 = s.y0;
  const P = (a, b, y, id) => { const [dx, dz] = rot(s.dir, a, b); put(s.x + dx, y, s.z + dz, id); };
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) {            // level the ground and clear trees
    const [dx, dz] = rot(s.dir, a, b), g = env.col(s.x + dx, s.z + dz).h;
    for (let y = g + 1; y < y0; y++) put(s.x + dx, y, s.z + dz, B.DIRT);
    for (let y = y0 + 1; y <= y0 + 14; y++) put(s.x + dx, y, s.z + dz, AIR);
    put(s.x + dx, y0, s.z + dz, Math.max(Math.abs(a), Math.abs(b)) <= 5 ? B.DARK_PLANKS : B.DIRT);
  }
  // two storeys: cobble at the foot, dark planks above, glass windows
  for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) {
    const wall = Math.max(Math.abs(a), Math.abs(b)) === 5, corner = Math.abs(a) === 5 && Math.abs(b) === 5;
    for (const y of [1, 2, 3, 5, 6]) {
      let id = AIR;
      if (wall) id = (y === 2 || y === 5) && !corner && (a % 3 === 0 || b % 3 === 0) ? B.GLASS : y === 1 ? B.COBBLE : B.DARK_PLANKS;
      P(a, b, y0 + y, id);
    }
    const hole = a === 4 && b >= -4 && b <= -2;                            // the stairwell
    P(a, b, y0 + 4, hole ? AIR : B.DARK_PLANKS);
  }
  // a pitched roof, ridge along a, and a chimney
  for (let k = 0; k <= 5; k++) for (let a = -6; a <= 6; a++) for (let b = -(5 - k); b <= 5 - k; b++) P(a, b, y0 + 7 + k, B.DARK_PLANKS);
  for (let y = y0 + 7; y <= y0 + 14; y++) P(4, 4, y, B.COBBLE);
  P(0, -5, y0 + 1, AIR); P(0, -5, y0 + 2, AIR);                              // the front door
  for (let i = 0; i < 3; i++) P(4, -4 + i, y0 + 1 + i, B.DARK_PLANKS);       // stair up (jump from step to step)
  // furniture and lamps
  P(-3, -1, y0 + 1, B.CRAFTING); P(-4, 1, y0 + 1, B.BARREL); P(3, -3, y0 + 1, B.SOUL_LANTERN); P(-4, -4, y0 + 1, B.SOUL_LANTERN);
  P(-4, 4, y0 + 5, B.BED); P(3, 3, y0 + 5, B.CHEST); P(0, 0, y0 + 5, B.SOUL_LANTERN);
  for (const a of [-4, 4]) P(a, 4, y0 + 1, B.BOOKSHELF);
  // the secret room behind the bookshelf wall: mine one of the three middle bookshelves to get in
  for (let a = -1; a <= 1; a++) for (let y = 1; y <= 3; y++) P(a, 5, y0 + y, B.BOOKSHELF);
  for (let a = -2; a <= 2; a++) for (let b = 6; b <= 9; b++) {
    const wall = Math.abs(a) === 2 || b === 9;
    P(a, b, y0, B.DARK_PLANKS);
    for (let y = 1; y <= 3; y++) P(a, b, y0 + y, wall ? B.COBBLE : AIR);
    P(a, b, y0 + 4, B.COBBLE);
  }
  for (const a of [-1, 1]) P(a, 8, y0 + 3, B.GLOWSTONE);
  put(s.chests[0][0], s.chests[0][1], s.chests[0][2], B.MYTHIC_CHEST);
  // two bare trees out front
  for (const [a, b] of [[-8, -7], [8, -8]]) {
    const [dx, dz] = rot(s.dir, a, b), g = env.col(s.x + dx, s.z + dz).h;
    for (let y = 1; y <= 5; y++) put(s.x + dx, g + y, s.z + dz, B.WOOD);
    put(s.x + dx + 1, g + 4, s.z + dz, B.WOOD); put(s.x + dx - 1, g + 5, s.z + dz, B.WOOD);
  }
}

// ---------- the slime arena ----------
const SLIME_R = 13, SLIME_DEPTH = 6;
function slimeSite(env, x, z) {
  const c = env.col(x, z);
  const bad = [env.biome.OCEAN, env.biome.DESERT, env.biome.SNOW, env.biome.ICE_SPIKES, env.biome.MUSHROOM, env.biome.VOLCANO];
  if (bad.includes(c.biome) || c.h < SEA + 3 || c.h > 32) return null;
  const fy = c.h - SLIME_DEPTH, rimY = env.col(x + 11, z).h;
  const cy = c.h - Math.round(SLIME_DEPTH * (1 - (11 / SLIME_R) ** 2));       // the floor at the chest
  return { x, z, y: fy + 1, h: c.h, fy, loc: { x: x + 12, y: rimY + 2, z }, boss: { x: x + 0.5, y: fy + 1, z: z + 0.5 }, chests: [[x + 11, cy + 1, z]] };
}
const slimeFloor = (s, d) => s.h - Math.round(SLIME_DEPTH * (1 - (d / SLIME_R) ** 2));

function buildSlime(s, put, env, hash) {
  for (let dx = -SLIME_R - 1; dx <= SLIME_R + 1; dx++) for (let dz = -SLIME_R - 1; dz <= SLIME_R + 1; dz++) {
    const d = Math.hypot(dx, dz);
    if (d > SLIME_R + 1) continue;
    const x = s.x + dx, z = s.z + dz, g = env.col(x, z).h;
    if (d > SLIME_R) { if (g >= s.h - 2) put(x, g, z, B.MOSS); continue; }          // a mossy rim
    const fy = slimeFloor(s, d);
    for (let y = g + 1; y < fy; y++) put(x, y, z, B.DIRT);
    for (let y = fy + 1; y <= Math.max(g, s.h) + 12; y++) put(x, y, z, AIR);
    const r = hash(x, z, 4711);
    const pool = d > 6 && d < 10 && r < 0.2;
    put(x, fy - 1, z, B.DIRT);
    put(x, fy, z, pool ? B.WATER : r > 0.93 ? B.SLIME_BLOCK : B.MOSS);
  }
  // dripstone pillars with glowing berries on top
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.4, x = s.x + Math.round(10 * Math.cos(a)), z = s.z + Math.round(10 * Math.sin(a));
    const fy = slimeFloor(s, 10);
    for (let y = 1; y <= 4 + (i % 3); y++) put(x, fy + y, z, B.DRIPSTONE);
    put(x, fy + 5 + (i % 3), z, B.GLOW_BERRIES);
  }
  put(s.chests[0][0], s.chests[0][1], s.chests[0][2], B.LAIR_CHEST);
}

// ---------- where they go ----------
const DEFS = {
  ice_dragon:    { region: 256, chance: 0.55, edge: 24, salt: 901, reach: ICE_R + 1, site: (e, x, z) => iceSite(e, x, z), build: buildIce },
  pirate_ship:   { region: 160, chance: 0.8, edge: 24, salt: 911, reach: SHIP_LEN + 4, site: (e, x, z, d) => shipSite(e, x, z, d), build: buildShip },
  goblin_shop:   { region: 128, chance: 0.55, edge: 20, salt: 921, reach: GOB_STEPS + 14, site: (e, x, z, d) => goblinSite(e, x, z, d), build: buildGoblin },
  haunted_house: { region: 192, chance: 0.5, edge: 24, salt: 931, reach: 12, site: (e, x, z, d) => hauntedSite(e, x, z, d), build: buildHaunted },
  slime_arena:   { region: 192, chance: 0.5, edge: 24, salt: 941, reach: SLIME_R + 3, site: (e, x, z) => slimeSite(e, x, z), build: buildSlime },
};
export const legendReach = kind => DEFS[kind].reach;

// env: { seed: () => number, col: (x, z) => {h, biome}, enabled: () => bool, hash: (x, z, salt) => 0..1, biome: {SNOW...} }
export function createLegends(env) {
  const cache = new Map();
  function siteIn(kind, rx, rz) {
    const def = DEFS[kind], seed = env.seed(), k = `${kind}:${seed}:${rx},${rz}`;
    if (cache.has(k)) return cache.get(k);
    let found = null;
    if (env.hash(rx, rz, seed + def.salt) < def.chance) {
      for (let t = 0; t < 10 && !found; t++) {
        const x = rx * def.region + def.edge + Math.floor(env.hash(rx, rz, seed + def.salt + 1 + t * 7) * (def.region - 2 * def.edge));
        const z = rz * def.region + def.edge + Math.floor(env.hash(rx, rz, seed + def.salt + 2 + t * 7) * (def.region - 2 * def.edge));
        const dir = Math.floor(env.hash(rx, rz, seed + def.salt + 3 + t * 7) * 4);
        const s = def.site(env, x, z, dir);
        if (s) found = { kind, ...s };
      }
    }
    cache.set(k, found);
    return found;
  }
  // Call fn for every site of one kind within `pad` blocks of the box x0..x1, z0..z1.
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
    // The nearest site of this kind (searching a few areas out), or null.
    find(kind, x, z) {
      if (!env.enabled()) return null;
      const region = DEFS[kind].region, rx0 = Math.floor(x / region), rz0 = Math.floor(z / region);
      let best = null, bd = Infinity;
      for (let ring = 0; ring <= 8 && !best; ring++) {
        for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
          if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring) continue;
          const s = siteIn(kind, rx, rz), d = s ? Math.hypot(s.x - x, s.z - z) : Infinity;
          if (d < bd) { bd = d; best = s; }
        }
      }
      return best;
    },
    // Every site of one kind within r blocks of x, z.
    within(kind, x, z, r) {
      const out = [];
      if (env.enabled()) eachNear(kind, x, z, x, z, r, s => { if (Math.hypot(s.x - x, s.z - z) <= r) out.push(s); });
      return out;
    },
    // Which kind of legend chest is at x, y, z? { kind, site } or null.
    chestAt(x, y, z) {
      if (!env.enabled()) return null;
      for (const kind of LEGEND_IDS) {
        let hit = null;
        eachNear(kind, x, z, x, z, DEFS[kind].reach, s => { if (s.chests.some(c => c[0] === x && c[1] === y && c[2] === z)) hit = s; });
        if (hit) return { kind, site: hit };
      }
      return null;
    },
    // Build the parts of every site that reach into the chunk at x0, z0.
    writeChunk(x0, z0, size, put) {
      if (!env.enabled()) return;
      for (const kind of LEGEND_IDS) {
        eachNear(kind, x0, z0, x0 + size, z0 + size, DEFS[kind].reach, s => DEFS[kind].build(s, put, env, env.hash));
      }
    },
  };
}
