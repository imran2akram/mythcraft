import * as THREE from 'three';
import { BLOCKS, B, isSolidId, isOpaqueId, tileUV, ATLAS_GRID, BLASTPROOF } from './blocks.js';
import { ENCH_TINT } from './enchantx.js';
import { shapeBoxes, boxesHit } from './buildblocks.js';
import { createPlaces, placeEnter, placeUnderground } from './places.js';
import { createLegends } from './legends.js';
import { createMythPlaces } from './mythplaces.js';
import { createK5 } from './k5places.js';
import { createOvermonPlaces } from './overmonplaces.js';
import { MYTH_DIMS, upsideChunk, dreamChunk, crystalChunk } from './mythdims.js';
import { bedrockChunk } from './bedrockdim.js';      // the Bedrock Dimension (bedrockdim.js)
import { platformChunk } from './platformdim.js';      // the Platform World: a sky obstacle course (platformdim.js)
import { longagoChunk, enchantedForestChunk } from './k8dims.js';      // Long Ago and the Enchanted Forest patches (k8dims.js)
import { moonChunk, findMoonBase, moonHeight } from './moon.js';
import { marsChunk, seasonTint } from './extras.js';
import { createStructures } from './structures.js';
import { KINGDOM, kingdomBlock } from './creaturelogic.js';
import {
  resetFeatures, volcanoShape, findVolcano, placeCavePockets, placeSkyKingdoms, findSkyKingdom,
} from './worldfeatures.js';
import { placeMcpTree } from './mcplacestrees.js';
import * as WR from './worldrules.js';
import {
  netherBiomeAt, netherFloorBlock, basaltPillarAt, fungus, placeBastions, findBastion, bastionWithin, clearBastions,
} from './mcplacesnether.js';
import { voidSpot, placeNether as placeVoidNether } from './voidgen.js';      // the Nether's one Void Block (voidgen.js)
import { fillOuterEnd, findCities, gatewayBlocks, landingSpot, landingGateway, GATEWAY_BACK } from './endgen.js';

// The world is endless: it is stored in 16 x 16 columns of blocks called chunks, made the first time
// something looks at them and dropped again when the player is far away. Blocks the player changed are
// kept in `edits`, so a dropped chunk comes back exactly as it was left.
export const H = 48, SEA = 20, CHUNK = 16;
// The spot new worlds are centred on (the old 96 x 96 world's middle), so old seeds spawn in the same place.
export const W = 96, D = 96;

export const BIOME = {
  PLAINS: 0, FOREST: 1, DESERT: 2, SNOW: 3, JUNGLE: 4, MOUNTAINS: 5, OCEAN: 6,
  CHERRY: 7, MUSHROOM: 8, ICE_SPIKES: 9, BADLANDS: 10, BAMBOO: 11, CANDY: 12, VOLCANO: 13,
  // Minecraft places (mcplaces): overworld biomes, then the Nether ones. Deep Dark is under the ground, so no column has it as its biome.
  MEADOW: 14, MANGROVE: 15, DARK_FOREST: 16, BIRCH: 17, TAIGA: 18, SAVANNA: 19, ICEBERGS: 20, CORAL: 21, PEAKS: 22,
  PALE_GARDEN: 23, DEEP_DARK: 24, NETHER_WASTES: 25, CRIMSON: 26, WARPED: 27, SOUL_VALLEY: 28, BASALT_DELTAS: 29,
};
export const BIOME_NAMES = ['Plains', 'Forest', 'Desert', 'Snowy Tundra', 'Jungle', 'Mountains', 'Ocean',
  'Cherry Grove', 'Mushroom Island', 'Ice Spikes', 'Badlands', 'Bamboo Jungle', 'Candy Land', 'Volcano',
  'Meadow', 'Mangrove Swamp', 'Dark Forest', 'Birch Forest', 'Taiga', 'Savanna', 'Frozen Ocean', 'Coral Reef', 'Jagged Peaks',
  'Pale Garden', 'Deep Dark', 'Nether Wastes', 'Crimson Forest', 'Warped Forest', 'Soul Sand Valley', 'Basalt Deltas'];
const GRASS_TINT = [0x8ac55a, 0x6aaa45, 0xc2b060, 0x9fc47a, 0x3fbf3a, 0x8aa070, 0x8ac55a,
  0x9ccf6a, 0x8ac55a, 0x9fc47a, 0x9e814d, 0x5fbf3a, 0xff9ccc, 0x6a6a5a,
  0x7fd070, 0x6a8a3a, 0x4a7a35, 0x8cbf5a, 0x6a9a6a, 0xbfb25a, 0x8ac55a, 0x8ac55a, 0x8aa070, 0xa4b09c, 0x8ac55a, 0x8ac55a, 0x8ac55a, 0x8ac55a, 0x8ac55a, 0x8ac55a];
const LEAF_TINT = [0x6fb04a, 0x3f8f2f, 0x6fb04a, 0x2e5e4a, 0x2fb02f, 0x5f8f4a, 0x6fb04a,
  0xf4a6d0, 0x8ac55a, 0x2e5e4a, 0x9e814d, 0x4fb02f, 0xff9ccc, 0x6a6a5a,
  0x6fc055, 0x4a7a30, 0x2f5a25, 0x6fb04a, 0x2e6a4a, 0x9aa83a, 0x6fb04a, 0x6fb04a, 0x5f8f4a, 0xa4b09c, 0x6fb04a, 0x6fb04a, 0x6fb04a, 0x6fb04a, 0x6fb04a, 0x6fb04a];

// Three dimensions share one set of chunks: only the current one is loaded, and each keeps its own edits.
export const DIMENSIONS = ['overworld', 'nether', 'end', 'moon', 'mars', ...MYTH_DIMS];
let SEED = 1, TYPE = 'default', STRUCTURES = true, DIM = 'overworld', SINGLE = 0;     // SINGLE: the biome of a Single Biome world
const chunks = new Map();         // "cx,cz" -> { cx, cz, data, biome, dirty, built, solid, water, glow, portal }
const editsByDim = Object.fromEntries(DIMENSIONS.map(d => [d, new Map()]));
let edits = editsByDim.overworld; // "cx,cz" -> Map("x,y,z" -> block id): every block changed in this dimension
// Extra details of some blocks (banner colours, sign text, ...): dimension -> Map("x,y,z" -> plain object).
const dataByDim = Object.fromEntries(DIMENSIONS.map(d => [d, new Map()]));
// One store for every kind of block detail: decoration details (face f, rotation r, banner colour c, text t, glow
// paint g...) and redstone machine state (facing f, container slots, passwords, pad links; never an `r`).
// A changed block loses its details only when they are decoration details, so redstone state survives its own block swaps.
function clearDecorData(dim, x, y, z) {
  const k = `${x},${y},${z}`, d = dataByDim[dim].get(k);
  if (d && ('r' in d || d.g === 1 || d.s === 1)) dataByDim[dim].delete(k);     // (s: 1 = shaped blocks: stairs, doors...)
}
const ckey = (cx, cz) => `${cx},${cz}`;
const lidx = (lx, y, lz) => lx + lz * CHUNK + y * CHUNK * CHUNK;
const chunkOf = v => Math.floor(v / CHUNK);

export const dimension = () => DIM;
export const worldSeed = () => SEED;
// Is the chunk with this block in it loaded right now? (Farming and furnaces only tick in loaded chunks.)
export const chunkLoaded = (x, z) => chunks.has(ckey(chunkOf(x), chunkOf(z)));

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

// Something that wants to know about every block change (the Time Machine's log): fn(x, y, z, oldId, newId).
let changeHook = null;
export const onBlockChange = fn => { changeHook = fn; };

// Change a block. It is remembered, so it survives the chunk being dropped and the world being saved.
export function setBlock(x, y, z, id) {
  if (y < 0 || y >= H) return;
  const c = chunkAt(x, z);
  const lx = x - c.cx * CHUNK, lz = z - c.cz * CHUNK;
  const li = lidx(lx, y, lz), was = c.data[li];
  c.data[li] = id;
  if (changeHook && was !== id) changeHook(x, y, z, was, id);
  const k = ckey(c.cx, c.cz);
  if (!edits.has(k)) edits.set(k, new Map());
  edits.get(k).set(`${x},${y},${z}`, id);
  clearDecorData(DIM, x, y, z);
  c.dirty = true;
  if (lx === 0) markDirty(c.cx - 1, c.cz);
  if (lx === CHUNK - 1) markDirty(c.cx + 1, c.cz);
  if (lz === 0) markDirty(c.cx, c.cz - 1);
  if (lz === CHUNK - 1) markDirty(c.cx, c.cz + 1);
}

// Ground height of a column, for the Sky Kingdom (it keeps clear of mountains).
const skyHeight = (x, z) => columnInfo(x, z).h;

// Every block the player changed in the Overworld that is one of `ids`, as [x, y, z, id]. Cheap: only walks the edits.
export function editedBlocksOf(ids) {
  const out = [];
  for (const m of editsByDim.overworld.values()) {
    for (const [k, id] of m) if (ids.includes(id)) out.push([...k.split(',').map(Number), id]);
  }
  return out;
}

// ---------- the deep dark ----------
// Big flat sculk caves low down (y 4 to 9) in some regions, never where an ancient city is. Floors are sculk with a few sensors.
const deepDarkRegion = (x, z) => noise2(x / 80, z / 80, SEED + 110) > 0.6;
const deepDarkCave = (x, y, z) => y >= 4 && y <= 9 && noise3(x / 9, y / 2.5, z / 9, SEED + 111) > 0.42;
function deepDarkBlock(x, y, z, id) {
  if (deepDarkCave(x, y, z)) return !deepDarkCave(x, y - 1, z) && hash3(x, y, z, SEED + 112) < 0.025 ? B.SCULK_SENSOR : B.AIR;
  return deepDarkCave(x, y + 1, z) ? B.SCULK : id;
}
// A spot to stand in the nearest deep dark cave (on a sculk floor), or null.
function findDeepDark(x, z, maxR) {
  for (let ring = 0; ring * 16 <= maxR; ring++) {
    const rad = ring * 16;
    for (let dz = -rad; dz <= rad; dz += 16) for (let dx = -rad; dx <= rad; dx += 16) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad) continue;
      const cx = x + dx, cz = z + dz;
      if (!deepDarkRegion(cx, cz) || columnInfo(cx, cz).h <= 14 || citiesNear(cx, cz, 24).length) continue;
      for (let ox = 0; ox < 16; ox += 3) for (let oz = 0; oz < 16; oz += 3) for (let y = 5; y <= 9; y++) {
        const px = cx + ox, pz = cz + oz;
        if (deepDarkCave(px, y, pz) && !deepDarkCave(px, y - 1, pz) && deepDarkRegion(px, pz) && columnInfo(px, pz).h > 14) return { x: px, y, z: pz };
      }
    }
  }
  return null;
}

// The biome of a column, worked out from the seed alone (no chunk is made).
export const biomeOfColumn = (x, z) => columnInfo(x, z).biome;

// The nearest biome of this kind to x, z, searched in rings out to `maxR` blocks. null if there is none.
export function findBiome(x, z, biome, maxR = 2400) {
  if (TYPE === 'flat') return null;
  if (biome === BIOME.DEEP_DARK) return findDeepDark(x, z, maxR);
  const step = 16;
  for (let ring = 0; ring * step <= maxR; ring++) {
    const rad = ring * step;
    for (let dz = -rad; dz <= rad; dz += step) for (let dx = -rad; dx <= rad; dx += step) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad) continue;
      if (columnInfo(x + dx, z + dz).biome === biome) return { x: x + dx, z: z + dz };
    }
  }
  return null;
}

// Where the nearest volcano crater is (its top and middle), or null.
export function locateVolcano(x, z) {
  const v = TYPE === 'flat' || TYPE === 'single' ? null : findVolcano(SEED, x, z);
  return v && { x: v.x, y: columnInfo(v.x, v.z).h + 1, z: v.z };
}
// The volcano whose middle is within r blocks of x, z, or null.
export function volcanoWithin(x, z, r) {
  const v = TYPE === 'flat' || TYPE === 'single' ? null : findVolcano(SEED, x, z, 1);
  return v && Math.hypot(v.x - x, v.z - z) <= r ? { x: v.x, y: columnInfo(v.x, v.z).h + 1, z: v.z } : null;
}

// The nearest Sky Kingdom's castle island, or null.
export function locateSkyKingdom(x, z) {
  return STRUCTURES && TYPE !== 'flat' ? findSkyKingdom(SEED, x, z, skyHeight) : null;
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
  if (placeMcpTree(kind, x, y, z, r, (px, py, pz, id) => put(px, py, pz, id), setAir)) return;
  if (placeSpecialTree(x, y, z, kind, r, setAir)) {
    if (kind === 'cherry') beeNest(x, y + 4 + Math.floor(r * 2) - 2, z, 0.18, put);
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
  if (!jungle) beeNest(x, cy - 2, z, 0.1, put);
}

// Now and then a tree has a Bee Nest hanging beside its trunk, under the leaves (the same trees every time for a seed).
function beeNest(x, y, z, chance, put) {
  if (hash2(x, z, SEED + 9100) < chance) put(x + 1, y, z, B.BEE_NEST);
}

// A filled flat circle of blocks.
function disc(put, cx, y, cz, rad, id) {
  const R = Math.ceil(rad);
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) if (dx * dx + dz * dz <= rad * rad + 0.5) put(cx + dx, y, cz + dz, id);
}

// The trees and plants of the new biomes. Returns false for the ordinary kinds.
function placeSpecialTree(x, y, z, kind, r, put) {
  if (kind === 'cherry') {                       // a round pink crown on a short trunk
    const th = 4 + Math.floor(r * 2);
    for (let i = 1; i <= th; i++) put(x, y + i, z, B.WOOD);
    for (let dy = -2; dy <= 1; dy++) disc(put, x, y + th + dy, z, dy <= -1 ? 3 : dy === 0 ? 2.6 : 1.6, B.LEAVES);
  } else if (kind === 'bamboo') {
    const h = 6 + Math.floor(r * 7);
    for (let i = 1; i <= h; i++) put(x, y + i, z, B.BAMBOO);
  } else if (kind === 'spike') {                 // an ice spike: wide at the bottom, then a thin needle
    const h = 7 + Math.floor(r * 8);
    for (let i = 1; i <= h; i++) {
      put(x, y + i, z, B.PACKED_ICE);
      if (i <= 2) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + dx, y + i, z + dz, B.PACKED_ICE);
    }
  } else if (kind === 'redmush' || kind === 'brownmush') {   // giant mushrooms; the red ones are bouncy
    const red = kind === 'redmush', th = (red ? 5 : 3) + Math.floor(r * 2);
    for (let i = 1; i < th; i++) put(x, y + i, z, B.MUSH_STEM);
    if (red) { disc(put, x, y + th, z, 3, B.MUSH_RED); disc(put, x, y + th + 1, z, 2.4, B.MUSH_RED); disc(put, x, y + th + 2, z, 1.5, B.MUSH_RED); }
    else { disc(put, x, y + th, z, 4, B.MUSH_BROWN); disc(put, x, y + th + 1, z, 2.4, B.MUSH_BROWN); }
  } else if (kind === 'lollipop') {              // a candy cane stick with a swirly ball on top
    const th = 4 + Math.floor(r * 3), id = r < 0.5 ? B.LOLLIPOP_PINK : B.LOLLIPOP_BLUE;
    for (let i = 1; i <= th; i++) put(x, y + i, z, B.CANDY_STRIPE);
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) {
      if (dx * dx + dy * dy + dz * dz <= 5) put(x + dx, y + th + 1 + dy, z + dz, id);
    }
  } else return false;
  return true;
}

// The rarer biomes grow out of the ordinary ones, wherever their own noise says so.
function subBiome(x, z, h, biome, seed, t) {
  const q = (s, k) => noise2(x / k, z / k, seed + s);
  if (biome === BIOME.SNOW && q(84, 60) > 0.62) return BIOME.ICE_SPIKES;
  if (biome === BIOME.DESERT && q(85, 70) > 0.45) return BIOME.BADLANDS;
  if (biome === BIOME.JUNGLE && q(87, 50) > 0.5) return BIOME.BAMBOO;
  if (biome === BIOME.FOREST || biome === BIOME.PLAINS) {
    if (q(83, 80) > 0.72) return BIOME.CHERRY;
    if (h >= SEA + 2 && h < 34 && q(82, 70) > 0.83) return BIOME.CANDY;
    return mcpLandBiome(x, z, h, biome, t, q);
  }
  if (h <= SEA + 1 && (biome === BIOME.JUNGLE) && q(94, 45) > 0.5) return BIOME.MANGROVE;
  return biome;
}

// More land biomes (mcplaces): meadows, savannas, taigas, dark and birch forests, pale gardens, mangrove swamps.
function mcpLandBiome(x, z, h, biome, t, q) {
  if (h <= SEA + 1 && q(94, 45) > 0.66) return BIOME.MANGROVE;              // low, wet ground at the coast
  if (biome === BIOME.FOREST) {
    if (q(95, 70) > 0.68) return BIOME.PALE_GARDEN;
    if (q(90, 60) > 0.62) return BIOME.DARK_FOREST;
    if (q(91, 55) > 0.6) return BIOME.BIRCH;
  }
  if (t < 0.36) return BIOME.TAIGA;                                        // the cool band round the tundra
  if (biome === BIOME.PLAINS) {
    if (t > 0.63) return BIOME.SAVANNA;
    if (q(92, 70) > 0.64) return BIOME.MEADOW;
  }
  return biome;
}

// Ground blocks of the mcplaces biomes: flowers in meadows, mud in mangrove swamps, pale moss in the pale garden, bare rock on the peaks.
function mcpSurface(x, z, h, biome, top, sub, seed) {
  if (biome === BIOME.MEADOW) return top !== B.GRASS ? { top, sub } : { top: hash2(x, z, seed + 96) < 0.22 ? (hash2(z, x, seed + 97) < 0.5 ? B.FLOWER_PINK : B.FLOWER_YELLOW) : top, sub };
  if (biome === BIOME.MANGROVE) return { top: B.MUD, sub: B.MUD };
  if (biome === BIOME.PALE_GARDEN) return { top: B.PALE_MOSS, sub: B.DIRT };
  if (biome === BIOME.PEAKS) return { top: h >= 39 ? B.SNOW : B.STONE, sub: B.STONE };
  return { top, sub };
}

// The top block of a volcano column: lava in the crater, obsidian round it, basalt on the slopes.
function volcanoTop(x, z, vol, seed) {
  if (vol.d <= 3.5) return B.LAVA;
  if (vol.d <= 4.5 || noise2(x / 3, z / 3, seed + 103) > 0.72) return B.OBSIDIAN;
  return B.BASALT;
}

// Height, biome and surface blocks of one column. Works anywhere, so neighbouring chunks always agree.
function columnInfo(x, z) {
  if (TYPE === 'flat') return { h: 3, biome: BIOME.PLAINS, top: B.GRASS, sub: B.DIRT };
  const seed = SEED;
  const biomeScale = WR.biomeScale(TYPE);                 // Large Biomes: 4 times wider climate patches
  const n1 = noise2(x / 50, z / 50, seed), n2 = noise2(x / 14, z / 14, seed + 1);
  const n3 = noise2(x / 45, z / 45, seed + 2);
  const t = noise2(x / biomeScale, z / biomeScale, seed + 3), m = noise2(x / biomeScale, z / biomeScale, seed + 4);
  let h = WR.terrainHeight(TYPE, n1, n2, n3, H);          // Default and Amplified heights (worldrules.js)
  if (TYPE === 'single' && SINGLE === BIOME.OCEAN) h = Math.min(h, SEA - 4);
  let biome;
  if (TYPE === 'single') biome = SINGLE;                    // Single Biome: the whole world is the one you picked
  else if (h < SEA - 1) biome = BIOME.OCEAN;
  else if (h >= 34) biome = BIOME.MOUNTAINS;
  else if (t > 0.62 && m < 0.42) biome = BIOME.DESERT;
  else if (t < 0.32) biome = BIOME.SNOW;
  else if (t > 0.6 && m > 0.62) biome = BIOME.JUNGLE;
  else if (m > 0.6) biome = BIOME.FOREST;
  else biome = BIOME.PLAINS;
  if (TYPE !== 'single') biome = subBiome(x, z, h, biome, seed, t);
  if (biome === BIOME.OCEAN && TYPE !== 'single') {                    // rare mushroom islands rise out of the sea
    const mq = noise2(x / 55, z / 55, seed + 81);
    if (mq > 0.78) { h = SEA + 1 + Math.floor((mq - 0.78) * 25); biome = BIOME.MUSHROOM; }
    else if (t < 0.4) biome = BIOME.ICEBERGS;                    // cold seas freeze over, warm ones grow coral
    else if (t > 0.6) biome = BIOME.CORAL;
  }
  if (biome === BIOME.MOUNTAINS && h >= 36) {     // the highest mountains are jagged peaks
    h = Math.min(H - 8, h + Math.floor(noise2(x / 3.5, z / 3.5, seed + 99) * 5) - 1);
    if (h >= 38) biome = BIOME.PEAKS;
  }
  if (biome === BIOME.BADLANDS) {                 // flat-topped mesas in steps of 4
    const mesa = noise2(x / 26, z / 26, seed + 86);
    if (mesa > 0.52) h = Math.max(h, Math.min(H - 8, 24 + 4 * Math.floor((mesa - 0.52) * 10)));
  }
  const vol = TYPE === 'single' ? null : volcanoShape(seed, x, z);       // (a Single Biome world has no volcanoes)
  const onVolcano = !!vol && (vol.cone > h || vol.d <= 5);
  if (onVolcano) { h = Math.min(H - 8, vol.cone); biome = BIOME.VOLCANO; }
  let top = B.GRASS, sub = B.DIRT;
  const sea = biome === BIOME.OCEAN || biome === BIOME.ICEBERGS || biome === BIOME.CORAL;
  if (sea || h <= SEA + 1 || biome === BIOME.DESERT) { top = B.SAND; sub = B.SAND; }
  else if (biome === BIOME.SNOW || biome === BIOME.ICE_SPIKES) top = B.SNOW;
  else if (biome === BIOME.MOUNTAINS) { top = h >= 40 ? B.SNOW : B.STONE; sub = B.STONE; }
  if (biome === BIOME.MUSHROOM) top = B.MYCELIUM;
  else if (biome >= BIOME.MEADOW && biome <= BIOME.PALE_GARDEN) ({ top, sub } = mcpSurface(x, z, h, biome, top, sub, seed));
  else if (biome === BIOME.BADLANDS) { top = B.TERRA_ORANGE; sub = B.TERRA_RED; }
  else if (biome === BIOME.CANDY) { top = B.FROSTING; sub = B.CHOCOLATE; }
  else if (biome === BIOME.VOLCANO) { top = volcanoTop(x, z, vol, seed); sub = B.BASALT; }
  // gravel patches on some beaches
  if (top === B.SAND && biome !== BIOME.DESERT && noise2(x / 6, z / 6, seed + 61) > 0.68) top = B.GRAVEL;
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
  return newPlantAt(info, r);
}

// Trees and plants of the mcplaces biomes: [kind, chance]. Big oaks are spaced out by only growing where the spot's own roll is lowest.
const MCP_PLANTS = {
  [BIOME.MEADOW]: ['birch', 0.004], [BIOME.MANGROVE]: ['mangrove', 0.07], [BIOME.DARK_FOREST]: ['darkoak', 0.035],
  [BIOME.BIRCH]: ['birch', 0.06], [BIOME.TAIGA]: ['spruce', 0.05], [BIOME.SAVANNA]: ['acacia', 0.012], [BIOME.PALE_GARDEN]: ['paleoak', 0.03],
};
function mcpPlantAt(info, r) {
  const b = info.biome;
  if (b === BIOME.ICEBERGS) return r < 0.004 ? 'iceberg' : null;
  if (b === BIOME.CORAL) return r < 0.03 ? 'coral' : null;
  const p = MCP_PLANTS[b];
  if (!p || r >= p[1]) return null;
  if (b === BIOME.MANGROVE) return info.h >= SEA - 1 ? p[0] : null;
  return info.top === B.GRASS || info.top === B.PALE_MOSS || info.top === B.FLOWER_PINK || info.top === B.FLOWER_YELLOW ? p[0] : null;
}

// Trees and plants of the new biomes.
function newPlantAt(info, r) {
  switch (info.biome) {
    case BIOME.CHERRY: return info.top === B.GRASS && r < 0.035 ? 'cherry' : null;
    case BIOME.BAMBOO: return info.top !== B.GRASS || r >= 0.12 ? null : r < 0.1 ? 'bamboo' : 'jungle';
    case BIOME.MUSHROOM: return r < 0.012 ? (r < 0.006 ? 'redmush' : 'brownmush') : null;
    case BIOME.ICE_SPIKES: return info.top === B.SNOW && r < 0.006 ? 'spike' : r > 0.99 ? 'pine' : null;
    case BIOME.CANDY: return r < 0.02 ? 'lollipop' : null;
    default: return mcpPlantAt(info, r);
  }
}

// The terracotta stripe at height y.
const STRIPES = [B.TERRA_RED, B.TERRA_RED, B.TERRA_ORANGE, B.TERRA_YELLOW, B.TERRA_YELLOW, B.TERRA_WHITE, B.TERRA_ORANGE, B.TERRA_ORANGE, B.TERRA_RED, B.TERRA_ORANGE];
const stripeAt = y => STRIPES[y % STRIPES.length];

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
function shaftSpot(x, z, side, dist = CITY_SHAFT) {
  const sx = x + side[0] * dist, sz = z + side[1] * dist;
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

// One generator per dimension. Each fills the chunk `c` through `put`.
const GENERATORS = {
  overworld: fillOverworld, nether: fillNether, end: fillEnd, moon: fillMoon, mars: fillMars,
  upside: (c, x0, z0, put) => upsideChunk(SEED, x0, z0, CHUNK, put),        // the Upside-down, Dream and Crystal worlds (mythdims.js)
  dream: (c, x0, z0, put) => dreamChunk(SEED, x0, z0, CHUNK, put),
  crystal: (c, x0, z0, put) => crystalChunk(SEED, x0, z0, CHUNK, put),
  longago: (c, x0, z0, put) => longagoChunk(SEED, x0, z0, CHUNK, put),
  bedrock: (c, x0, z0, put) => bedrockChunk(SEED, x0, z0, CHUNK, put),
  platform: (c, x0, z0, put) => platformChunk(SEED, x0, z0, CHUNK, put),
};

// The Moon (see moon.js): grey craters, no water, Moon Bases.
function fillMoon(c, x0, z0, put) {
  moonChunk(SEED, x0, z0, CHUNK, put);
  myth.writeChunk('moon', x0, z0, CHUNK, put);                // the space station
}

// Mars (extras.js): red dust and rock, mesas and canyons.
function fillMars(c, x0, z0, put) {
  marsChunk(SEED, x0, z0, CHUNK, put, { DUST: B.MARS_DUST, ROCK: B.MARS_ROCK, IRON: B.IRON, DIAMOND: B.DIAMOND, BEDROCK: B.BEDROCK });
}

function genChunk(cx, cz) {
  const c = { cx, cz, data: new Uint16Array(CHUNK * CHUNK * H), biome: new Uint8Array(CHUNK * CHUNK),
              dirty: true, built: false, solid: null, water: null, glow: null, portal: null };
  chunks.set(ckey(cx, cz), c);
  const x0 = cx * CHUNK, z0 = cz * CHUNK;
  const put = (x, y, z, id, onlyIntoAir) => {
    const lx = x - x0, lz = z - z0;
    if (lx < 0 || lz < 0 || lx >= CHUNK || lz >= CHUNK || y < 0 || y >= H) return;
    const i = lidx(lx, y, lz);
    if (onlyIntoAir && c.data[i] !== 0) return;
    c.data[i] = id;
  };
  GENERATORS[DIM](c, x0, z0, put);

  // the player's own changes
  const mine = edits.get(ckey(cx, cz));
  if (mine) for (const [k, id] of mine) { const [x, y, z] = k.split(',').map(Number); put(x, y, z, id); }
  return c;
}

function fillOverworld(c, x0, z0, put) {
  const seed = SEED;
  const hs = new Uint8Array(CHUNK * CHUNK);             // ground height of every column, for the cave pockets
  const noCity = TYPE !== 'flat' && citiesNear(x0 + CHUNK / 2, z0 + CHUNK / 2, CHUNK + 12).length === 0;   // deep dark caves keep out of ancient cities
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
    hs[lx + lz * CHUNK] = h;
    const dark = noCity && h > 14 && deepDarkRegion(x, z);
    for (let y = 0; y <= h; y++) {
      let id = B.STONE;
      if (y === h) id = info.top;
      else if (y >= h - 3) id = info.sub;
      if (y > 0 && y < h - 3) {
        const r = hash3(x, y, z, seed + 9);
        if (r < 0.02 && y < 10 && hash3(x, y, z, 77) < 0.07) id = B.DIAMOND;   // ores are rare on purpose: diamonds ~1/3 of before, deep only
        else if (r < 0.025 && y < 40) id = B.IRON;
        else if (r < 0.045) id = B.COAL;
        else if (r < 0.0525 && y < 34) id = B.COPPER_ORE;
        else if (info.biome === BIOME.MOUNTAINS && y > 6 && r > 0.9998) id = B.EMERALD_ORE;   // rare single emerald ores in the mountains
        else if (r > 0.995 && y < 16) id = B.GOLD_ORE;          // gold: deeper than most iron
      }
      if (info.biome === BIOME.BADLANDS && y >= 10 && (id === B.STONE || id === info.top || id === info.sub)) id = stripeAt(y);
      if (id === B.STONE && y > 2 && y < 15 && hash3(x, y, z, seed + 711) < 0.002) id = B.CRYSTAL_ORE;   // rare Magic Crystal ore
      if (id === B.STONE && isDeep(x, y, z)) id = B.DEEPSLATE;
      // gravel patches underground
      if ((id === B.STONE || id === B.DEEPSLATE) && y > 3 && noise3(x / 5, y / 4, z / 5, seed + 60) > 0.83) id = B.GRAVEL;
      if (y > 2 && y < h - 3 && noise3(x / 8, y / 6, z / 8, seed + 7) > 0.66) id = B.AIR;
      if (dark && y >= 3 && y <= 9) id = deepDarkBlock(x, y, z, id);
      if (isBedrock(x, y, z)) id = B.BEDROCK;
      put(x, y, z, id);
    }
    for (let y = h + 1; y <= SEA && h < SEA; y++) put(x, y, z, y === SEA && info.biome === BIOME.ICEBERGS && noise2(x / 9, z / 9, seed + 98) > 0.3 ? B.ICE : B.WATER);   // frozen oceans have an ice sheet, with holes
  }

  // trees and cacti, including ones that grow in from the next chunk over
  for (let z = z0 - 4; z < z0 + CHUNK + 4; z++) for (let x = x0 - 4; x < x0 + CHUNK + 4; x++) {
    const info = columnInfo(x, z);
    const kind = plantAt(x, z, info);
    if (kind) placeTree(x, info.h, z, kind, put);
  }

  // pockets of crystal, geodes, lush and dripstone caves under the ground
  if (TYPE !== 'flat') placeCavePockets(seed, x0, z0, hs, put, (x, y, z) => c.data[lidx(x - x0, y, z - z0)]);
  // the Sky Kingdom, floating high above
  if (STRUCTURES && TYPE !== 'flat') placeSkyKingdoms(seed, x0, z0, put, (x, y, z, kind) => placeTree(x, y, z, kind, put), skyHeight);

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
        put(t.x + 2, t.h + 1, t.z + 2, B.VAULT);          // a Vault: opens with a Trial Key (see structfx.js)
      }
    }
  }

  k5.writeChunk(x0, z0, CHUNK, put);           // K5 places: zoo, museum, airport... (k5places.js); first of all, so every other structure wins where they meet
  ovPlaces.writeChunk(x0, z0, CHUNK, put);     // Overmon Orb Stops and Arenas (overmonplaces.js); first, so every other structure wins where they meet
  if (STRUCTURES) placeCities(x0, z0, put);
  if (STRUCTURES) placeRuinedPortals(x0, z0, put);
  if (STRUCTURES) placeStrongholds(x0, z0, put);
  if (STRUCTURES) placeWizardTowers(x0, z0, put);
  if (STRUCTURES) placeBossLairs(x0, z0, put);
  structs.writeChunk(x0, z0, CHUNK, put);     // villages, outposts, monuments, temples, mansions, mineshafts (structures.js)
  places.writeChunk(x0, z0, CHUNK, put);       // mythical places (they check for themselves whether they are on)
  legends.writeChunk(x0, z0, CHUNK, put);      // ice dragon lairs, pirate ships, goblin shops, haunted houses, slime arenas
  myth.writeChunk('overworld', x0, z0, CHUNK, put);   // Mythcraft places: underwater train, candy castle, beanstalk... (mythplaces.js)
  if (TYPE !== 'flat') enchantedForestChunk(seed, x0, z0, CHUNK, put, columnInfo);       // Enchanted Forest patches: glowing trees, a Fairy Ring (k8dims.js)
}

// ---------- Minecraft-style structures (overworld) ----------
// Villages, pillager outposts, ocean monuments, shipwrecks, buried treasure, temples, mansions and mineshafts: see structures.js.
const structs = createStructures({ seed: () => SEED, col: columnInfo, enabled: () => STRUCTURES && TYPE !== 'flat', hash: hash2,
  nearKingdom: (x, z, r) => mermaidKingdomWithin(x, z, r) });      // an Ocean Monument keeps clear of the Mermaid Kingdom

// The nearest structure of this kind (built, so its `info` is filled in), with a spot to stand. null if none.
export function findStructure(kind, x, z) {
  const p = structs.findBuilt(kind, x, z);
  if (!p) return null;
  const [sx, sy, sz] = structs.spotOf(p);
  return { kind, x: sx, y: sy, z: sz, cx: p.x, cz: p.z, site: p };
}
// Structures whose footprint reaches within `pad` of x, z (built).
export const structuresNear = (x, z, pad = 0, kinds) => structs.near(x, z, pad, kinds).map(p => structs.ensureBuilt(p));
// The structure whose middle is close to x, z (for arrival messages), or null.
export const structureAround = (x, z) => structs.around(x, z);

// ---------- mythical places (overworld) ----------
// Super rare: see places.js. Not in Superflat, and not when Generate Structures is off.
const places = createPlaces({ seed: () => SEED, col: columnInfo, enabled: () => STRUCTURES && TYPE !== 'flat', hash: hash2 });

// ---------- legends (overworld) ----------
// The Ice Dragon's lair, pirate ships, goblin shops, haunted houses and the slime arena: see legends.js.
const legends = createLegends({
  seed: () => SEED, col: columnInfo, hash: hash2, enabled: () => STRUCTURES && TYPE !== 'flat', biome: BIOME,
});
export const findLegend = (kind, x, z) => legends.find(kind, x, z);
export const legendsWithin = (kind, x, z, r) => legends.within(kind, x, z, r);
export const legendChestAt = (x, y, z) => legends.chestAt(x, y, z);
export const legendSiteIn = (kind, rx, rz) => legends.siteIn(kind, rx, rz);

// ---------- Overmon places (overmonplaces.js) ----------
// Orb Stops and Overmon Arenas: made of ordinary blocks, the same every time for a seed.
const ovPlaces = createOvermonPlaces({ spawn: () => ({ x: Math.floor(W / 2), z: Math.floor(D / 2) }), seed: () => SEED, col: columnInfo, hash: hash2, enabled: () => STRUCTURES && TYPE !== 'flat', biome: BIOME });
export const findOvermonPlace = (kind, x, z) => ovPlaces.find(kind, x, z);
export const overmonPlacesWithin = (kind, x, z, r) => ovPlaces.within(kind, x, z, r);
// Overmon Keepers: the labs (overmonplaces.js) and the lab in each village (structures.js). { key, x, y, z, biome } with x, z the middle of the block they stand on.
const keeperOf = (key, k) => ({ key, x: k[0] + 0.5, y: k[1], z: k[2] + 0.5, biome: columnInfo(k[0], k[2]).biome });
export function overmonKeepersNear(x, z, r) {
  const out = ovPlaces.within('overmon_lab', x, z, r).map(s => keeperOf(`lab:${s.x},${s.z}`, [s.keeper.x, s.keeper.y, s.keeper.z]));
  for (const p of structs.near(x, z, r, ['village'])) { const q = structs.ensureBuilt(p); if (q.info.keeper) out.push(keeperOf(`v:${q.x},${q.z}`, q.info.keeper)); }
  return out.filter(k => Math.hypot(k.x - x, k.z - z) <= r);
}
// The nearest Keeper (lab or village), or null.
export function findOvermonKeeper(x, z) {
  let best = null, bd = Infinity;
  const lab = ovPlaces.find('overmon_lab', x, z);
  if (lab) { best = keeperOf(`lab:${lab.x},${lab.z}`, [lab.keeper.x, lab.keeper.y, lab.keeper.z]); bd = Math.hypot(best.x - x, best.z - z); }
  for (const p of structs.near(x, z, 400, ['village'])) {
    const q = structs.ensureBuilt(p);
    if (!q.info.keeper) continue;
    const k = keeperOf(`v:${q.x},${q.z}`, q.info.keeper), d = Math.hypot(k.x - x, k.z - z);
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}

// ---------- Mythcraft places (mythplaces.js) ----------
// Seventeen rare places. The space station is on the Moon; the others are in the Overworld.
const myth = createMythPlaces({
  seed: () => SEED, col: columnInfo, moonH: (x, z) => moonHeight(SEED, x, z), hash: hash2, biome: BIOME,
  enabled: dim => STRUCTURES && (dim === 'moon' || TYPE !== 'flat'),
});
export const findMyth = (kind, x, z) => myth.find(kind, x, z);
export const mythChestAt = (x, y, z) => myth.chestAt(DIM, x, y, z);
export const mythSiteIn = (kind, rx, rz) => myth.siteIn(kind, rx, rz);
// K5 places (k5places.js): zoo, aquarium, museum, airport, harbour, castle town... in the Overworld.
const k5 = createK5({ seed: () => SEED, col: columnInfo, hash: hash2, enabled: () => STRUCTURES && TYPE !== 'flat' && DIM === 'overworld' });
export const findK5 = (kind, x, z) => k5.find(kind, x, z);
export const k5ChestAt = (x, y, z) => k5.chestAt(x, y, z);
export const k5PensNear = (x, z, r) => k5.pensNear(x, z, r);
// The nearest Moon Base (only on the Moon).
export const findMoonBaseNear = (x, z) => (DIM === 'moon' ? findMoonBase(SEED, x, z) : null);

// A spot to stand in or beside a place: low down first (inside the hall), then anywhere.
function placeSpot(p) {
  for (const [lo, hi] of [[1, 3], [1, 44]]) {
    for (let r = 0; r <= 16; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      for (let y = p.y + lo; y <= Math.min(p.y + hi, 44); y++) if (standableAt(p.x + dx, y, p.z + dz)) return { x: p.x + dx, y, z: p.z + dz };
    }
  }
  return { x: p.x, y: p.y + 2, z: p.z };
}

// The place itself (for tests and tools that need its details): {id, x, y, z, dir, ...}. null if none.
export const placeOf = (id, x, z) => places.find(id, x, z);

// The nearest mythical place of this kind (see PLACE_IDS in places.js), with a spot to stand. null if none.
export function findPlace(id, x, z) {
  const p = places.find(id, x, z);
  return p && { id, ...placeSpot(p), cx: p.x, cz: p.z };
}

// The mythical place that x, z is inside (close enough to count as arrived), or null.
export function placeAround(x, z) {
  let best = null, bd = Infinity;
  for (const p of places.near(x, z, 0)) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d <= placeEnter(p.id) && d < bd) { bd = d; best = p; }
  }
  return best && { id: best.id, x: best.x, y: best.y, z: best.z, under: placeUnderground(best.id) };
}

// ---------- ruined portals (overworld) ----------
// At most one in each 96 x 96 area, on fairly flat dry land: a broken obsidian frame on a netherrack
// platform, with a chest next to it. The chest holds the obsidian to finish the frame and a Flint and Steel.
const RUIN_REGION = 96, RUIN_R = 5;
const ruinCache = new Map();
// Frame cells as [u, v]: 4 wide, 5 high. The four corners don't matter for a portal.
const FRAME_CORNERS = [[0, 0], [3, 0], [0, 4], [3, 4]];
const FRAME_EDGES = [[1, 0], [2, 0], [1, 4], [2, 4], [0, 1], [0, 2], [0, 3], [3, 1], [3, 2], [3, 3]];

// Is this a good spot? The ground under the whole footprint must be dry and within 3 blocks of the middle.
function ruinSite(x, z) {
  const h = columnInfo(x, z).h;
  const minH = TYPE === 'flat' ? 0 : SEA + 2;
  if (h < minH || h > H - 12) return null;
  for (let dx = -RUIN_R; dx <= RUIN_R; dx += 2) for (let dz = -RUIN_R; dz <= RUIN_R; dz += 2) {
    const g = columnInfo(x + dx, z + dz).h;
    if (Math.abs(g - h) > 3 || (TYPE !== 'flat' && g < SEA + 1)) return null;
  }
  return h;
}

function ruinedPortalIn(rx, rz) {
  const k = ckey(rx, rz);
  if (ruinCache.has(k)) return ruinCache.get(k);
  let found = null;
  if (hash2(rx, rz, SEED + 50) < 0.3) {
    for (let t = 0; t < 8 && !found; t++) {          // a few tries, so most areas that want one get one
      const x = rx * RUIN_REGION + 12 + Math.floor(hash2(rx, rz, SEED + 51 + t * 7) * (RUIN_REGION - 24));
      const z = rz * RUIN_REGION + 12 + Math.floor(hash2(rx, rz, SEED + 52 + t * 7) * (RUIN_REGION - 24));
      const h = ruinSite(x, z);
      if (h !== null) found = { x, z, h, axis: hash2(rx, rz, SEED + 53) < 0.5 ? 'x' : 'z', missing: ruinMissing(rx, rz) };
    }
  }
  ruinCache.set(k, found);
  return found;
}

// Which frame cells are gone: 2 to 4 of the 10 side cells (so it can always be mended with the chest's
// obsidian), and about half of the corners.
function ruinMissing(rx, rz) {
  const gone = new Set();
  const n = 2 + Math.floor(hash2(rx, rz, SEED + 54) * 3);
  for (let i = 0; gone.size < n; i++) gone.add(Math.floor(hash2(rx, rz + i * 31, SEED + 55) * FRAME_EDGES.length));
  const out = [...gone].map(i => FRAME_EDGES[i].join(','));
  FRAME_CORNERS.forEach((c, i) => { if (hash2(rx + i, rz, SEED + 56) < 0.5) out.push(c.join(',')); });
  return out;
}

// World position of frame cell (u, v) of a ruined portal.
const ruinCell = (r, u, v) => (r.axis === 'x' ? [r.x + u - 1, r.h + v, r.z] : [r.x, r.h + v, r.z + u - 1]);
// Where the chest stands: in front of the frame.
const ruinChestSpot = r => (r.axis === 'x' ? [r.x, r.h + 1, r.z + 2] : [r.x + 2, r.h + 1, r.z]);

function placeRuinedPortals(x0, z0, put) {
  const pad = RUIN_R + 1;
  for (let rz = Math.floor((z0 - pad) / RUIN_REGION); rz <= Math.floor((z0 + CHUNK + pad) / RUIN_REGION); rz++) {
    for (let rx = Math.floor((x0 - pad) / RUIN_REGION); rx <= Math.floor((x0 + CHUNK + pad) / RUIN_REGION); rx++) {
      const r = ruinedPortalIn(rx, rz);
      if (r) placeRuin(r, put);
    }
  }
}

function placeRuin(r, put) {
  for (let dx = -RUIN_R; dx <= RUIN_R; dx++) for (let dz = -RUIN_R; dz <= RUIN_R; dz++) {
    const x = r.x + dx, z = r.z + dz;
    const ground = columnInfo(x, z).h;
    for (let y = ground + 1; y < r.h; y++) put(x, y, z, B.NETHERRACK);        // build up low ground
    if (ground < r.h || hash2(x, z, SEED + 57) < 0.4) put(x, r.h, z, B.NETHERRACK);
    for (let y = r.h + 1; y <= r.h + 8; y++) put(x, y, z, B.AIR);             // clear the space above
  }
  for (const [u, v] of FRAME_EDGES.concat(FRAME_CORNERS)) {
    const [x, y, z] = ruinCell(r, u, v);
    if (!r.missing.includes(`${u},${v}`)) put(x, y, z, B.OBSIDIAN);
  }
  const [cx, cy, cz] = ruinChestSpot(r);
  put(cx, cy, cz, B.RUINED_CHEST);
  for (const [dx, dz] of [[3, 3], [-3, 3], [3, -3]]) put(r.x + dx, r.h, r.z + dz, B.SUSPICIOUS_GRAVEL);     // an old trail: brush it (tools.js)
}

// The nearest ruined portal to x, z, looking a few areas out. null if there is none.
export function findRuinedPortal(x, z) {
  let best = null, bd = Infinity;
  const rx0 = Math.floor(x / RUIN_REGION), rz0 = Math.floor(z / RUIN_REGION);
  for (let ring = 0; ring <= 6 && !best; ring++) {
    for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
      if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring || !STRUCTURES) continue;
      const r = ruinedPortalIn(rx, rz);
      const d = r ? Math.hypot(r.x - x, r.z - z) : Infinity;
      if (d < bd) { bd = d; best = r; }
    }
  }
  return best && { x: best.x, y: best.h + 1, z: best.z };
}

// ---------- wizard towers (overworld) ----------
// At most one in each 96 x 96 area, on flat land: a round-ish stone brick tower with a purple roof. Inside, a
// stair spiral round a bookshelf pillar climbs to a top room with a chest. Cells are [sideways, along] from
// the middle; the door is in the west wall.
const TOWER_REGION = 96, TOWER_R = 5, TOWER_STEPS = 12, TOWER_FLOOR = 13, TOWER_TOP = 22, TOWER_MAX_H = 25;
const towerCache = new Map();
const TOWER_SIDE = [[3, -2], [3, -1], [3, 0], [3, 1], [3, 2], [2, 2]];     // one side of the stair ring, then the corner
// The 24 cells of the stair ring in walking order (each one touches the next): the side, then turn a quarter.
export const TOWER_RING = [];
for (let q = 0; q < 4; q++) {
  for (const [a, b] of TOWER_SIDE) { let x = a, z = b; for (let i = 0; i < q; i++) [x, z] = [-z, x]; TOWER_RING.push([x, z]); }
}
const towerStep = new Map(TOWER_RING.slice(0, TOWER_STEPS).map(([a, b], k) => [`${a},${b}`, k]));

function towerSite(x, z) {
  const h = columnInfo(x, z).h;
  const minH = TYPE === 'flat' ? 0 : SEA + 2;
  if (h < minH || h > TOWER_MAX_H) return null;
  for (let dx = -TOWER_R; dx <= TOWER_R; dx += 2) for (let dz = -TOWER_R; dz <= TOWER_R; dz += 2) {
    const g = columnInfo(x + dx, z + dz).h;
    if (Math.abs(g - h) > 1 || (TYPE !== 'flat' && g < SEA + 1)) return null;
  }
  return h;
}

function wizardTowerIn(rx, rz) {
  const k = ckey(rx, rz);
  if (towerCache.has(k)) return towerCache.get(k);
  let found = null;
  if (hash2(rx, rz, SEED + 710) < 0.5) {
    for (let t = 0; t < 10 && !found; t++) {
      const x = rx * TOWER_REGION + 12 + Math.floor(hash2(rx, rz, SEED + 713 + t * 7) * (TOWER_REGION - 24));
      const z = rz * TOWER_REGION + 12 + Math.floor(hash2(rx, rz, SEED + 714 + t * 7) * (TOWER_REGION - 24));
      const h = towerSite(x, z);
      if (h !== null) found = { x, z, h };
    }
  }
  towerCache.set(k, found);
  return found;
}

// Where the chest stands and where the door is (for tests and /locate).
export const towerChestSpot = t => ({ x: t.x, y: t.h + TOWER_FLOOR + 1, z: t.z });
export const towerDoorSpot = t => ({ x: t.x - 5, y: t.h + 1, z: t.z });

// The block at (dx, y, dz) from the tower's middle, or -1 to leave the world as it is.
function towerBlock(t, dx, y, dz) {
  const dy = y - t.h, ax = Math.abs(dx), az = Math.abs(dz), c = Math.max(ax, az);
  const wall = c <= 4 && !(ax === 4 && az === 4);               // the round-ish outline
  const inside = c <= 3 && !(ax === 3 && az === 3);              // room within the wall (corners stay solid)
  if (dy < 0) return wall ? B.STONE_BRICKS : -1;
  if (dy === 0) return wall ? B.STONE_BRICKS : -1;
  if (dy > TOWER_TOP) return -1;
  if (dy >= TOWER_FLOOR + 4) {                                  // the purple roof, one smaller ring per layer
    const j = dy - (TOWER_FLOOR + 4);
    if (c > 5 - j) return B.AIR;
    return j === 0 && ax === 2 && az === 2 ? B.GLOWSTONE : B.PURPLE_ROOF;
  }
  if (c > 4 || !wall) return B.AIR;
  if (!inside) return towerWallBlock(t, dx, dy, dz, y);
  if (dy <= TOWER_FLOOR - 1) {                                   // the climb: stairs round a bookshelf pillar
    if (ax <= 1 && az <= 1) return B.BOOKSHELF;
    const k = towerStep.get(`${dx},${dz}`);
    return k !== undefined && dy <= k + 1 ? B.STONE_BRICKS : B.AIR;
  }
  if (dy === TOWER_FLOOR) return towerStep.has(`${dx},${dz}`) ? B.AIR : B.STONE_BRICKS;   // top floor, open over the stairs
  if (dy === TOWER_FLOOR + 1 && dx === 0 && dz === 0) return B.WIZARD_CHEST;
  if (dy <= TOWER_FLOOR + 2 && ((dx === -3 && dz >= -2 && dz <= 1) || (dz === -3 && ax <= 1))) return B.BOOKSHELF;
  return B.AIR;
}

// Wall cells: stone bricks with a few cobblestones, the door gap in the west and slit windows.
function towerWallBlock(t, dx, dy, dz, y) {
  if (dx === -4 && dz === 0 && dy <= 2) return B.AIR;
  const slit = (dy === 6 || dy === 7 || dy === TOWER_FLOOR + 2 || dy === TOWER_FLOOR + 3) && ((dz === 0 && dx === 4) || (dx === 0 && Math.abs(dz) === 4));
  if (slit) return B.AIR;
  return hash3(t.x + dx, y, t.z + dz, SEED + 712) < 0.12 ? B.COBBLE : B.STONE_BRICKS;
}

function placeWizardTowers(x0, z0, put) {
  const pad = TOWER_R + 1;
  for (let rz = Math.floor((z0 - pad) / TOWER_REGION); rz <= Math.floor((z0 + CHUNK + pad) / TOWER_REGION); rz++) {
    for (let rx = Math.floor((x0 - pad) / TOWER_REGION); rx <= Math.floor((x0 + CHUNK + pad) / TOWER_REGION); rx++) {
      const t = wizardTowerIn(rx, rz);
      if (t) placeTower(t, x0, z0, put);
    }
  }
}

function placeTower(t, x0, z0, put) {
  for (let z = Math.max(z0, t.z - TOWER_R); z < Math.min(z0 + CHUNK, t.z + TOWER_R + 1); z++) {
    for (let x = Math.max(x0, t.x - TOWER_R); x < Math.min(x0 + CHUNK, t.x + TOWER_R + 1); x++) {
      const dx = x - t.x, dz = z - t.z;
      for (let y = columnInfo(x, z).h + 1; y < t.h; y++) {                          // foundation on low ground
        const id = towerBlock(t, dx, y, dz);
        if (id !== -1) put(x, y, z, id);
      }
      for (let y = t.h; y <= t.h + TOWER_TOP; y++) {
        const id = towerBlock(t, dx, y, dz);
        if (id !== -1) put(x, y, z, id);
      }
    }
  }
}

// The nearest wizard tower to x, z, looking a few areas out. null if there is none.
export function findWizardTower(x, z) {
  let best = null, bd = Infinity;
  const rx0 = Math.floor(x / TOWER_REGION), rz0 = Math.floor(z / TOWER_REGION);
  for (let ring = 0; ring <= 6 && !best; ring++) {
    for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
      if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring || !STRUCTURES) continue;
      const t = wizardTowerIn(rx, rz);
      const d = t ? Math.hypot(t.x - x, t.z - z) : Infinity;
      if (d < bd) { bd = d; best = t; }
    }
  }
  return best && { x: best.x, y: best.h + 1, z: best.z, h: best.h };
}

// ---------- boss lairs (overworld) ----------
// Kraken's Lair: a round crater in a deep ocean floor, with 8 dark prismarine pillars and a Lair Chest.
// Hydra Lair: a mossy brick ring on flat forest or jungle ground, with a Hydra Altar and a Lair Chest.
// Each is at most one per area and always in the same place for a seed.
const KRAKEN_REGION = 128, KRAKEN_R = 9, KRAKEN_FLOOR = 11, KRAKEN_PILLAR = 7;
const HYDRA_REGION = 160, HYDRA_R = 6;
const KRAKEN_PILLARS = [[6, 0], [-6, 0], [0, 6], [0, -6], [4, 4], [4, -4], [-4, 4], [-4, -4]];
const lairCache = new Map();

// Try a few spots in an area; the first one `siteOf` likes wins. `chance` is how many areas have one.
function lairIn(kind, region, chance, edge, rx, rz, siteOf, salt) {
  const k = `${kind}:${ckey(rx, rz)}`;
  if (lairCache.has(k)) return lairCache.get(k);
  let found = null;
  if (hash2(rx, rz, SEED + salt) < chance) {
    for (let t = 0; t < 10 && !found; t++) {
      const x = rx * region + edge + Math.floor(hash2(rx, rz, SEED + salt + 1 + t * 7) * (region - 2 * edge));
      const z = rz * region + edge + Math.floor(hash2(rx, rz, SEED + salt + 2 + t * 7) * (region - 2 * edge));
      const y = siteOf(x, z);
      if (y !== null) found = { x, z, y };
    }
  }
  lairCache.set(k, found);
  return found;
}

// Deep ocean all round (the floor is 15 to 18 there, so there is room for a crater).
function krakenSite(x, z) {
  const c = columnInfo(x, z);
  if (TYPE === 'flat' || c.biome !== BIOME.OCEAN || c.h > SEA - 2) return null;
  for (let dx = -KRAKEN_R; dx <= KRAKEN_R; dx += 3) for (let dz = -KRAKEN_R; dz <= KRAKEN_R; dz += 3) {
    if (columnInfo(x + dx, z + dz).h > SEA - 1) return null;
  }
  return KRAKEN_FLOOR + 1;                                       // the chest's height
}
const krakenLairIn = (rx, rz) => lairIn('kraken', KRAKEN_REGION, 0.7, 16, rx, rz, krakenSite, 140);

// Dry, fairly flat forest or jungle ground. y is the altar's height (one above the floor).
function hydraSite(x, z) {
  const c = columnInfo(x, z);
  if (TYPE === 'flat' || (c.biome !== BIOME.FOREST && c.biome !== BIOME.JUNGLE) || c.h < SEA + 2 || c.h > H - 12) return null;
  for (let dx = -HYDRA_R; dx <= HYDRA_R; dx += 2) for (let dz = -HYDRA_R; dz <= HYDRA_R; dz += 2) {
    const g = columnInfo(x + dx, z + dz).h;
    if (Math.abs(g - c.h) > 2 || g < SEA + 1) return null;
  }
  return c.h + 1;
}
const hydraLairIn = (rx, rz) => lairIn('hydra', HYDRA_REGION, 0.8, 16, rx, rz, hydraSite, 150);

// Call fn for every lair of one kind that could touch the chunk at x0, z0.
function eachLairNear(lairInFn, region, pad, x0, z0, fn) {
  for (let rz = Math.floor((z0 - pad) / region); rz <= Math.floor((z0 + CHUNK + pad) / region); rz++) {
    for (let rx = Math.floor((x0 - pad) / region); rx <= Math.floor((x0 + CHUNK + pad) / region); rx++) {
      const l = lairInFn(rx, rz);
      if (l) fn(l);
    }
  }
}

// The Mermaid Kingdom (see creaturelogic.js): a sunken coral city in the deep ocean. Deep water all round, at most one
// in each 192 x 192 area, and only in some areas.
function kingdomSite(x, z) {
  const c = columnInfo(x, z);
  if (TYPE === 'flat' || c.biome !== BIOME.OCEAN || c.h > SEA - 3) return null;
  for (let dx = -KINGDOM.R; dx <= KINGDOM.R; dx += 4) for (let dz = -KINGDOM.R; dz <= KINGDOM.R; dz += 4) {
    if (columnInfo(x + dx, z + dz).h > SEA - 2) return null;
  }
  return KINGDOM.FLOOR + 1;
}
const kingdomIn = (rx, rz) => lairIn('mermaid', KINGDOM.REGION, KINGDOM.CHANCE, 24, rx, rz, kingdomSite, 160);

function placeMermaidKingdom(l, put) {
  const R = KINGDOM.R, F = KINGDOM.FLOOR;
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    if (dx * dx + dz * dz > R * R) continue;
    const x = l.x + dx, z = l.z + dz, ground = columnInfo(x, z).h;
    for (let y = F + 1; y <= ground; y++) put(x, y, z, B.WATER);                // dig the bowl
    for (let y = ground + 1; y < F; y++) put(x, y, z, B.SAND);                  // or fill low ground up to the floor
    const roll = salt => hash3(x, F, z, SEED + 9200 + salt);
    for (let h = 0; h <= 8; h++) {
      const id = kingdomBlock(dx, dz, h, roll);
      if (id !== -1) put(x, F + h, z, id);
    }
  }
}

function placeBossLairs(x0, z0, put) {
  eachLairNear(kingdomIn, KINGDOM.REGION, KINGDOM.R + 1, x0, z0, l => placeMermaidKingdom(l, put));
  eachLairNear(krakenLairIn, KRAKEN_REGION, KRAKEN_R + 1, x0, z0, l => placeKrakenLair(l, put));
  eachLairNear(hydraLairIn, HYDRA_REGION, HYDRA_R + 1, x0, z0, l => placeHydraLair(l, put));
}

function placeKrakenLair(l, put) {
  for (let dx = -KRAKEN_R; dx <= KRAKEN_R; dx++) for (let dz = -KRAKEN_R; dz <= KRAKEN_R; dz++) {
    const d2 = dx * dx + dz * dz;
    if (d2 > KRAKEN_R * KRAKEN_R) continue;
    const x = l.x + dx, z = l.z + dz, ground = columnInfo(x, z).h;
    for (let y = KRAKEN_FLOOR + 1; y <= ground; y++) put(x, y, z, B.WATER);       // dig the crater
    if (d2 > (KRAKEN_R - 1) * (KRAKEN_R - 1)) continue;
    for (let y = Math.min(ground + 1, KRAKEN_FLOOR); y <= KRAKEN_FLOOR; y++) put(x, y, z, B.PRISMARINE);
  }
  for (const [dx, dz] of KRAKEN_PILLARS) {
    for (let i = 1; i <= KRAKEN_PILLAR; i++) put(l.x + dx, KRAKEN_FLOOR + i, l.z + dz, B.PRISMARINE);
    put(l.x + dx, KRAKEN_FLOOR + KRAKEN_PILLAR + 1, l.z + dz, B.GLOWSTONE);        // lit tops, to find it from above
  }
  put(l.x, l.y, l.z, B.LAIR_CHEST);
}

function placeHydraLair(l, put) {
  const floor = l.y - 1;
  for (let dx = -HYDRA_R; dx <= HYDRA_R; dx++) for (let dz = -HYDRA_R; dz <= HYDRA_R; dz++) {
    if (dx * dx + dz * dz > HYDRA_R * HYDRA_R) continue;
    const x = l.x + dx, z = l.z + dz, ground = columnInfo(x, z).h;
    for (let y = ground + 1; y < floor; y++) put(x, y, z, B.DIRT);                // build up low ground
    put(x, floor, z, B.MOSSY_BRICKS);
    for (let y = floor + 1; y <= floor + 7; y++) put(x, y, z, B.AIR);             // clear trees and hills
  }
  // a broken ring: tall posts and low stumps
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const x = l.x + Math.round(5 * Math.cos(a)), z = l.z + Math.round(5 * Math.sin(a));
    for (let y = 1; y <= (i % 2 === 0 ? 3 : 1); y++) put(x, floor + y, z, B.MOSSY_BRICKS);
  }
  put(l.x, l.y, l.z, B.HYDRA_ALTAR);
  put(l.x + 2, l.y, l.z, B.LAIR_CHEST);
}

function nearestLair(lairInFn, region, x, z) {
  let best = null, bd = Infinity;
  const rx0 = Math.floor(x / region), rz0 = Math.floor(z / region);
  for (let ring = 0; ring <= 8 && !best; ring++) {
    for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
      if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring || !STRUCTURES) continue;
      const l = lairInFn(rx, rz);
      const d = l ? Math.hypot(l.x - x, l.z - z) : Infinity;
      if (d < bd) { bd = d; best = l; }
    }
  }
  return best && { x: best.x, y: best.y, z: best.z };
}
// Any lair of this kind whose middle is within r blocks (sideways) of x, z.
function lairWithin(lairInFn, region, x, z, r) {
  const l = STRUCTURES && nearestLair(lairInFn, region, x, z);
  return l && Math.hypot(l.x - x, l.z - z) <= r ? l : null;
}
export const findKrakenLair = (x, z) => nearestLair(krakenLairIn, KRAKEN_REGION, x, z);
export const findHydraLair = (x, z) => nearestLair(hydraLairIn, HYDRA_REGION, x, z);
export const krakenLairWithin = (x, z, r) => lairWithin(krakenLairIn, KRAKEN_REGION, x, z, r);
export const findMermaidKingdom = (x, z) => nearestLair(kingdomIn, KINGDOM.REGION, x, z);
export const mermaidKingdomWithin = (x, z, r) => lairWithin(kingdomIn, KINGDOM.REGION, x, z, r);

// ---------- strongholds (overworld) ----------
// One candidate in each 256 x 256 area and most areas have one. Deep underground (floor at y=7): a 13 x 13
// portal room with 12 End Portal Frames round a 3 x 3 hole over lava, a stone brick corridor, and a hall
// with a spiral stair up to the surface (the same walk-in shaft the ancient cities use).
const STRONG_REGION = 256, STRONG_FLOOR = 7, STRONG_ROOM = 6, STRONG_SHAFT = 22, STRONG_HALL = 5;
const strongCache = new Map();
// The 12 frame cells round the 3 x 3 hole, as [dx, dz]: a 5 x 5 ring without its corners.
export const FRAME_RING = [];
for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
  if (Math.max(Math.abs(dx), Math.abs(dz)) === 2 && !(Math.abs(dx) === 2 && Math.abs(dz) === 2)) FRAME_RING.push([dx, dz]);
}

// Is there rock above the room, the hall and the corridor between them (not an ocean floor)?
function rockAbove(x, z, side) {
  const mid = [x + side[0] * STRONG_SHAFT / 2, z + side[1] * STRONG_SHAFT / 2];
  const spots = [[x, z], [x - 6, z - 6], [x + 6, z + 6], [x - 6, z + 6], [x + 6, z - 6], mid];
  return spots.every(([px, pz]) => columnInfo(px, pz).h >= 18);
}

function strongholdIn(rx, rz) {
  const k = ckey(rx, rz);
  if (strongCache.has(k)) return strongCache.get(k);
  let found = null;
  if (TYPE !== 'flat' && hash2(rx, rz, SEED + 100) < 0.9) {
    for (let t = 0; t < 12 && !found; t++) {          // a few tries, so most areas that want one get one
      const x = rx * STRONG_REGION + 40 + Math.floor(hash2(rx, rz, SEED + 101 + t * 7) * (STRONG_REGION - 80));
      const z = rz * STRONG_REGION + 40 + Math.floor(hash2(rx, rz, SEED + 102 + t * 7) * (STRONG_REGION - 80));
      const start = Math.floor(hash2(rx, rz + t, SEED + 103) * 4);
      for (let i = 0; i < 4 && !found; i++) {
        const side = SIDES[(start + i) % 4];
        const shaft = rockAbove(x, z, side) && shaftSpot(x, z, side, STRONG_SHAFT);
        if (shaft) found = { x, z, shaft };
      }
    }
  }
  strongCache.set(k, found);
  return found;
}

// Every stronghold whose area could reach x, z (within `pad` blocks).
function strongholdsNear(x, z, pad) {
  const out = [];
  if (!STRUCTURES) return out;
  const r = STRONG_SHAFT + 8 + pad;
  for (let rz = Math.floor((z - r) / STRONG_REGION); rz <= Math.floor((z + r) / STRONG_REGION); rz++) {
    for (let rx = Math.floor((x - r) / STRONG_REGION); rx <= Math.floor((x + r) / STRONG_REGION); rx++) {
      const s = strongholdIn(rx, rz);
      if (s) out.push(s);
    }
  }
  return out;
}

// The portal room. dx, dz are from its middle. Gives a block id, or -1 for "not part of the room".
function strongRoom(dx, y, dz, x, z) {
  const e = Math.max(Math.abs(dx), Math.abs(dz)), v = y - STRONG_FLOOR;
  if (e > STRONG_ROOM || v < -2 || v > 6) return -1;
  if (v < 0) return e <= 1 ? B.LAVA : -1;                         // lava under the hole
  if (e === STRONG_ROOM || v === 6) return B.STONE_BRICKS;        // walls and ceiling
  if (v > 0) return B.AIR;
  if (e <= 1) return B.AIR;                                       // the hole
  if (e === 2 && !(Math.abs(dx) === 2 && Math.abs(dz) === 2)) {  // a frame, some already holding an eye
    return hash2(x, z, SEED + 104) < 0.1 ? B.END_PORTAL_FRAME_EYE : B.END_PORTAL_FRAME;
  }
  return B.STONE_BRICKS;
}

// A 3 wide, 4 high corridor. u runs away from the room, v sideways.
function strongCorridor(u, v, y) {
  const h = y - STRONG_FLOOR;
  if (u < STRONG_ROOM || u > STRONG_SHAFT - STRONG_HALL || Math.abs(v) > 2 || h < 0 || h > 5) return -1;
  return Math.abs(v) === 2 || h === 0 || h === 5 ? B.STONE_BRICKS : B.AIR;
}

// The hall at the foot of the shaft: 9 x 9 inside, 5 high.
function strongHall(u, v, y) {
  const e = Math.max(Math.abs(u - STRONG_SHAFT), Math.abs(v)), h = y - STRONG_FLOOR;
  if (e > STRONG_HALL || h < 0 || h > 6) return -1;
  return e === STRONG_HALL || h === 0 || h === 6 ? B.STONE_BRICKS : B.AIR;
}

// The spiral stair up to the surface: a pillar in the middle and a step every block of height round it.
function strongShaft(s, ru, v, y) {
  if (Math.abs(ru) > 1 || Math.abs(v) > 1 || y < STRONG_FLOOR || y > s.shaft.h + 8) return -1;
  if (ru === 0 && v === 0) return y <= s.shaft.h ? B.STONE_BRICKS : B.AIR;
  if (y === STRONG_FLOOR) return B.STONE_BRICKS;
  const k = SHAFT_RING.findIndex(p => p[0] === v && p[1] === ru), step = y - STRONG_FLOOR;
  return step <= s.shaft.h - STRONG_FLOOR && step % 8 === k ? B.STONE_BRICKS : B.AIR;
}

// What block (or -1 for "leave it") the stronghold puts at offset dx, dz from its room's middle and height y.
function strongBlock(s, dx, y, dz, x, z) {
  const side = s.shaft.side;
  const u = dx * side[0] + dz * side[1], v = dx * side[1] + dz * side[0];
  const shaft = strongShaft(s, u - STRONG_SHAFT, v, y);
  if (shaft !== -1) return shaft;
  const room = strongRoom(dx, y, dz, x, z);
  if (room !== -1 && room !== B.STONE_BRICKS && room !== B.AIR) return room;     // frames and lava win
  const parts = [room, strongCorridor(u, v, y), strongHall(u, v, y)];
  if (parts.includes(B.AIR)) return B.AIR;                                       // doors: air beats walls
  return parts.find(p => p !== -1) ?? -1;
}

function placeStrongholds(x0, z0, put) {
  const r = STRONG_SHAFT + 8;
  for (const s of strongholdsNear(x0 + CHUNK / 2, z0 + CHUNK / 2, CHUNK)) {
    for (let z = Math.max(z0, s.z - r); z < Math.min(z0 + CHUNK, s.z + r + 1); z++) {
      for (let x = Math.max(x0, s.x - r); x < Math.min(x0 + CHUNK, s.x + r + 1); x++) {
        for (let y = STRONG_FLOOR - 2; y < H; y++) {
          const id = strongBlock(s, x - s.x, y, z - s.z, x, z);
          if (id !== -1) put(x, y, z, id);
        }
      }
    }
  }
}

// The nearest stronghold to x, z, looking a few areas out. null if there is none.
// Gives the middle of its portal room, and where the stair comes out on the surface.
export function findStronghold(x, z) {
  let best = null, bd = Infinity;
  const rx0 = Math.floor(x / STRONG_REGION), rz0 = Math.floor(z / STRONG_REGION);
  for (let ring = 0; ring <= 6 && !best; ring++) {
    for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
      if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring || !STRUCTURES) continue;
      const s = strongholdIn(rx, rz);
      const d = s ? Math.hypot(s.x - x, s.z - z) : Infinity;
      if (d < bd) { bd = d; best = s; }
    }
  }
  return best && { x: best.x, y: STRONG_FLOOR + 1, z: best.z, entrance: { x: best.shaft.sx, y: best.shaft.h + 1, z: best.shaft.sz } };
}

// The 12-frame ring (and its 3 x 3 middle) that the End Portal Frame at x, y, z belongs to, or null.
// `filled` is true when every frame holds an eye. Any ring of 12 frames counts, so a player can build one too.
export function endPortalRing(x, y, z) {
  const isFrame = id => id === B.END_PORTAL_FRAME || id === B.END_PORTAL_FRAME_EYE;
  if (!isFrame(getBlock(x, y, z))) return null;
  for (let cx = x - 2; cx <= x + 2; cx++) for (let cz = z - 2; cz <= z + 2; cz++) {
    let ok = true, eyes = 0;
    for (const [dx, dz] of FRAME_RING) {
      const id = getBlock(cx + dx, y, cz + dz);
      if (!isFrame(id)) { ok = false; break; }
      if (id === B.END_PORTAL_FRAME_EYE) eyes++;
    }
    if (!ok) continue;
    const cells = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) cells.push([cx + dx, y, cz + dz]);
    return { cx, cz, y, eyes, filled: eyes === FRAME_RING.length, cells };
  }
  return null;
}

// ---------- the End ----------
// A void with one big End Stone island, a ring of obsidian pillars (each with a stair on its outer side) and
// a 5 x 5 obsidian platform at the island's edge where you arrive. Nothing grows or spawns except endermen.
export const END_R = 48, END_TOP = 24;
export const END_PLATFORM = { x: 35, z: 0, y: END_TOP };           // middle of the obsidian platform
const PILLAR_R = 22;
let pillarCache = null;

// Distance from the middle with a ragged edge, so the island is not a perfect circle.
const endRadius = (x, z) => Math.hypot(x, z) + (noise2(x / 9, z / 9, SEED + 110) - 0.5) * 5;

// Top and bottom of the island at a column, or null where there is only void.
function endColumn(x, z) {
  const r = endRadius(x, z);
  if (r >= END_R) return null;
  const bump = r > 12 ? Math.floor(noise2(x / 7, z / 7, SEED + 111) * 2) : 0;    // the middle stays flat
  const top = END_TOP + bump - (r > 40 ? Math.floor((r - 40) / 3) : 0);
  return { top, bottom: Math.max(1, top - 3 - Math.floor(13 * Math.sqrt(1 - r / END_R))) };
}

// The 8 pillars: { x, z, h (blocks above the island), top (y of the top block), dir (which way the stair goes) }.
export function endPillars() {
  if (pillarCache) return pillarCache;
  pillarCache = [];
  for (let i = 0; i < 8; i++) {
    const a = (22.5 + 45 * i) * Math.PI / 180;
    const x = Math.round(Math.cos(a) * PILLAR_R), z = Math.round(Math.sin(a) * PILLAR_R);
    const h = 8 + Math.floor(hash2(i, 7, SEED + 120) * 7);
    pillarCache.push({ x, z, h, top: END_TOP + h, dir: Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z)] });
  }
  return pillarCache;
}

// A pillar: obsidian, roughly round, and a 3 wide stair of End Stone up its outer side so it can be climbed.
function placePillar(p, x0, z0, put) {
  if (Math.abs(p.x - x0 - CHUNK / 2) > CHUNK / 2 + 2 + p.h + 3 || Math.abs(p.z - z0 - CHUNK / 2) > CHUNK / 2 + 2 + p.h + 3) return;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    if (dx * dx + dz * dz > 6) continue;
    for (let y = END_TOP - 2; y <= p.top; y++) put(p.x + dx, y, p.z + dz, B.OBSIDIAN);
  }
  for (let k = 1; k < p.h; k++) {
    const d = 2 + (p.h - k);                                         // step k is d blocks out, k high
    for (let w = -1; w <= 1; w++) {
      put(p.x + p.dir[0] * d + p.dir[1] * w, END_TOP + k, p.z + p.dir[1] * d + p.dir[0] * w, B.END_STONE);
    }
  }
}

// The obsidian platform you arrive on, with room to stand.
function placePlatform(x0, z0, put) {
  const q = END_PLATFORM;
  if (q.x + 3 < x0 || q.x - 2 >= x0 + CHUNK || q.z + 3 < z0 || q.z - 2 >= z0 + CHUNK) return;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    put(q.x + dx, q.y, q.z + dz, B.OBSIDIAN);
    for (let dy = 1; dy <= 3; dy++) put(q.x + dx, q.y + dy, q.z + dz, B.AIR);
  }
}

function fillEnd(c, x0, z0, put) {
  for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const x = x0 + lx, z = z0 + lz;
    const col = endColumn(x, z);
    if (col) for (let y = col.bottom; y <= col.top; y++) put(x, y, z, B.END_STONE);
  }
  for (const p of endPillars()) placePillar(p, x0, z0, put);
  placePlatform(x0, z0, put);
  fillOuterEnd(SEED, x0, z0, CHUNK, put);                // outer islands, chorus plants, End Cities and ships (endgen.js)
}

// ---------- the End Gateway and the outer End (endgen.js) ----------
// After the dragon is beaten a gateway stands near the island's edge (west side). It leads to the nearest outer island,
// which has a gateway back. Returns the [x, y, z, id] changes it made (none when it is already there).
export function endGatewayY() { return endColumn(GATEWAY_BACK.x, GATEWAY_BACK.z).top; }
export function buildEndGateway() {
  const placed = [];
  for (const [x, y, z, id] of gatewayBlocks(GATEWAY_BACK.x, endGatewayY(), GATEWAY_BACK.z)) {
    if (getBlock(x, y, z) !== id) { setBlock(x, y, z, id); placed.push([x, y, z, id]); }
  }
  return placed;
}
// Where you stand after the gateway: beside the outer island's gateway, or beside the main island's one.
export const endOuterSpot = () => landingSpot(SEED);
export const endMainSpot = () => ({ x: GATEWAY_BACK.x + 3.5, y: endGatewayY() + 1, z: GATEWAY_BACK.z + 0.5 });
// The outer gateway's position, so a world that lost it (an edit) can be built again.
export const endOuterGateway = () => landingGateway(SEED);
// End Cities around a spot, nearest first: [{ x, y, z, chests, shulkers, ship, d }].
export const endCitiesNear = (x, z, cells) => findCities(SEED, x, z, cells);
export const findEndCity = (x, z) => findCities(SEED, x, z, 8)[0] || null;

// The exit portal for when the dragon is beaten: a bedrock fountain in the middle of the island with End
// Portal blocks round a bedrock pillar, and the Dragon Egg on top. Returns the [x, y, z, id] changes it made.
export function buildEndExit() {
  const placed = [], T = END_TOP;
  const set = (x, y, z, id) => { if (getBlock(x, y, z) !== id) { setBlock(x, y, z, id); placed.push([x, y, z, id]); } };
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    if (dx * dx + dz * dz > 10) continue;
    const inner = Math.abs(dx) <= 1 && Math.abs(dz) <= 1;
    set(dx, T + 1, dz, inner ? B.END_PORTAL : B.BEDROCK);
    for (let dy = 2; dy <= 5; dy++) set(dx, T + dy, dz, B.AIR);
  }
  for (let y = T + 1; y <= T + 3; y++) set(0, y, 0, B.BEDROCK);
  set(0, T + 4, 0, B.DRAGON_EGG);
  return placed;
}

// ---------- the Nether ----------
const NETHER_LAVA = 12;                        // lava fills the caves up to this height

// Is this spot rock? Caves come from 3D noise; the floor and ceiling are pushed towards rock.
function netherSolid(x, y, z) {
  const edge = Math.min(y, H - 1 - y);
  const d = 0.62 * noise3(x / 14, y / 9, z / 14, SEED + 80) + 0.38 * noise3(x / 6, y / 5, z / 6, SEED + 81);
  return d + Math.max(0, 5 - edge) * 0.09 > 0.52;
}

// Bedrock on the very bottom and top, with a few loose bits just inside.
function isNetherBedrock(x, y, z) {
  if (y === 0 || y === H - 1) return true;
  return (y === 1 || y === H - 2) && hash3(x, y, z, SEED + 85) < 0.3;
}

// Ancient Debris: very rare, only low down (y 4 to 20), buried in the rock.
function debrisAt(x, y, z) {
  return y >= 4 && y <= 20 && hash3(x, y, z, SEED + 86) < 0.0007;
}

function fillNether(c, x0, z0, put) {
  for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const x = x0 + lx, z = z0 + lz;
    for (let y = 0; y < H; y++) {
      let id = B.AIR;
      if (isNetherBedrock(x, y, z)) id = B.BEDROCK;
      else if (netherSolid(x, y, z)) id = hash3(x, y, z, SEED + 84) < 0.009 ? B.NETHER_QUARTZ_ORE : debrisAt(x, y, z) ? B.ANCIENT_DEBRIS : B.NETHERRACK;
      else if (y <= NETHER_LAVA) id = B.LAVA;
      put(x, y, z, id);
    }
  }
  netherSurface(c, x0, z0);
  placeFungi(x0, z0, put);
  if (STRUCTURES) placeFortresses(x0, z0, put);
  if (STRUCTURES) placeBastions(NETHER_ENV, x0, z0, CHUNK, put, H);     // bastion remnants (mcplacesnether.js)
  placeVoidNether(SEED, x0, z0, CHUNK, put, B.NETHERRACK);              // the world's one Void Block, buried in netherrack
}

// Has the Nether's Void Block been taken? (Void Compass, voidgame.js.) Only looks at the player's edits.
export function voidBlockMined() {
  const s = voidSpot(SEED), m = editsByDim.nether.get(ckey(s.cx, s.cz)), id = m && m.get(`${s.x},${s.y},${s.z}`);
  return id !== undefined && id !== B.VOID_BLOCK;
}

// What the Nether biome code (mcplacesnether.js) may use from here.
const NETHER_ENV = {
  get seed() { return SEED; }, noise2, hash2, hash3,
  fortressNear: (x, z, r) => fortressesNear(x, z, r + 30).some(f => Math.max(Math.abs(f.x - x), Math.abs(f.z - z)) < r),
};
const netherBiome = (x, z) => netherBiomeAt(NETHER_ENV, BIOME, x, z);
// The height of the floor of a cave at x, z (a rock block with air above it, above the lava), or -1. Looks from y = 30 down.
function netherFloorY(x, z) {
  for (let y = 30; y > NETHER_LAVA; y--) if (netherSolid(x, y, z) && !netherSolid(x, y + 1, z)) return y;
  return -1;
}

// Giant fungi grow on the nylium floors of the crimson and warped forests. Trees from the next chunk over are drawn too.
function placeFungi(x0, z0, put) {
  const soft = (x, y, z, id) => put(x, y, z, id, true);
  for (let z = z0 - 3; z < z0 + CHUNK + 3; z++) for (let x = x0 - 3; x < x0 + CHUNK + 3; x++) {
    if (hash2(x, z, SEED + 208) >= 0.012) continue;
    const biome = netherBiome(x, z);
    if (biome !== BIOME.CRIMSON && biome !== BIOME.WARPED) continue;
    const y = netherFloorY(x, z);
    if (y < 0) continue;
    let room = true;
    for (let k = 1; k <= 9 && room; k++) room = !netherSolid(x, y + k, z);
    if (room) fungus(NETHER_ENV, biome === BIOME.CRIMSON ? 'crimson' : 'warped', x, y, z, soft);
  }
}

// The nearest Nether biome of this kind to x, z (Nether coordinates), looking in rings out to maxR. null if none.
export function findNetherBiome(x, z, biome, maxR = 1200) {
  for (let ring = 0; ring * 16 <= maxR; ring++) {
    const rad = ring * 16;
    for (let dz = -rad; dz <= rad; dz += 16) for (let dx = -rad; dx <= rad; dx += 16) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad || netherBiome(x + dx, z + dz) !== biome) continue;
      for (let ox = 0; ox < 16; ox += 4) for (let oz = 0; oz < 16; oz += 4) {     // a floor to stand on, in this biome
        const px = x + dx + ox, pz = z + dz + oz, y = netherFloorY(px, pz);
        if (y > 0 && netherBiome(px, pz) === biome) return { x: px, y: y + 1, z: pz };
      }
    }
  }
  return null;
}
export const findNetherBastion = (x, z) => (STRUCTURES ? findBastion(NETHER_ENV, x, z) : null);
export const netherBastionWithin = (x, z, r) => (STRUCTURES ? bastionWithin(NETHER_ENV, x, z, r) : null);

// Soul sand on floors in patches, and glowstone hanging from the roofs of caves.
function netherSurface(c, x0, z0) {
  for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const x = x0 + lx, z = z0 + lz;
    const biome = netherBiome(x, z);
    c.biome[lx + lz * CHUNK] = biome;
    const sandy = noise2(x / 7, z / 7, SEED + 82) > 0.6 && (biome === BIOME.NETHER_WASTES || biome === BIOME.SOUL_VALLEY);
    for (let y = 2; y < H - 2; y++) {
      const i = lidx(lx, y, lz);
      if (c.data[i] !== B.NETHERRACK) continue;
      const floor = y > NETHER_LAVA && c.data[lidx(lx, y + 1, lz)] === B.AIR ? netherFloorBlock(NETHER_ENV, BIOME, biome, x, y, z) : null;
      if (floor !== null) {
        c.data[i] = floor;
        if (biome === BIOME.BASALT_DELTAS) for (let k = 1, n = basaltPillarAt(NETHER_ENV, x, y, z); k <= n && y + k < H - 2; k++) if (c.data[lidx(lx, y + k, lz)] === B.AIR) c.data[lidx(lx, y + k, lz)] = B.BASALT;
        continue;
      }
      if (sandy && y < 28 && c.data[lidx(lx, y + 1, lz)] === B.AIR) c.data[i] = B.SOUL_SAND;
      else if (y > 24 && c.data[lidx(lx, y - 1, lz)] === B.AIR && noise3(x / 3.2, y / 3.2, z / 3.2, SEED + 83) > 0.78) c.data[i] = B.GLOWSTONE;
    }
  }
}

// ---------- nether fortresses ----------
// At most one in each 96 x 96 area: a hall in the middle with four arms. The inner part of each arm is a
// roofed corridor and the outer part is an open bridge, held up by pillars. Chests sit in the hall.
const FORT_REGION = 96, FORT_ARM = 24, FORT_CORRIDOR = 14, FORT_HALL = 5;
const fortCache = new Map();

function fortressIn(rx, rz) {
  const k = ckey(rx, rz);
  if (fortCache.has(k)) return fortCache.get(k);
  let f = null;
  if (hash2(rx, rz, SEED + 90) < 0.6) {
    f = {
      x: rx * FORT_REGION + 30 + Math.floor(hash2(rx, rz, SEED + 91) * (FORT_REGION - 60)),
      z: rz * FORT_REGION + 30 + Math.floor(hash2(rx, rz, SEED + 92) * (FORT_REGION - 60)),
      fy: 20 + Math.floor(hash2(rx, rz, SEED + 93) * 8),
    };
    const q = Math.floor(hash2(rx, rz, SEED + 94) * 4);
    f.chest2 = [q & 1 ? 3 : -3, q & 2 ? 3 : -3];
  }
  fortCache.set(k, f);
  return f;
}

// What block (or -1 for "leave it") the fortress puts at offset dx, dz from its middle and height y.
function fortressBlock(f, dx, y, dz) {
  const ax = Math.abs(dx), az = Math.abs(dz), v = y - f.fy;
  const hall = ax <= FORT_HALL && az <= FORT_HALL;
  const armX = az <= 2 && ax <= FORT_ARM, armZ = ax <= 2 && az <= FORT_ARM;
  if (!hall && !armX && !armZ) return -1;
  const NB = B.NETHER_BRICKS;
  if (v < 0) {                                           // pillars under the floor
    const corner = ax === FORT_HALL && az === FORT_HALL;
    const along = armX ? ax : az, side = armX ? az : ax;
    return corner || (!hall && side === 2 && along % 4 === 0) ? NB : -1;
  }
  if (hall) {
    const wall = ax === FORT_HALL || az === FORT_HALL;
    if (v === 0 || v === 8) return NB;
    if (v > 8) return -1;
    if (!wall) return v === 1 && ((dx === 0 && dz === 0) || (dx === f.chest2[0] && dz === f.chest2[1])) ? B.RUINED_CHEST : B.AIR;
    const door = (ax === FORT_HALL ? az : ax) <= 1 && v >= 1 && v <= 4;     // where an arm comes in
    return door ? B.AIR : NB;
  }
  const along = armX ? ax : az, side = armX ? az : ax;
  if (v === 0) return NB;
  if (along <= FORT_CORRIDOR) {                          // roofed corridor, 3 wide and 4 high
    if (v === 5) return NB;
    if (v > 5) return -1;
    return side === 2 ? NB : B.AIR;
  }
  if (v === 1 && side === 2) return NB;                  // bridge rails
  return v <= 6 ? B.AIR : -1;
}

// Every fortress whose area could reach x, z (within `pad` blocks).
function fortressesNear(x, z, pad) {
  const out = [];
  const r = FORT_ARM + 2 + pad;
  for (let rz = Math.floor((z - r) / FORT_REGION); rz <= Math.floor((z + r) / FORT_REGION); rz++) {
    for (let rx = Math.floor((x - r) / FORT_REGION); rx <= Math.floor((x + r) / FORT_REGION); rx++) {
      const f = fortressIn(rx, rz);
      if (f) out.push(f);
    }
  }
  return out;
}

function placeFortresses(x0, z0, put) {
  for (const f of fortressesNear(x0 + CHUNK / 2, z0 + CHUNK / 2, CHUNK)) {
    for (let z = Math.max(z0, f.z - FORT_ARM - 2); z < Math.min(z0 + CHUNK, f.z + FORT_ARM + 3); z++) {
      for (let x = Math.max(x0, f.x - FORT_ARM - 2); x < Math.min(x0 + CHUNK, f.x + FORT_ARM + 3); x++) {
        for (let y = 1; y < H - 1; y++) {
          const id = fortressBlock(f, x - f.x, y, z - f.z);
          if (id !== -1) put(x, y, z, id);
        }
      }
    }
  }
}

// The nearest fortress to x, z (Nether coordinates), looking a few areas out. null if none.
export function findNetherFortress(x, z) {
  let best = null, bd = Infinity;
  const rx0 = Math.floor(x / FORT_REGION), rz0 = Math.floor(z / FORT_REGION);
  for (let ring = 0; ring <= 6 && !best; ring++) {
    for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
      if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring || !STRUCTURES) continue;
      const f = fortressIn(rx, rz);
      const d = f ? Math.hypot(f.x - x, f.z - z) : Infinity;
      if (d < bd) { bd = d; best = f; }
    }
  }
  return best && { x: best.x, y: best.fy + 1, z: best.z };
}

// The fortress (or null) whose middle is within `r` blocks of x, z. Blazes gather there.
export function netherFortressWithin(x, z, r) {
  if (!STRUCTURES) return null;
  for (const f of fortressesNear(x, z, r)) if (Math.hypot(f.x - x, f.z - z) <= r) return { x: f.x, y: f.fy + 1, z: f.z };
  return null;
}

// ---------- nether portals ----------
// A frame is a rectangle of obsidian around an empty rectangle, 2 x 3 up to 21 x 21 inside, standing in
// the x-y plane (axis 'x') or the z-y plane (axis 'z'). Corners don't matter.
const MIN_PORTAL = [2, 3], MAX_PORTAL = 21;
const NEIGH6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

// Block at in-plane position (u, v) of a plane: for axis 'x' u is x and the plane sits at z = fixed.
const planeBlock = (axis, fixed, u, v) => (axis === 'x' ? getBlock(u, v, fixed) : getBlock(fixed, v, u));
const planeCell = (axis, fixed, u, v) => (axis === 'x' ? [u, v, fixed] : [fixed, v, u]);

// Flood fill the empty cells joined to (u0, v0) in one plane. Gives null when it gets too big.
function floodPlane(axis, fixed, u0, v0) {
  const seen = new Set([`${u0},${v0}`]), stack = [[u0, v0]];
  let minU = u0, maxU = u0, minV = v0, maxV = v0;
  while (stack.length) {
    const [u, v] = stack.pop();
    for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nu = u + du, nv = v + dv, k = `${nu},${nv}`;
      if (seen.has(k) || nv < 1 || nv >= H - 1 || planeBlock(axis, fixed, nu, nv) !== B.AIR) continue;
      seen.add(k);
      minU = Math.min(minU, nu); maxU = Math.max(maxU, nu); minV = Math.min(minV, nv); maxV = Math.max(maxV, nv);
      if (maxU - minU >= MAX_PORTAL || maxV - minV >= MAX_PORTAL) return null;
      stack.push([nu, nv]);
    }
  }
  return { minU, maxU, minV, maxV, count: seen.size };
}

function checkFrame(axis, fixed, r, frameId) {
  const w = r.maxU - r.minU + 1, h = r.maxV - r.minV + 1;
  if (r.count !== w * h || w < MIN_PORTAL[0] || h < MIN_PORTAL[1]) return null;   // must be a full rectangle
  const ob = (u, v) => planeBlock(axis, fixed, u, v) === frameId;
  for (let u = r.minU; u <= r.maxU; u++) if (!ob(u, r.minV - 1) || !ob(u, r.maxV + 1)) return null;
  for (let v = r.minV; v <= r.maxV; v++) if (!ob(r.minU - 1, v) || !ob(r.maxU + 1, v)) return null;
  const cells = [];
  for (let u = r.minU; u <= r.maxU; u++) for (let v = r.minV; v <= r.maxV; v++) cells.push(planeCell(axis, fixed, u, v));
  return { axis, w, h, cells };
}

// The empty inside of a valid obsidian frame that the obsidian block at x, y, z belongs to, or null.
// Returns { axis, w, h, cells: [[x, y, z], ...] }.
export function findPortalFrame(x, y, z, frameId = B.OBSIDIAN) {
  if (getBlock(x, y, z) !== frameId) return null;
  for (const axis of ['x', 'z']) {
    const u = axis === 'x' ? x : z, fixed = axis === 'x' ? z : x;
    for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) {
      if (planeBlock(axis, fixed, u + du, y + dv) !== B.AIR) continue;
      const r = floodPlane(axis, fixed, u + du, y + dv);
      const frame = r && checkFrame(axis, fixed, r, frameId);
      if (frame) return frame;
    }
  }
  return null;
}

// All the portal blocks joined to the ones next to x, y, z. Used when a frame block is broken.
export function portalBlocksNear(x, y, z, portalId = B.NETHER_PORTAL) {
  const out = [], seen = new Set();
  const stack = NEIGH6.map(([dx, dy, dz]) => [x + dx, y + dy, z + dz]);
  while (stack.length && out.length < 1000) {
    const [px, py, pz] = stack.pop(), k = `${px},${py},${pz}`;
    if (seen.has(k) || getBlock(px, py, pz) !== portalId) continue;
    seen.add(k);
    out.push([px, py, pz]);
    for (const [dx, dy, dz] of NEIGH6) stack.push([px + dx, py + dy, pz + dz]);
  }
  return out;
}

// The portal block nearest to x, z within `r` blocks (sideways), at its lowest spot. null if none.
export function findPortalNear(x, z, r, portalId = B.NETHER_PORTAL) {
  let best = null, bd = Infinity;
  for (let px = Math.floor(x) - r; px <= Math.floor(x) + r; px++) for (let pz = Math.floor(z) - r; pz <= Math.floor(z) + r; pz++) {
    const d = Math.hypot(px - x, pz - z);
    if (d >= bd) continue;
    for (let y = 1; y < H - 1; y++) if (getBlock(px, y, pz) === portalId) { best = { x: px, y, z: pz }; bd = d; break; }
  }
  return best;
}

// Build a small obsidian frame with its portal lit, on an obsidian platform whose floor is at height y.
// Clears the space around it. Returns the [x, y, z, id] changes it made, so they can be shared.
// kit: which blocks make the frame, the platform and the portal (the Moon has its own).
export const NETHER_KIT = { frame: B.OBSIDIAN, platform: B.OBSIDIAN, portal: B.NETHER_PORTAL };
export const MOON_KIT = { frame: B.MOON_PORTAL_FRAME, platform: B.MOON_PANEL, portal: B.MOON_PORTAL };
// The Upside-down, Dream and Crystal worlds each have their own frame block, lit with Flint and Steel like the others.
export const UPSIDE_KIT = { frame: B.UPSIDE_FRAME, platform: B.DIRT, portal: B.UPSIDE_PORTAL };
export const DREAM_KIT = { frame: B.DREAM_FRAME, platform: B.DREAM_PINK, portal: B.DREAM_PORTAL };
export const CRYSTAL_KIT = { frame: B.CRYSTAL_FRAME, platform: B.CALCITE, portal: B.CRYSTAL_PORTAL };
export const LONGAGO_KIT = { frame: B.TIME_FRAME, platform: B.GRASS, portal: B.TIME_PORTAL };       // the Time Travel portal (k8blocks.js)
export const BEDROCK_KIT = { frame: B.BEDROCK_FRAME, platform: B.BEDROCK, portal: B.BEDROCK_PORTAL };       // the Bedrock Portal (bedrockblocks.js)
export const PLATFORM_KIT = { frame: B.PLATFORM_FRAME, platform: B.CONCRETE_LIGHT_BLUE, portal: B.PLATFORM_PORTAL };       // the Platform World (platformdim.js)
// The kit of each portal dimension (the Nether is the default).
export const DIM_KITS = { moon: MOON_KIT, upside: UPSIDE_KIT, dream: DREAM_KIT, crystal: CRYSTAL_KIT, longago: LONGAGO_KIT, bedrock: BEDROCK_KIT, platform: PLATFORM_KIT };
// Every frame block and the dimension its portal leads to, and every portal block (for main.js).
export const FRAME_DIMS = new Map(Object.entries(DIM_KITS).map(([dim, k]) => [k.frame, dim]));
export const PORTAL_DIMS = new Map(Object.entries(DIM_KITS).map(([dim, k]) => [k.portal, dim]));
export function buildPortalAt(x, y, z, axis = 'x', kit = NETHER_KIT) {
  const placed = [];
  const set = (px, py, pz, id) => { if (py > 0 && py < H - 1 && getBlock(px, py, pz) !== id) { setBlock(px, py, pz, id); placed.push([px, py, pz, id]); } };
  const at = (u, w) => (axis === 'x' ? [x + u, z + w] : [x + w, z + u]);         // u along the frame, w across it
  for (let u = -2; u <= 3; u++) for (let w = -2; w <= 2; w++) {
    const [px, pz] = at(u, w);
    set(px, y, pz, kit.platform);                                                // platform
    for (let dy = 1; dy <= 5; dy++) set(px, y + dy, pz, B.AIR);                  // room to stand
  }
  for (let v = 0; v <= 4; v++) for (let u = 0; u <= 3; u++) {
    const edge = u === 0 || u === 3 || v === 0 || v === 4;
    if (!edge || (u % 3 === 0 && v % 4 === 0)) continue;                         // no corners
    const [px, pz] = at(u, 0);
    set(px, y + v, pz, kit.frame);
  }
  for (let v = 1; v <= 3; v++) for (let u = 1; u <= 2; u++) { const [px, pz] = at(u, 0); set(px, y + v, pz, kit.portal); }
  return placed;
}

// Is there room to stand at x, y, z (rock underfoot, two air blocks above, no lava)?
export function standableAt(x, y, z) {
  return isSolid(x, y - 1, z) && !isSolid(x, y, z) && !isSolid(x, y + 1, z)
    && getBlock(x, y, z) !== B.LAVA && getBlock(x, y + 1, z) !== B.LAVA;
}

// A spot to stand near x, z inside the Nether, searching outwards. null if the caves there have none.
export function findNetherSpot(x, z) {
  for (let r = 0; r <= 16; r += 2) {
    for (let a = 0; a < (r ? 8 : 1); a++) {
      const px = Math.round(x + Math.cos(a * Math.PI / 4) * r), pz = Math.round(z + Math.sin(a * Math.PI / 4) * r);
      for (let y = 36; y >= 14; y--) if (standableAt(px, y, pz)) return { x: px, y, z: pz };
    }
  }
  return null;
}

// Where a mob can be put: the first floor at or below fromY with room above. The overworld just uses the surface.
export function spawnY(x, z, fromY) {
  if (DIM === 'overworld') return surfaceY(x, z) + 1;
  for (let y = Math.floor(Math.min(fromY, H - 3)); y >= 1; y--) if (standableAt(x, y, z)) return y;      // (whole numbers: fromY is the player's height)
  return fromY;
}

// opts.type: 'default', 'flat' (Superflat), 'amplified' (huge mountains) or 'large' (Large Biomes).
// opts.structures: place Trial Chambers (default true).
export function generateWorld(seed = 1, opts = {}) {
  for (const c of chunks.values()) disposeChunk(c);
  chunks.clear();
  for (const m of Object.values(editsByDim)) m.clear();
  for (const m of Object.values(dataByDim)) m.clear();
  edits = editsByDim.overworld;
  DIM = 'overworld';
  cityCache.clear();
  resetFeatures();
  ruinCache.clear();
  towerCache.clear();
  fortCache.clear();
  clearBastions();
  strongCache.clear();
  places.clear();
  legends.clear();
  myth.clear();
  k5.clear();
  ovPlaces.clear();
  structs.clear();
  lairCache.clear();
  pillarCache = null;
  SEED = seed;
  TYPE = opts.type || 'default';
  SINGLE = Math.max(0, BIOME_NAMES.indexOf(opts.biome));         // (a Single Biome world: the biome's name, e.g. 'Desert')
  STRUCTURES = opts.structures !== false;
}

// Move to another dimension: the loaded chunks are dropped (they come back from that dimension's seed and
// edits). Returns false if there is no such dimension.
export function setDimension(dim) {
  if (!GENERATORS[dim]) return false;
  for (const c of chunks.values()) disposeChunk(c);
  chunks.clear();
  DIM = dim;
  edits = editsByDim[dim];
  return true;
}

export function surfaceY(x, z) {
  x = Math.floor(x); z = Math.floor(z);           // (a mob's position has decimals; the chunk lookup needs whole blocks)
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
    if (y > 0 && y < H && getBlock(x, y, z) !== 0 && !BLASTPROOF.has(getBlock(x, y, z)) && !sturdyAt(x, y, z)) { setBlock(x, y, z, 0); changed = true; }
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
    const id = getBlock(x, y, z);
    // solid blocks stop the ray; so do crops and see-through decorations (signs, ladders...) you can aim at, unless you are inside one
    if (isSolidId(id) || BLOCKS[id].plant || (BLOCKS[id].pick && t > 0)) return { x, y, z, nx, ny, nz, t };
    const def = BLOCKS[id];
    if (def.target) {                                // thin things you can aim at (dust, rails, buttons, pads)
      const top = y + (def.flat || 1), tOut = Math.min(tx, ty, tz);
      const yIn = o.y + d.y * t, yOut = o.y + d.y * tOut;
      if (yIn <= top) return { x, y, z, nx, ny, nz, t };
      if (yOut <= top && d.y < 0) return { x, y, z, nx: 0, ny: 1, nz: 0, t: t + (yIn - top) / -d.y };
    }
    if (tx < ty && tx < tz) { t = tx; tx += dx; x += sx; nx = -sx; ny = 0; nz = 0; }
    else if (ty < tz) { t = ty; ty += dy; y += sy; ny = -sy; nx = 0; nz = 0; }
    else { t = tz; tz += dz; z += sz; nz = -sz; nx = 0; ny = 0; }
  }
  return null;
}

// ---------- physics (shared by player and mobs) ----------
// body: { pos: Vector3, vel: Vector3, half, height, onGround, bumpX, bumpZ }
// ---------- shaped blocks (stairs, slabs, fences, panes, doors...) ----------
// Do two blocks join up (a fence to a fence or a wall, a pane to a pane or glass)?
function joinsTo(shape, id) {
  const def = BLOCKS[id];
  if (!def || id === 0) return false;
  if (def.shape === shape || (shape === 'fence' && def.shape === 'gate')) return true;
  if (shape === 'pane' && (id === B.GLASS || (def.clear && !def.shape))) return true;
  return !def.shape && isOpaqueId(id);
}
// The four neighbours (north, east, south, west) a fence or pane joins.
function joinsAround(x, y, z, shape) {
  return [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dz]) => joinsTo(shape, getBlock(x + dx, y, z + dz)));
}
// The boxes of a shaped block at x, y, z (`collide`: the walking boxes).
export function shapeBoxesAt(x, y, z, id, collide = false) {
  const def = BLOCKS[id];
  const conn = def.shape === 'fence' || def.shape === 'pane' ? joinsAround(x, y, z, def.shape) : undefined;
  return shapeBoxes(def, getData(x, y, z), conn, collide);
}

export function collidesBox(px, py, pz, half, height) {
  const x0 = Math.floor(px - half), x1 = Math.floor(px + half - 1e-4);
  const y0 = Math.floor(py), y1 = Math.floor(py + height - 1e-4);
  const z0 = Math.floor(pz - half), z1 = Math.floor(pz + half - 1e-4);
  // (one block lower too: a fence is 1.5 high, so its boxes reach up into the block above)
  for (let y = y0 - 1; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const id = getBlock(x, y, z);
    if (!isSolidId(id)) continue;
    if (!BLOCKS[id].shape) { if (y >= y0) return true; continue; }
    // stairs, slabs, fences, doors...: only the boxes of the shape block the body
    if (boxesHit(shapeBoxesAt(x, y, z, id, true), x, y, z, px - half, py, pz - half, px + half - 1e-4, py + height - 1e-4, pz + half - 1e-4)) return true;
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
// A crop is 4 upright planes in a # shape. Each is [x0, z0, x1, z1] across the block.
const CROP_PLANES = [[0.25, 0, 0.25, 1], [0.75, 0, 0.75, 1], [0, 0.25, 1, 0.25], [0, 0.75, 1, 0.75]];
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

function addFace(bk, x, y, z, f, id, biome, mul) {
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
  if (seasonName !== 'summer' && (def.tintTop || def.tintAll) && (def.tintAll || f.n[1] === 1)) tint = seasonTint(seasonName, tint, !!def.tintAll);
  const r = ((tint >> 16) & 255) / 255 * f.shade * (mul ? mul[0] : 1);
  const g = ((tint >> 8) & 255) / 255 * f.shade * (mul ? mul[1] : 1);
  const b = (tint & 255) / 255 * f.shade * (mul ? mul[2] : 1);      // enchanted blocks (details `ench`) are a little purple
  for (let i = 0; i < 4; i++) {
    const o = f.c[i];
    bk.pos.push(x + o[0], y + o[1] * (def.flat || 1), z + o[2]);
    bk.nor.push(f.n[0], f.n[1], f.n[2]);
    bk.col.push(r, g, b);
    bk.uv.push(u0 + CORNER_UV[i][0] / ATLAS_GRID, v0 + CORNER_UV[i][1] / ATLAS_GRID);
  }
  bk.ind.push(bk.vi, bk.vi + 1, bk.vi + 2, bk.vi, bk.vi + 2, bk.vi + 3);
  bk.vi += 4;
}

function addCrop(bk, x, y, z, id) {
  const [u0, v0] = tileUV(BLOCKS[id].all);
  for (const [ax, az, bx, bz] of CROP_PLANES) {
    const corners = [[ax, 0, az, 0, 0], [ax, 1, az, 0, 1], [bx, 1, bz, 1, 1], [bx, 0, bz, 1, 0]];
    for (const [cx, cy, cz, du, dv] of corners) {
      bk.pos.push(x + cx, y + cy, z + cz);
      bk.nor.push(0, 1, 0);
      bk.col.push(1, 1, 1);
      bk.uv.push(u0 + du / ATLAS_GRID, v0 + dv / ATLAS_GRID);
    }
    bk.ind.push(bk.vi, bk.vi + 1, bk.vi + 2, bk.vi, bk.vi + 2, bk.vi + 3);
    bk.vi += 4;
  }
}

// Draw the boxes of a shaped block. A face lying on the edge of the block is left out when the block next to it is
// a solid cube. Each face takes its picture from the block's textures, cut to fit the box.
const FACE_UV = [(x, y, z) => [z, y], (x, y, z) => [1 - z, y], (x, y, z) => [x, z], (x, y, z) => [x, 1 - z], (x, y, z) => [1 - x, y], (x, y, z) => [x, y]];
function addShape(bk, x, y, z, id, data) {
  const def = BLOCKS[id];
  const boxes = shapeBoxesAt(x, y, z, id);
  for (const b of boxes) {
    for (let fi = 0; fi < 6; fi++) {
      const f = FACES[fi];
      const axis = fi >> 1, sign = f.n[axis];
      const lo = [b[0], b[1], b[2]], hi = [b[3], b[4], b[5]];
      if ((sign > 0 && hi[axis] >= 1) || (sign < 0 && lo[axis] <= 0)) {
        if (isOpaqueId(getBlock(x + f.n[0], y + f.n[1], z + f.n[2]))) continue;
      }
      let tileName = b[6] || def.all;
      if (!tileName) tileName = f.n[1] === 1 ? def.top : f.n[1] === -1 ? def.bottom : def.side;
      else if (def.alt && data && data.u) tileName = def.alt;
      const [u0, v0] = tileUV(tileName);
      for (let i = 0; i < 4; i++) {
        const o = f.c[i];
        const px = o[0] ? hi[0] : lo[0], py = o[1] ? hi[1] : lo[1], pz = o[2] ? hi[2] : lo[2];
        const [u, v] = FACE_UV[fi](px, py, pz);
        bk.pos.push(x + px, y + py, z + pz);
        bk.nor.push(f.n[0], f.n[1], f.n[2]);
        bk.col.push(f.shade, f.shade, f.shade);
        bk.uv.push(u0 + u / ATLAS_GRID, v0 + v / ATLAS_GRID);
      }
      bk.ind.push(bk.vi, bk.vi + 1, bk.vi + 2, bk.vi, bk.vi + 2, bk.vi + 3);
      bk.vi += 4;
    }
  }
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

// Four meshes per chunk: ordinary lit blocks, water, glowing blocks (lava, glowstone) and the portal.
let scene = null, solidMat = null, waterMat = null, glowMat = null, portalMat = null;
let viewRadius = 5;               // chunks drawn around the player
export function initRender(s, sMat, wMat, gMat, pMat) {
  scene = s; solidMat = sMat; waterMat = wMat; glowMat = gMat || sMat; portalMat = pMat || wMat;
}
export function setViewRadius(r) { viewRadius = r; }

function disposeChunk(c) {
  for (const m of [c.solid, c.water, c.glow, c.portal]) if (m) { m.geometry.dispose(); if (scene) scene.remove(m); }
  c.solid = c.water = c.glow = c.portal = null;
}

// The season (extrasfx.js) tints grass and leaves. Changing it redraws every loaded chunk.
let seasonName = 'summer';
export function setSeasonName(name) {
  if (name === seasonName) return;
  seasonName = name;
  for (const c of chunks.values()) c.dirty = true;
}

// A flat face pressed against the wall behind a ladder (n is the way the ladder faces).
function thinFace(f) {
  return { n: f.n, shade: f.shade, c: f.c.map(o => o.map((v, i) => v - f.n[i] * 0.93)) };
}

// The details of blocks inside one chunk, by chunk index (glow paint, ladder direction).
function chunkDetails(c) {
  const out = new Map();
  for (const [k, v] of dataByDim[DIM]) {
    const [x, y, z] = k.split(',').map(Number);
    if (chunkOf(x) === c.cx && chunkOf(z) === c.cz) out.set(lidx(x - c.cx * CHUNK, y, z - c.cz * CHUNK), v);
  }
  return out;
}

function buildChunk(c) {
  const solid = newBucket(), water = newBucket(), glow = newBucket(), portal = newBucket();
  const x0 = c.cx * CHUNK, z0 = c.cz * CHUNK;
  const details = chunkDetails(c);
  for (let y = 0; y < H; y++) for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const id = c.data[lidx(lx, y, lz)];
    if (!id) continue;
    const x = x0 + lx, z = z0 + lz;
    const biome = c.biome[lx + lz * CHUNK];
    const def = BLOCKS[id];
    if (def.mesh === 'crop') { addCrop(solid, x0 + lx, y, z0 + lz, id); continue; }
    if (def.shape) { addShape(def.mesh === 'glow' ? glow : solid, x, y, z, id, details.get(lidx(lx, y, lz))); continue; }   // stairs, doors, torches...
    if (def.deco) continue;                               // banners, signs, frames, paintings and cakes are separate meshes
    if (def.thin) {                                       // ladder: one flat face on the wall it hangs on
      const d = details.get(lidx(lx, y, lz));
      addFace(solid, x, y, z, thinFace(FACES[d && d.f >= 0 && d.f < 6 ? d.f : 4]), id, biome);
      continue;
    }
    const isPortal = def.mesh === 'portal';
    const paint = details.size > 0 && details.get(lidx(lx, y, lz));
    const liquid = def.liquid || isPortal || def.see;    // see-through blocks hide faces against their own kind
    const mul = paint && paint.ench ? ENCH_TINT : null;
    const bk = isPortal ? portal : def.mesh === 'glow' || (paint && paint.g) ? glow : def.liquid || def.see ? water : solid;
    for (const f of FACES) {
      const nx = lx + f.n[0], ny = y + f.n[1], nz = lz + f.n[2];
      // look inside this chunk directly; only the edges ask the neighbouring chunk
      const nb = nx >= 0 && nx < CHUNK && nz >= 0 && nz < CHUNK
        ? (ny >= 0 && ny < H ? c.data[lidx(nx, ny, nz)] : 0)
        : getBlock(x + f.n[0], ny, z + f.n[2]);
      if (liquid) {
        if (nb === id || isSolidId(nb)) continue;
      } else if (def.clear ? nb === id || isOpaqueId(nb) : isOpaqueId(nb)) continue;
      addFace(bk, x, y, z, f, id, biome, mul);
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
  c.glow = make(glow, glowMat);
  c.portal = make(portal, portalMat);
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

// Leaves and treetops: new players do not start on top of a tree.
const TREETOPS = new Set([B.LEAVES, B.BIRCH_LEAVES, B.ACACIA_LEAVES, B.MANGROVE_LEAVES, B.PALE_LEAVES, B.MANGROVE_ROOTS, B.ICE]);
export function findSpawn() {
  const c = Math.floor(W / 2), cz = Math.floor(D / 2);
  for (let r = 0; r < 200; r += 2) {
    for (let a = 0; a < 16; a++) {
      const x = Math.round(c + Math.cos(a / 16 * Math.PI * 2) * r);
      const z = Math.round(cz + Math.sin(a / 16 * Math.PI * 2) * r);
      const y = surfaceY(x, z);
      if (y > SEA && !TREETOPS.has(getBlock(x, y, z))) return { x, y: y + 1, z };
    }
  }
  return { x: c, y: surfaceY(c, cz) + 1, z: cz };
}

// ---------- saving ----------
// Only the blocks the player changed are saved, as [x, y, z, id]. The rest comes back from the seed.
// Each dimension has its own list. The overworld's is the one older saves have (their `blocks`).
export function exportBlocks(dim = 'overworld') {
  const out = [];
  for (const m of editsByDim[dim].values()) for (const [k, id] of m) out.push([...k.split(',').map(Number), id]);
  return out;
}

// The saved changes of the other dimensions that have any: { nether: [...] }.
export function exportOtherBlocks() {
  const out = {};
  for (const d of DIMENSIONS) if (d !== 'overworld' && editsByDim[d].size) out[d] = exportBlocks(d);
  return out;
}

// Remember a change in a dimension (loaded or not). Returns true when it is the dimension being played.
function recordEdit(dim, x, y, z, id) {
  const m = editsByDim[dim];
  const k = ckey(chunkOf(x), chunkOf(z));
  if (!m.has(k)) m.set(k, new Map());
  m.get(k).set(`${x},${y},${z}`, id);
  clearDecorData(dim, x, y, z);
  if (dim !== DIM) return false;
  const c = chunks.get(k);
  if (c && y >= 0 && y < H) { c.data[lidx(x - c.cx * CHUNK, y, z - c.cz * CHUNK)] = id; c.dirty = true; }
  return true;
}

// Change a block in any dimension. In another dimension it is just remembered, until the player goes there.
export function setBlockIn(dim, x, y, z, id) {
  if (!editsByDim[dim] || y < 0 || y >= H) return;
  if (dim === DIM) setBlock(x, y, z, id); else recordEdit(dim, x, y, z, id);
}

// Load saved changes for a dimension (the overworld unless said otherwise, which is what old saves are).
// Saves from before the endless world (a flat list of numbers) can't be used and are skipped.
export function importBlocks(list, dim = 'overworld') {
  if (!Array.isArray(list) || !editsByDim[dim]) return;
  for (const e of list) {
    if (!Array.isArray(e) || e.length !== 4) continue;
    recordEdit(dim, e[0], e[1], e[2], e[3]);
  }
}

// ---------- block details (banners, signs, glow paint, ...) ----------
// A Sturdy enchanted block survives explosions (enchantx.js).
export const sturdyAt = (x, y, z) => { const d = dataByDim[DIM].get(`${x},${y},${z}`); return !!(d && d.ench && d.ench.sturdy); };
export const getData = (x, y, z, dim = DIM) => dataByDim[dim].get(`${x},${y},${z}`) || null;

// Set (or with null remove) a block's details. Chunks are only rebuilt when the details change how the block is drawn.
export function setData(x, y, z, obj, dim = DIM) {
  const m = dataByDim[dim];
  if (!m) return;
  const k = `${x},${y},${z}`;
  const old = m.get(k);
  if (obj) m.set(k, obj); else m.delete(k);
  const drawn = (old && (old.g || old.ench)) || (obj && (obj.g || obj.ench)) || (dim === DIM && (getBlock(x, y, z) === B.LADDER || !!BLOCKS[getBlock(x, y, z)].shape));
  if (dim === DIM && drawn) markDirty(chunkOf(x), chunkOf(z));
}

// The details of the current dimension as [x, y, z, data] (for the decoration meshes).
export function dataEntries() {
  const out = [];
  for (const [k, v] of dataByDim[DIM]) { const [x, y, z] = k.split(',').map(Number); out.push([x, y, z, v]); }
  return out;
}

// Saved as { overworld: [[x, y, z, data], ...], nether: [...] }; dimensions without any are left out.
export function exportBlockData() {
  const out = {};
  for (const d of DIMENSIONS) {
    const list = [];
    for (const [k, v] of dataByDim[d]) list.push([...k.split(',').map(Number), v]);
    if (list.length) out[d] = list;
  }
  return out;
}

export function importBlockData(obj) {
  if (!obj || typeof obj !== 'object') return;
  for (const [d, list] of Object.entries(obj)) {
    if (!dataByDim[d] || !Array.isArray(list)) continue;
    for (const e of list) {
      if (Array.isArray(e) && e.length === 4 && e.slice(0, 3).every(Number.isInteger) && e[3] && typeof e[3] === 'object') dataByDim[d].set(`${e[0]},${e[1]},${e[2]}`, e[3]);
    }
  }
}
