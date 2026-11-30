import * as THREE from 'three';
import { BLOCKS, B, isSolidId, tileUV, UNBREAKABLE } from './blocks.js';

// The world is endless: it is stored in 16 x 16 columns of blocks called chunks, made the first time
// something looks at them and dropped again when the player is far away. Blocks the player changed are
// kept in `edits`, so a dropped chunk comes back exactly as it was left.
export const H = 48, SEA = 20, CHUNK = 16;
// The spot new worlds are centred on (the old 96 x 96 world's middle), so old seeds spawn in the same place.
export const W = 96, D = 96;

export const BIOME = { PLAINS: 0, FOREST: 1, DESERT: 2, SNOW: 3, JUNGLE: 4, MOUNTAINS: 5, OCEAN: 6 };
export const BIOME_NAMES = ['Plains', 'Forest', 'Desert', 'Snowy Tundra', 'Jungle', 'Mountains', 'Ocean'];
const GRASS_TINT = [0x8ac55a, 0x6aaa45, 0xc2b060, 0x9fc47a, 0x3fbf3a, 0x8aa070, 0x8ac55a];
const LEAF_TINT = [0x6fb04a, 0x3f8f2f, 0x6fb04a, 0x2e5e4a, 0x2fb02f, 0x5f8f4a, 0x6fb04a];

let SEED = 1, TYPE = 'default', STRUCTURES = true;
const chunks = new Map();         // "cx,cz" -> { cx, cz, data, biome, dirty, built, solid, water }
const edits = new Map();          // "cx,cz" -> Map("x,y,z" -> block id): every block changed after the world was made
const ckey = (cx, cz) => `${cx},${cz}`;
const lidx = (lx, y, lz) => lx + lz * CHUNK + y * CHUNK * CHUNK;
const chunkOf = v => Math.floor(v / CHUNK);

// Only height is limited; sideways the world goes on for ever.
export const inBounds = (x, y, z) => y >= 0 && y < H;

function chunkAt(x, z) {
  const cx = chunkOf(x), cz = chunkOf(z);
  return chunks.get(ckey(cx, cz)) || genChunk(cx, cz);
}

export function getBlock(x, y, z) {
  if (y < 0 || y >= H) return 0;
  const c = chunkAt(x, z);
  return c.data[lidx(x - c.cx * CHUNK, y, z - c.cz * CHUNK)];
}
export const isSolid = (x, y, z) => isSolidId(getBlock(x, y, z));

function markDirty(cx, cz) {
  const c = chunks.get(ckey(cx, cz));
  if (c) c.dirty = true;
}

// Change a block. It is remembered, so it survives the chunk being dropped and the world being saved.
export function setBlock(x, y, z, id) {
  if (y < 0 || y >= H) return;
  const c = chunkAt(x, z);
  const lx = x - c.cx * CHUNK, lz = z - c.cz * CHUNK;
  c.data[lidx(lx, y, lz)] = id;
  const k = ckey(c.cx, c.cz);
  if (!edits.has(k)) edits.set(k, new Map());
  edits.get(k).set(`${x},${y},${z}`, id);
  c.dirty = true;
  if (lx === 0) markDirty(c.cx - 1, c.cz);
  if (lx === CHUNK - 1) markDirty(c.cx + 1, c.cz);
  if (lz === 0) markDirty(c.cx, c.cz - 1);
  if (lz === CHUNK - 1) markDirty(c.cx, c.cz + 1);
}

// Positions of every block with one of these ids in the chunks that are loaded. Used for redstone.
export function findBlocks(ids) {
  const out = [];
  for (const c of chunks.values()) {
    const d = c.data;
    for (let i = 0; i < d.length; i++) {
      if (d[i] && ids.includes(d[i])) {
        const lx = i % CHUNK, lz = Math.floor(i / CHUNK) % CHUNK, y = Math.floor(i / (CHUNK * CHUNK));
        out.push([c.cx * CHUNK + lx, y, c.cz * CHUNK + lz]);
      }
    }
  }
  return out;
}

export function biomeAt(x, z) {
  const c = chunkAt(x, z);
  return c.biome[(x - c.cx * CHUNK) + (z - c.cz * CHUNK) * CHUNK];
}

// ---------- noise ----------
function hash2(x, z, s) {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function hash3(x, y, z, s) { return hash2(x + Math.imul(y, 7919), z, s); }
function noise2(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi, s), b = hash2(xi + 1, zi, s), c = hash2(xi, zi + 1, s), d = hash2(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function noise3(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const lerp = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz, s);
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u), x10 = lerp(c(0, 1, 0), c(1, 1, 0), u);
  const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u), x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
  return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
}

// ---------- generation ----------
// `put(x, y, z, id, onlyIntoAir)` writes into the chunk being made and ignores anything outside it.
function placeTree(x, y, z, kind, put) {
  const r = hash2(x, z, SEED);
  const setAir = (px, py, pz, id) => put(px, py, pz, id, true);
  if (kind === 'cactus') {
    const h = 2 + Math.floor(r * 3);
    for (let i = 1; i <= h; i++) setAir(x, y + i, z, B.CACTUS);
    return;
  }
  if (kind === 'pine') {
    const th = 6 + Math.floor(r * 2);
    for (let i = 1; i <= th; i++) setAir(x, y + i, z, B.WOOD);
    const top = y + th;
    for (let dy = -4; dy <= 1; dy++) {
      const rad = dy >= -1 ? 1 : dy >= -2 ? 2 : 3;
      for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
        if (Math.abs(dx) + Math.abs(dz) <= rad + 0.5) setAir(x + dx, top + dy, z + dz, B.LEAVES);
      }
    }
    return;
  }
  const jungle = kind === 'jungle';
  const th = jungle ? 8 + Math.floor(r * 3) : 4 + Math.floor(r * 2);
  for (let i = 1; i <= th; i++) setAir(x, y + i, z, B.WOOD);
  const rad = jungle ? 3 : 2;
  const cy = y + th;
  for (let dy = -2; dy <= 1; dy++) for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
    if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy) * 0.5 <= rad + 0.5) setAir(x + dx, cy + dy, z + dz, B.LEAVES);
  }
}

// Height, biome and surface blocks of one column. Works anywhere, so neighbouring chunks always agree.
function columnInfo(x, z) {
  if (TYPE === 'flat') return { h: 3, biome: BIOME.PLAINS, top: B.GRASS, sub: B.DIRT };
  const seed = SEED;
  const biomeScale = TYPE === 'large' ? 170 : 70;
  const n1 = noise2(x / 50, z / 50, seed), n2 = noise2(x / 14, z / 14, seed + 1);
  const n3 = noise2(x / 45, z / 45, seed + 2);
  const t = noise2(x / biomeScale, z / biomeScale, seed + 3), m = noise2(x / biomeScale, z / biomeScale, seed + 4);
  let h = TYPE === 'amplified'
    ? 8 + Math.floor(n1 * 20 + n2 * 9) + Math.floor(Math.max(0, n3 - 0.35) * 2 * 32)
    : 15 + Math.floor(n1 * 12 + n2 * 4) + Math.floor(Math.max(0, n3 - 0.5) * 2 * 20);
  h = Math.max(4, Math.min(H - 8, h));
  let biome;
  if (h < SEA - 1) biome = BIOME.OCEAN;
  else if (h >= 34) biome = BIOME.MOUNTAINS;
  else if (t > 0.62 && m < 0.42) biome = BIOME.DESERT;
  else if (t < 0.32) biome = BIOME.SNOW;
  else if (t > 0.6 && m > 0.62) biome = BIOME.JUNGLE;
  else if (m > 0.6) biome = BIOME.FOREST;
  else biome = BIOME.PLAINS;
  let top = B.GRASS, sub = B.DIRT;
  if (biome === BIOME.OCEAN || h <= SEA + 1 || biome === BIOME.DESERT) { top = B.SAND; sub = B.SAND; }
  else if (biome === BIOME.SNOW) top = B.SNOW;
  else if (biome === BIOME.MOUNTAINS) { top = h >= 40 ? B.SNOW : B.STONE; sub = B.STONE; }
  return { h, biome, top, sub };
}

// What grows on a column, if anything: 'oak', 'jungle', 'pine', 'cactus' or null.
function plantAt(x, z, info) {
  if (TYPE === 'flat') return null;
  const r = hash2(x, z, 555);
  if (info.biome === BIOME.DESERT && info.top === B.SAND && r < 0.012) return 'cactus';
  if (info.top === B.GRASS && info.biome === BIOME.FOREST && r < 0.05) return 'oak';
  if (info.top === B.GRASS && info.biome === BIOME.PLAINS && r < 0.004) return 'oak';
  if (info.top === B.GRASS && info.biome === BIOME.JUNGLE && r < 0.05) return 'jungle';
  if (info.top === B.SNOW && info.biome === BIOME.SNOW && r < 0.025) return 'pine';
  return null;
}

// Bedrock: all of y=0, and a random part of y=1 and y=2.
function isBedrock(x, y, z) {
  if (y === 0) return true;
  return y <= 2 && hash3(x, y, z, SEED + 30) < (y === 1 ? 0.66 : 0.33);
}
// Deepslate: all stone below y=5, thinning out up to about y=10.
function isDeep(x, y, z) {
  return y < 5 || (y < 11 && hash3(x, y, z, SEED + 31) < (11 - y) / 6);
}

// Trial chambers: at most one in each 64 x 64 area, only on flat ground (so they are never pits).
const REGION = 64;
function trialChamberIn(rx, rz) {
  if (hash2(rx, rz, SEED + 20) > 0.7) return null;
  const x = rx * REGION + 8 + Math.floor(hash2(rx, rz, SEED + 21) * (REGION - 16));
  const z = rz * REGION + 8 + Math.floor(hash2(rx, rz, SEED + 22) * (REGION - 16));
  const h = columnInfo(x, z).h;
  const minH = TYPE === 'flat' ? 0 : SEA + 2;
  if (h < minH || h > H - 6) return null;
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    if (Math.abs(columnInfo(x + dx, z + dz).h - h) > 1) return null;
  }
  return { x, z, h };
}

// ---------- ancient cities ----------
// At most one in each 128 x 128 area, only in some areas. A 25 x 25 hall carved at y=3..14 under land,
// with a walk-in stair shaft to the surface on one side, so you can always walk in and out.
const CITY_REGION = 128, CITY_R = 12, CITY_SHAFT = 16;
const cityCache = new Map();
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];       // which way the shaft can go from the hall
// The 8 cells around the middle of the shaft, in walking order, as [sideways, along the shaft direction].
const SHAFT_RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

// The shaft is 3 x 3 with a pillar in the middle and steps spiralling round it. It needs flat ground on top.
function shaftSpot(x, z, side) {
  const sx = x + side[0] * CITY_SHAFT, sz = z + side[1] * CITY_SHAFT;
  const h = columnInfo(sx, sz).h;
  if (h < SEA + 2) return null;
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    if (Math.abs(columnInfo(sx + dx, sz + dz).h - h) > 1) return null;
  }
  return { sx, sz, h, side };
}

function ancientCityIn(rx, rz) {
  const k = ckey(rx, rz);
  if (cityCache.has(k)) return cityCache.get(k);
  let city = null;
  if (TYPE !== 'flat' && hash2(rx, rz, SEED + 40) < 0.6) {
    const x = rx * CITY_REGION + 24 + Math.floor(hash2(rx, rz, SEED + 41) * (CITY_REGION - 48));
    const z = rz * CITY_REGION + 24 + Math.floor(hash2(rx, rz, SEED + 42) * (CITY_REGION - 48));
    let onLand = true;                                  // not under the sea, and with rock above the roof
    for (const [dx, dz] of [[0, 0], [-12, -12], [12, -12], [-12, 12], [12, 12], [0, -12], [0, 12], [-12, 0], [12, 0]]) {
      if (columnInfo(x + dx, z + dz).h < SEA + 2) onLand = false;
    }
    const start = Math.floor(hash2(rx, rz, SEED + 43) * 4);
    for (let i = 0; onLand && i < 4 && !city; i++) {
      const shaft = shaftSpot(x, z, SIDES[(start + i) % 4]);
      if (shaft) city = { x, z, shaft };
    }
  }
  cityCache.set(k, city);
  return city;
}

// Every ancient city whose area could reach x, z (within `pad` blocks).
function citiesNear(x, z, pad) {
  const out = [];
  if (!STRUCTURES) return out;
  const r = CITY_R + CITY_SHAFT + pad;
  for (let rz = Math.floor((z - r) / CITY_REGION); rz <= Math.floor((z + r) / CITY_REGION); rz++) {
    for (let rx = Math.floor((x - r) / CITY_REGION); rx <= Math.floor((x + r) / CITY_REGION); rx++) {
      const c = ancientCityIn(rx, rz);
      if (c) out.push(c);
    }
  }
  return out;
}

// The nearest ancient city to x, z, looking a few regions out. null if there is none.
export function findAncientCity(x, z) {
  let best = null, bd = Infinity;
  for (let ring = 0; ring <= 6 && !best; ring++) {
    const rx0 = Math.floor(x / CITY_REGION), rz0 = Math.floor(z / CITY_REGION);
    for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
      if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring || !STRUCTURES) continue;
      const c = ancientCityIn(rx, rz);
      const d = c ? Math.hypot(c.x - x, c.z - z) : Infinity;
      if (d < bd) { bd = d; best = c; }
    }
  }
  return best && { x: best.x, y: 4, z: best.z };
}

// The city (or null) whose hall middle is within `r` blocks of x, z.
export function ancientCityWithin(x, z, r) {
  for (const c of citiesNear(x, z, r)) if (Math.hypot(c.x - x, c.z - z) <= r) return { x: c.x, y: 4, z: c.z };
  return null;
}

// Chest spots in the hall (sideways, forward from the middle). 2 to 4 of them are used.
const CITY_CHESTS = [[6, 6], [-6, 6], [-6, -6], [6, -6]];
const PILLARS = [[8, 8], [-8, 8], [8, -8], [-8, -8], [8, 0], [-8, 0], [0, 8], [0, -8]];
const has = (list, a, b) => list.some(p => p[0] === a && p[1] === b);

// What block (or -1 for "leave it") the hall puts at offset dx, dz from its middle and height y.
function hallBlock(city, dx, y, dz, x, z) {
  const edge = Math.max(Math.abs(dx), Math.abs(dz));
  if (y < 3 || y > 14) return -1;
  if (edge === CITY_R || y === 14) return (x + z + y) % 2 ? B.DEEPSLATE_BRICKS : B.DEEPSLATE_TILES;
  if (y === 3) {                                          // floor: tiles and bricks, with sculk patches
    if (noise2(x / 3, z / 3, SEED + 44) > 0.66) return hash2(x, z, SEED + 45) < 0.1 ? B.SCULK_SENSOR : B.SCULK;
    return (x + z) % 2 ? B.DEEPSLATE_TILES : B.DEEPSLATE_BRICKS;
  }
  if (has(PILLARS, dx, dz)) return B.DEEPSLATE_BRICKS;
  if (y === 6 && PILLARS.some(p => Math.abs(p[0] - dx) + Math.abs(p[1] - dz) === 1)) return B.SOUL_LANTERN;
  if (y === 4 && (Math.abs(dx) === 10 && Math.abs(dz) === 10)) return B.SOUL_LANTERN;
  // the portal: a 5 wide, 6 high frame of reinforced deepslate
  if (dz === 0 && Math.abs(dx) <= 2 && y >= 4 && y <= 9) {
    return Math.abs(dx) === 2 || y === 4 || y === 9 ? B.REINFORCED_DEEPSLATE : B.AIR;
  }
  if (y === 4 && has(CITY_CHESTS.slice(0, 2 + Math.floor(hash2(city.x, city.z, SEED + 46) * 3)), dx, dz)) return B.ANCIENT_CHEST;
  return B.AIR;
}

// The tunnel and spiral stair on one side. u runs away from the hall, v sideways.
function shaftBlock(city, dx, y, dz, x, z) {
  const s = city.shaft, side = s.side;
  const u = dx * side[0] + dz * side[1], v = dx * side[1] + dz * side[0];
  if (u > CITY_R && u < CITY_SHAFT - 1 && Math.abs(v) <= 1 && y >= 3 && y <= 8) {   // tunnel, 4 high
    return y === 3 ? B.DEEPSLATE_BRICKS : B.AIR;
  }
  if (u === CITY_R && Math.abs(v) <= 1 && y >= 4 && y <= 7) return B.AIR;           // door in the wall
  const ru = u - CITY_SHAFT;
  if (Math.abs(ru) > 1 || Math.abs(v) > 1 || y < 3) return -1;
  if (y > s.h + 8) return -1;
  if (ru === 0 && v === 0) return y <= s.h ? B.DEEPSLATE_BRICKS : B.AIR;             // pillar in the middle
  const k = SHAFT_RING.findIndex(p => p[0] === v && p[1] === ru);
  const step = y - 3;                                                              // step n is at y = 3 + n
  return step <= s.h - 3 && step % 8 === k ? B.DEEPSLATE_BRICKS : B.AIR;
}

// Carve the part of every nearby ancient city that lies in this chunk.
function placeCities(x0, z0, put) {
  for (const city of citiesNear(x0 + CHUNK / 2, z0 + CHUNK / 2, CHUNK)) {
    for (let z = Math.max(z0, city.z - CITY_SHAFT - 2); z < Math.min(z0 + CHUNK, city.z + CITY_SHAFT + 3); z++) {
      for (let x = Math.max(x0, city.x - CITY_SHAFT - 2); x < Math.min(x0 + CHUNK, city.x + CITY_SHAFT + 3); x++) {
        const dx = x - city.x, dz = z - city.z;
        const inHall = Math.abs(dx) <= CITY_R && Math.abs(dz) <= CITY_R;
        for (let y = 3; y <= H - 1; y++) {
          const id = inHall ? hallBlock(city, dx, y, dz, x, z) : -1;
          const sid = shaftBlock(city, dx, y, dz, x, z);
          // the door and tunnel belong to the shaft; the hall wall otherwise wins
          const pick = sid !== -1 && !(inHall && sid !== B.AIR) ? sid : id;
          if (pick !== -1) put(x, y, z, pick);
        }
      }
    }
  }
}

function genChunk(cx, cz) {
  const c = { cx, cz, data: new Uint8Array(CHUNK * CHUNK * H), biome: new Uint8Array(CHUNK * CHUNK),
              dirty: true, built: false, solid: null, water: null };
  chunks.set(ckey(cx, cz), c);
  const x0 = cx * CHUNK, z0 = cz * CHUNK, seed = SEED;
  const put = (x, y, z, id, onlyIntoAir) => {
    const lx = x - x0, lz = z - z0;
    if (lx < 0 || lz < 0 || lx >= CHUNK || lz >= CHUNK || y < 0 || y >= H) return;
    const i = lidx(lx, y, lz);
    if (onlyIntoAir && c.data[i] !== 0) return;
    c.data[i] = id;
  };

  // ground, ores, caves and water
  for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const x = x0 + lx, z = z0 + lz;
    const info = columnInfo(x, z);
    c.biome[lx + lz * CHUNK] = info.biome;
    if (TYPE === 'flat') {
      put(x, 0, z, B.BEDROCK); put(x, 1, z, B.DIRT); put(x, 2, z, B.DIRT); put(x, 3, z, B.GRASS);
      continue;
    }
    const h = info.h;
    for (let y = 0; y <= h; y++) {
      let id = B.STONE;
      if (y === h) id = info.top;
      else if (y >= h - 3) id = info.sub;
      if (y > 0 && y < h - 3) {
        const r = hash3(x, y, z, seed + 9);
        if (r < 0.02 && y < 14 && hash3(x, y, z, 77) < 0.2) id = B.DIAMOND;
        else if (r < 0.03 && y < 40) id = B.IRON;
        else if (r < 0.07) id = B.COAL;
      }
      if (id === B.STONE && isDeep(x, y, z)) id = B.DEEPSLATE;
      if (y > 2 && y < h - 3 && noise3(x / 8, y / 6, z / 8, seed + 7) > 0.66) id = B.AIR;
      if (isBedrock(x, y, z)) id = B.BEDROCK;
      put(x, y, z, id);
    }
    for (let y = h + 1; y <= SEA && h < SEA; y++) put(x, y, z, B.WATER);
  }

  // trees and cacti, including ones that grow in from the next chunk over
  for (let z = z0 - 3; z < z0 + CHUNK + 3; z++) for (let x = x0 - 3; x < x0 + CHUNK + 3; x++) {
    const info = columnInfo(x, z);
    const kind = plantAt(x, z, info);
    if (kind) placeTree(x, info.h, z, kind, put);
  }

  // trial chambers whose floor reaches into this chunk
  if (STRUCTURES) {
    for (let rz = Math.floor((z0 - 3) / REGION); rz <= Math.floor((z0 + CHUNK + 3) / REGION); rz++) {
      for (let rx = Math.floor((x0 - 3) / REGION); rx <= Math.floor((x0 + CHUNK + 3) / REGION); rx++) {
        const t = trialChamberIn(rx, rz);
        if (!t) continue;
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
          put(t.x + dx, t.h, t.z + dz, B.COBBLE);
          for (let dy = 1; dy <= 4; dy++) put(t.x + dx, t.h + dy, t.z + dz, 0);
        }
        put(t.x, t.h + 1, t.z, B.TRIAL_SPAWNER);
      }
    }
  }

  if (STRUCTURES) placeCities(x0, z0, put);

  // the player's own changes
  const mine = edits.get(ckey(cx, cz));
  if (mine) for (const [k, id] of mine) { const [x, y, z] = k.split(',').map(Number); put(x, y, z, id); }
  return c;
}

// opts.type: 'default', 'flat' (Superflat), 'amplified' (huge mountains) or 'large' (Large Biomes).
// opts.structures: place Trial Chambers (default true).
export function generateWorld(seed = 1, opts = {}) {
  for (const c of chunks.values()) disposeChunk(c);
  chunks.clear();
  edits.clear();
  cityCache.clear();
  SEED = seed;
  TYPE = opts.type || 'default';
  STRUCTURES = opts.structures !== false;
}

export function surfaceY(x, z) {
  for (let y = H - 1; y >= 0; y--) {
    const id = getBlock(x, y, z);
    if (isSolidId(id)) return y;
  }
  return 0;
}

// ---------- editing ----------
export function explode(cx, cy, cz, R) {
  let changed = false;
  for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
    if (dx * dx + dy * dy + dz * dz > R * R) continue;
    const x = Math.round(cx + dx), y = Math.round(cy + dy), z = Math.round(cz + dz);
    if (y > 0 && y < H && getBlock(x, y, z) !== 0 && !UNBREAKABLE.has(getBlock(x, y, z))) { setBlock(x, y, z, 0); changed = true; }
  }
  return changed;
}

// ---------- raycast (solid blocks only) ----------
export function raycast(o, d, maxD) {
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const sx = d.x > 0 ? 1 : -1, sy = d.y > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
  const dx = Math.abs(1 / (d.x || 1e-9)), dy = Math.abs(1 / (d.y || 1e-9)), dz = Math.abs(1 / (d.z || 1e-9));
  let tx = (d.x > 0 ? x + 1 - o.x : o.x - x) * dx;
  let ty = (d.y > 0 ? y + 1 - o.y : o.y - y) * dy;
  let tz = (d.z > 0 ? z + 1 - o.z : o.z - z) * dz;
  let nx = 0, ny = 0, nz = 0, t = 0;
  while (t <= maxD) {
    if (isSolid(x, y, z)) return { x, y, z, nx, ny, nz, t };
    if (tx < ty && tx < tz) { t = tx; tx += dx; x += sx; nx = -sx; ny = 0; nz = 0; }
    else if (ty < tz) { t = ty; ty += dy; y += sy; ny = -sy; nx = 0; nz = 0; }
    else { t = tz; tz += dz; z += sz; nz = -sz; nx = 0; ny = 0; }
  }
  return null;
}

// ---------- physics (shared by player and mobs) ----------
// body: { pos: Vector3, vel: Vector3, half, height, onGround, bumpX, bumpZ }
export function collidesBox(px, py, pz, half, height) {
  const x0 = Math.floor(px - half), x1 = Math.floor(px + half - 1e-4);
  const y0 = Math.floor(py), y1 = Math.floor(py + height - 1e-4);
  const z0 = Math.floor(pz - half), z1 = Math.floor(pz + half - 1e-4);
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    if (isSolid(x, y, z)) return true;
  }
  return false;
}

export function moveBody(b, dt) {
  const v = b.vel, p = b.pos;
  const maxV = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
  const steps = Math.max(1, Math.ceil((maxV * dt) / 0.2));
  const h = dt / steps;
  b.onGround = false; b.bumpX = false; b.bumpZ = false;
  for (let i = 0; i < steps; i++) {
    for (const ax of ['x', 'y', 'z']) {
      const d = v[ax] * h;
      if (d === 0) continue;
      const old = p[ax];
      p[ax] += d;
      if (collidesBox(p.x, p.y, p.z, b.half, b.height)) {
        p[ax] = old;
        if (ax === 'y' && d < 0) b.onGround = true;
        if (ax === 'x') b.bumpX = true;
        if (ax === 'z') b.bumpZ = true;
        v[ax] = 0;
      }
    }
  }
}

// ---------- meshing ----------
const FACES = [
  { n: [1, 0, 0], shade: 0.8, c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { n: [-1, 0, 0], shade: 0.8, c: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
  { n: [0, 1, 0], shade: 1.0, c: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]] },
  { n: [0, -1, 0], shade: 0.55, c: [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]] },
  { n: [0, 0, 1], shade: 0.7, c: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]] },
  { n: [0, 0, -1], shade: 0.7, c: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]] },
];
const CORNER_UV = [[0, 0], [0, 1], [1, 1], [1, 0]];

function newBucket() { return { pos: [], nor: [], col: [], uv: [], ind: [], vi: 0 }; }

function addFace(bk, x, y, z, f, id, biome) {
  const def = BLOCKS[id];
  let tileName = def.all;
  if (!tileName) {
    if (f.n[1] === 1) tileName = def.top;
    else if (f.n[1] === -1) tileName = def.bottom;
    else tileName = def.side;
  }
  const [u0, v0] = tileUV(tileName);
  let tint = 0xffffff;
  if (def.tintTop && f.n[1] === 1) tint = GRASS_TINT[biome];
  if (def.tintAll) tint = LEAF_TINT[biome];
  const r = ((tint >> 16) & 255) / 255 * f.shade;
  const g = ((tint >> 8) & 255) / 255 * f.shade;
  const b = (tint & 255) / 255 * f.shade;
  for (let i = 0; i < 4; i++) {
    const o = f.c[i];
    bk.pos.push(x + o[0], y + o[1], z + o[2]);
    bk.nor.push(f.n[0], f.n[1], f.n[2]);
    bk.col.push(r, g, b);
    bk.uv.push(u0 + CORNER_UV[i][0] / 16, v0 + CORNER_UV[i][1] / 16);
  }
  bk.ind.push(bk.vi, bk.vi + 1, bk.vi + 2, bk.vi, bk.vi + 2, bk.vi + 3);
  bk.vi += 4;
}

function toGeometry(bk) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(bk.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(bk.nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(bk.col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(bk.uv, 2));
  geo.setIndex(bk.ind);
  return geo;
}

let scene = null, solidMat = null, waterMat = null;
let viewRadius = 5;               // chunks drawn around the player
export function initRender(s, sMat, wMat) { scene = s; solidMat = sMat; waterMat = wMat; }
export function setViewRadius(r) { viewRadius = r; }

function disposeChunk(c) {
  for (const m of [c.solid, c.water]) if (m) { m.geometry.dispose(); if (scene) scene.remove(m); }
  c.solid = c.water = null;
}

function buildChunk(c) {
  const solid = newBucket(), water = newBucket();
  const x0 = c.cx * CHUNK, z0 = c.cz * CHUNK;
  for (let y = 0; y < H; y++) for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const id = c.data[lidx(lx, y, lz)];
    if (!id) continue;
    const x = x0 + lx, z = z0 + lz;
    const biome = c.biome[lx + lz * CHUNK];
    const liquid = BLOCKS[id].liquid;
    const bk = liquid ? water : solid;
    for (const f of FACES) {
      const nx = lx + f.n[0], ny = y + f.n[1], nz = lz + f.n[2];
      // look inside this chunk directly; only the edges ask the neighbouring chunk
      const nb = nx >= 0 && nx < CHUNK && nz >= 0 && nz < CHUNK
        ? (ny >= 0 && ny < H ? c.data[lidx(nx, ny, nz)] : 0)
        : getBlock(x + f.n[0], ny, z + f.n[2]);
      if (liquid) {
        if (nb === id || isSolidId(nb)) continue;
      } else if (isSolidId(nb)) continue;
      addFace(bk, x, y, z, f, id, biome);
    }
  }
  disposeChunk(c);
  const make = (bk, mat) => {
    if (bk.ind.length === 0) return null;
    const m = new THREE.Mesh(toGeometry(bk), mat);
    scene.add(m);
    return m;
  };
  c.solid = make(solid, solidMat);
  c.water = make(water, waterMat);
  c.dirty = false;
  c.built = true;
}

// Rebuild the drawn chunks a block change touched. Called right after the player changes blocks.
export function rebuildMesh() {
  for (const c of chunks.values()) if (c.built && c.dirty) buildChunk(c);
}

// Every frame: make and draw the chunks around (px, pz), nearest first, at most `budget` per call
// so walking never freezes the game, and drop chunks that are far away.
export function updateChunks(px, pz, budget = 2) {
  const pcx = chunkOf(px), pcz = chunkOf(pz);
  for (const [k, c] of chunks) {
    if (Math.max(Math.abs(c.cx - pcx), Math.abs(c.cz - pcz)) > viewRadius + 2) { disposeChunk(c); chunks.delete(k); }
  }
  let built = 0;
  for (let ring = 0; ring <= viewRadius; ring++) {
    for (let dz = -ring; dz <= ring; dz++) for (let dx = -ring; dx <= ring; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
      const c = chunks.get(ckey(pcx + dx, pcz + dz)) || genChunk(pcx + dx, pcz + dz);
      if (c.dirty || !c.built) {
        buildChunk(c);
        if (++built >= budget) return;
      }
    }
  }
}

export function findSpawn() {
  const c = Math.floor(W / 2), cz = Math.floor(D / 2);
  for (let r = 0; r < 200; r += 2) {
    for (let a = 0; a < 16; a++) {
      const x = Math.round(c + Math.cos(a / 16 * Math.PI * 2) * r);
      const z = Math.round(cz + Math.sin(a / 16 * Math.PI * 2) * r);
      const y = surfaceY(x, z);
      if (y > SEA && getBlock(x, y, z) !== B.LEAVES) return { x, y: y + 1, z };
    }
  }
  return { x: c, y: surfaceY(c, cz) + 1, z: cz };
}

// ---------- saving ----------
// Only the blocks the player changed are saved, as [x, y, z, id]. The rest comes back from the seed.
export function exportBlocks() {
  const out = [];
  for (const m of edits.values()) for (const [k, id] of m) out.push([...k.split(',').map(Number), id]);
  return out;
}

// Load saved changes. Saves from before the endless world (a flat list of numbers) can't be used and are skipped.
export function importBlocks(list) {
  if (!Array.isArray(list)) return;
  for (const e of list) {
    if (!Array.isArray(e) || e.length !== 4) continue;
    const [x, y, z, id] = e;
    const k = ckey(chunkOf(x), chunkOf(z));
    if (!edits.has(k)) edits.set(k, new Map());
    edits.get(k).set(`${x},${y},${z}`, id);
    const c = chunks.get(k);
    if (c && y >= 0 && y < H) { c.data[lidx(x - c.cx * CHUNK, y, z - c.cz * CHUNK)] = id; c.dirty = true; }
  }
}
