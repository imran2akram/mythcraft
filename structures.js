import { B } from './blocks.js';
import { MCP_STRUCT_IDS, MCP_STRUCT_NAMES, MCP_LOCATE_NAMES, MCP_KINDS, MCP_BUILDERS, mcpFinders } from './mcplacesstructs.js';

// Minecraft-style structures: villages, pillager outposts, ocean monuments, shipwrecks, buried treasure, desert and
// jungle temples, woodland mansions and mineshafts. All of them come from the seed alone, so every chunk agrees.
// Each kind has its own region size: every region holds at most one site (a spot picked by hash and checked against the
// land), worked out once and cached. When a chunk is made, `writeChunk` puts the part of every nearby structure that
// lies in the chunk. The buildings are first drawn into a small map of blocks (the "blueprint"), once per site.
// No Three.js here: `env` gives the seed, the terrain column function and a hash.

const AIR = B.AIR;
const SEA = 20, TOP = 47;
export const STRUCT_IDS = ['village', 'mansion', 'monument', 'desert_temple', 'jungle_temple', 'outpost', 'mineshaft', 'shipwreck', 'treasure', ...MCP_STRUCT_IDS];
export const STRUCT_NAMES = {
  village: 'Village', mansion: 'Woodland Mansion', monument: 'Ocean Monument', desert_temple: 'Desert Temple',
  jungle_temple: 'Jungle Temple', outpost: 'Pillager Outpost', mineshaft: 'Mineshaft', shipwreck: 'Shipwreck', treasure: 'Buried Treasure', ...MCP_STRUCT_NAMES,
};
// What you can type after /locate, and the kind it means.
export const LOCATE_NAMES = {
  village: 'village', outpost: 'outpost', pillager_outpost: 'outpost', monument: 'monument', ocean_monument: 'monument',
  shipwreck: 'shipwreck', desert_temple: 'desert_temple', jungle_temple: 'jungle_temple', mansion: 'mansion',
  woodland_mansion: 'mansion', mineshaft: 'mineshaft', buried_treasure: 'treasure', treasure: 'treasure', ...MCP_LOCATE_NAMES,
};
// Biome numbers (see BIOME in world.js; kept here so this file needs no imports from it).
const PLAINS = 0, FOREST = 1, DESERT = 2, SNOW = 3, JUNGLE = 4, OCEAN = 6, MEADOW = 14, DARK_FOREST = 16, SAVANNA = 19;
const SEAS = [OCEAN, 20, 21];              // ocean, frozen ocean, coral reef
const isSea = b => SEAS.includes(b);

// region: size of the square each site is picked in. R: how far the structure reaches from its middle.
// prob: chance that a region has a site at all. tries: spots tried in a region.
const KINDS = {
  village:       { region: 384, R: 36, prob: 0.85, tries: 40 },
  mansion:       { region: 832, R: 24, prob: 0.7, tries: 40 },
  monument:      { region: 480, R: 16, prob: 0.9, tries: 80 },
  desert_temple: { region: 480, R: 20, prob: 0.85, tries: 40 },
  jungle_temple: { region: 480, R: 16, prob: 0.85, tries: 40 },
  outpost:       { region: 576, R: 14, prob: 0.7, tries: 30 },
  mineshaft:     { region: 320, R: 56, prob: 0.8, tries: 4 },
  shipwreck:     { region: 288, R: 12, prob: 0.8, tries: 20 },
  treasure:      { region: 160, R: 2, prob: 1, tries: 20 },
  ...MCP_KINDS,                                   // ocean ruins, igloos, trail ruins, desert wells (mcplacesstructs.js)
};
// How close two structures may be (sum of reaches plus this).
const GAP = 8;

// ---------- the blueprint builder ----------
const KEY = (x, y, z) => ((x + 1048576) * 2097152 + (z + 1048576)) * 64 + y;
function makeBuild() {
  const m = new Map();
  const b = {
    m,
    set(x, y, z, id) { if (y >= 1 && y <= TOP) m.set(KEY(x, y, z), [x, y, z, id]); },
    fill(x0, y0, z0, x1, y1, z1, id) {
      for (let y = y0; y <= y1; y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) b.set(x, y, z, id);
    },
    get(x, y, z) { const e = m.get(KEY(x, y, z)); return e ? e[3] : -1; },
  };
  return b;
}
// A drawing helper in local coordinates (u across, v away from the front), turned to face one of 4 directions.
// d = 0: v goes +z, 1: v goes -x, 2: v goes -z, 3: v goes +x.
function turned(b, ox, oz, d) {
  const w = (u, v) => (d === 0 ? [ox + u, oz + v] : d === 1 ? [ox - v, oz + u] : d === 2 ? [ox - u, oz - v] : [ox + v, oz - u]);
  return {
    w,
    set(u, y, v, id) { const [x, z] = w(u, v); b.set(x, y, z, id); },
    fill(u0, y0, v0, u1, y1, v1, id) {
      for (let y = y0; y <= y1; y++) for (let v = Math.min(v0, v1); v <= Math.max(v0, v1); v++) for (let u = Math.min(u0, u1); u <= Math.max(u0, u1); u++) {
        const [x, z] = w(u, v); b.set(x, y, z, id);
      }
    },
    get(u, y, v) { const [x, z] = w(u, v); return b.get(x, y, z); },
  };
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];

// ---------- the world of structures ----------
export function createStructures(env) {
  const col = env.col;
  const cache = new Map();
  const seed = () => env.seed();

  // Sample the land on a grid round (x, z). Every column must have a height in [hmin, hmax]; at least `frac` of them must
  // be in one of the wanted biomes. Returns { hs, spread } or null.
  function sample(x, z, r, step, o) {
    const hs = [];
    let good = 0;
    for (let dz = -r; dz <= r; dz += step) for (let dx = -r; dx <= r; dx += step) {
      const c = col(x + dx, z + dz);
      if (c.h < o.hmin || c.h > o.hmax) return null;
      if (o.biomes.includes(c.biome)) good++;
      hs.push(c.h);
    }
    if (good / hs.length < (o.frac ?? 1)) return null;
    return { hs, spread: Math.max(...hs) - Math.min(...hs) };
  }

  // ----- site finders: each returns the site's extra fields, or null -----
  const FINDERS = {
    village(p) {
      const centre = col(p.x, p.z);
      if (centre.biome !== PLAINS && centre.biome !== DESERT && centre.biome !== SNOW && centre.biome !== MEADOW && centre.biome !== SAVANNA) return null;
      const s = sample(p.x, p.z, 25, 5, { hmin: SEA + 2, hmax: 34, biomes: [PLAINS, DESERT, SNOW, FOREST, MEADOW, SAVANNA], frac: 0.7 });
      if (!s || s.spread > 11) return null;
      const roll = env.hash(p.x, p.z, seed() + 340);
      const style = centre.biome === DESERT ? 'desert' : centre.biome === SNOW ? 'snow' : roll < 0.3 || centre.biome === SAVANNA ? 'savanna' : 'plains';
      return { y: median(s.hs), style, flat: { r: 28, blend: 8, to: 12 } };
    },
    mansion(p) {
      if (col(p.x, p.z).biome !== FOREST && col(p.x, p.z).biome !== DARK_FOREST) return null;
      const s = sample(p.x, p.z, 18, 6, { hmin: SEA + 2, hmax: 34, biomes: [FOREST, PLAINS, DARK_FOREST], frac: 0.6 });
      if (!s || s.spread > 10 || median(s.hs) > 27) return null;
      return { y: median(s.hs), flat: { r: 19, blend: 6, to: 20 } };
    },
    monument(p) {
      if (!isSea(col(p.x, p.z).biome)) return null;
      if (env.nearKingdom && env.nearKingdom(p.x, p.z, 48)) return null;       // keep clear of the Mermaid Kingdom
      const s = sample(p.x, p.z, 14, 4, { hmin: 4, hmax: SEA + 4, biomes: SEAS, frac: 0.6 });
      const wet = s && s.hs.filter(h => h <= SEA - 2);
      if (!s || wet.length < 8) return null;
      const y = Math.min(SEA - 2, Math.max(...wet));
      return { y, top: Math.min(TOP - 2, Math.max(y + 8, SEA + 3)) };
    },
    desert_temple(p) {
      if (col(p.x, p.z).biome !== DESERT) return null;
      const s = sample(p.x, p.z, 12, 4, { hmin: SEA + 2, hmax: 34, biomes: [DESERT], frac: 0.8 });
      if (!s || s.spread > 9) return null;
      return { y: median(s.hs), flat: { r: 14, blend: 6, to: 14 } };
    },
    jungle_temple(p) {
      if (col(p.x, p.z).biome !== JUNGLE) return null;
      const s = sample(p.x, p.z, 9, 3, { hmin: SEA + 2, hmax: 36, biomes: [JUNGLE, 11], frac: 0.8 });
      if (!s || s.spread > 12) return null;
      return { y: median(s.hs), flat: { r: 11, blend: 5, to: 14 } };
    },
    outpost(p) {
      const c = col(p.x, p.z);
      if (c.biome !== PLAINS && c.biome !== DESERT && c.biome !== SNOW && c.biome !== FOREST) return null;
      const s = sample(p.x, p.z, 7, 3, { hmin: SEA + 2, hmax: 34, biomes: [PLAINS, DESERT, SNOW, FOREST], frac: 0.8 });
      if (!s || s.spread > 7) return null;
      return { y: median(s.hs), flat: { r: 9, blend: 5, to: 16 } };
    },
    mineshaft(p) {
      const c = col(p.x, p.z);
      if (c.biome === OCEAN || c.h < SEA + 2 || c.h > 36) return null;
      return { y: 10 };
    },
    shipwreck(p) {
      const c = col(p.x, p.z);
      const beach = (!isSea(c.biome) && c.h >= SEA - 1 && c.h <= SEA + 1);
      if (!isSea(c.biome) && !beach) return null;
      const s = sample(p.x, p.z, 7, 3, beach ? { hmin: SEA - 2, hmax: SEA + 2, biomes: [PLAINS, FOREST, DESERT, SNOW, JUNGLE, OCEAN], frac: 0.5 } : { hmin: 6, hmax: SEA - 2, biomes: SEAS, frac: 0.9 });
      if (!s || s.spread > 3) return null;
      return { y: Math.max(...s.hs), beach };
    },
    treasure(p) {
      const c = col(p.x, p.z);
      if (c.biome === OCEAN || c.h < SEA || c.h > SEA + 1 || (c.top !== B.SAND && c.top !== B.GRAVEL)) return null;
      return { y: c.h - 2 };
    },
  };

  Object.assign(FINDERS, mcpFinders({ col, sample, nearKingdom: env.nearKingdom }));

  function conflicts(kind, p) {
    const R = KINDS[kind].R;
    for (const other of STRUCT_IDS.slice(0, STRUCT_IDS.indexOf(kind))) {       // only the kinds drawn earlier have priority
      const Ro = KINDS[other].R, rs = KINDS[other].region;
      for (let rz = Math.floor((p.z - R - Ro - GAP) / rs); rz <= Math.floor((p.z + R + Ro + GAP) / rs); rz++) {
        for (let rx = Math.floor((p.x - R - Ro - GAP) / rs); rx <= Math.floor((p.x + R + Ro + GAP) / rs); rx++) {
          const q = inRegion(other, rx, rz);
          if (q && Math.hypot(q.x - p.x, q.z - p.z) < R + Ro + GAP) return true;
        }
      }
    }
    return false;
  }

  // The site of `kind` in region (rx, rz), or null.
  function inRegion(kind, rx, rz) {
    const k = `${kind}|${rx},${rz}`;
    if (cache.has(k)) return cache.get(k);
    const def = KINDS[kind], sd = seed(), idx = STRUCT_IDS.indexOf(kind);
    let found = null;
    if (env.hash(rx, rz, sd + 320 + idx * 7) < def.prob) {
      for (let t = 0; t < def.tries && !found; t++) {
        const margin = def.R + 8, span = def.region - 2 * margin;
        const x = rx * def.region + margin + Math.floor(env.hash(rx * 31 + t, rz, sd + 321 + idx * 13) * span);
        const z = rz * def.region + margin + Math.floor(env.hash(rx, rz * 31 + t, sd + 322 + idx * 13) * span);
        const p = { kind, x, z, dir: Math.floor(env.hash(x, z, sd + 323) * 4), seed: Math.floor(env.hash(x, z, sd + 324) * 1e9) };
        const extra = FINDERS[kind](p);
        if (extra && !conflicts(kind, p)) { found = Object.assign(p, extra); }
      }
    }
    cache.set(k, found);
    return found;
  }

  // Nearest site of this kind to x, z, looking some rings of regions out. null if none (or if structures are off).
  function find(kind, x, z) {
    if (!env.enabled()) return null;
    const rs = KINDS[kind].region;
    let best = null, bd = Infinity;
    const rx0 = Math.floor(x / rs), rz0 = Math.floor(z / rs);
    const maxRing = Math.ceil(1800 / rs);
    for (let ring = 0; ring <= maxRing && !best; ring++) {
      for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
        if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring) continue;
        const p = inRegion(kind, rx, rz);
        const d = p ? Math.hypot(p.x - x, p.z - z) : Infinity;
        if (d < bd) { bd = d; best = p; }
      }
    }
    return best;
  }

  // Every site whose footprint reaches within `pad` of x, z.
  function near(x, z, pad = 0, kinds = STRUCT_IDS) {
    const out = [];
    if (!env.enabled()) return out;
    for (const kind of kinds) {
      const def = KINDS[kind], r = def.R + pad;
      for (let rz = Math.floor((z - r) / def.region); rz <= Math.floor((z + r) / def.region); rz++) {
        for (let rx = Math.floor((x - r) / def.region); rx <= Math.floor((x + r) / def.region); rx++) {
          const p = inRegion(kind, rx, rz);
          if (p && Math.abs(p.x - x) <= r && Math.abs(p.z - z) <= r) out.push(p);
        }
      }
    }
    return out;
  }

  // ---------- drawing ----------
  function ensureBuilt(p) {
    if (p.built) return p;
    const b = makeBuild();
    p.colFn = col;
    p.info = {};                                  // facts the game needs: villagers, spawn spots, chests, levers...
    BUILDERS[p.kind](p, b);
    p.byChunk = new Map();
    for (const e of b.m.values()) {
      const k = `${Math.floor(e[0] / 16)},${Math.floor(e[2] / 16)}`;
      let a = p.byChunk.get(k);
      if (!a) p.byChunk.set(k, a = []);
      a.push(e);
    }
    p.built = true;
    return p;
  }

  // Flatten the land under a site (a disc made level with the site's y, blending out at the rim) and clear the air above.
  function shapeColumn(p, x, z, put) {
    const f = p.flat;
    if (!f) return;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d > f.r + f.blend) return;
    const info = col(x, z);
    const h = info.h;
    if (h <= SEA) return;                                          // leave the shore alone
    const t = d <= f.r ? 0 : (d - f.r) / f.blend;
    const nh = Math.round(p.y * (1 - t) + h * t);
    if (nh > h) {
      put(x, h, z, info.sub);
      for (let y = h + 1; y < nh; y++) put(x, y, z, info.sub);
      put(x, nh, z, info.top);
    } else if (nh < h) {
      for (let y = nh + 1; y <= h; y++) put(x, y, z, AIR);
      put(x, nh, z, info.top);
    }
    const clearTo = Math.min(TOP, nh + (t < 1 ? Math.max(0, Math.round(f.to * (1 - t))) : 0));
    for (let y = Math.max(nh + 1, h + 1); y <= Math.min(TOP, Math.max(clearTo, h)); y++) put(x, y, z, AIR);
  }

  // Write the part of every nearby structure that lies in this chunk. put(x, y, z, id) ignores anything outside it.
  function writeChunk(x0, z0, size, put) {
    for (const p of near(x0 + size / 2, z0 + size / 2, size / 2 + 6)) {
      ensureBuilt(p);
      if (p.flat) {
        const R = p.flat.r + p.flat.blend;
        for (let z = Math.max(z0, p.z - R); z < Math.min(z0 + size, p.z + R + 1); z++) {
          for (let x = Math.max(x0, p.x - R); x < Math.min(x0 + size, p.x + R + 1); x++) shapeColumn(p, x, z, put);
        }
      }
      const list = p.byChunk.get(`${Math.floor(x0 / 16)},${Math.floor(z0 / 16)}`);
      if (list) for (const [x, y, z, id] of list) put(x, y, z, id);
    }
  }

  // The structure whose middle is within `r` of x, z (for "you found a village!" messages), or null.
  function around(x, z, r = 40) {
    let best = null, bd = Infinity;
    for (const p of near(x, z, 0, ['village', 'outpost', 'monument', 'desert_temple', 'jungle_temple', 'mansion', 'mineshaft', 'shipwreck', ...MCP_STRUCT_IDS])) {
      const d = Math.hypot(p.x - x, p.z - z);
      const lim = p.kind === 'village' ? 44 : p.kind === 'mineshaft' ? 30 : Math.min(r, KINDS[p.kind].R + 6);
      if (d <= lim && d < bd) { bd = d; best = p; }
    }
    return best;
  }

  // The built site (with its info) of kind `kind` nearest to x, z.
  const findBuilt = (kind, x, z) => { const p = find(kind, x, z); return p && ensureBuilt(p); };

  // A spot to stand at or beside a site: [x, y, z].
  function spotOf(p) {
    ensureBuilt(p);
    switch (p.kind) {
      case 'village': return [p.x + 2, p.y + 1, p.z + 2];
      case 'monument': return [p.x + 14, SEA, p.z];
      case 'treasure': return [p.x, p.y + 3, p.z];
      default: return p.info.stand || [p.x, p.y + 1, p.z];
    }
  }

  return { find, near, writeChunk, around, findBuilt, ensureBuilt, spotOf, clear: () => cache.clear() };
}

// ==========================================================================================================
// The buildings. Every builder draws into `b` and fills p.info.
// ==========================================================================================================

// ---------- villages ----------
const PALETTES = {
  plains:  { floor: B.PLANKS, wall: B.PLANKS, post: B.WOOD, roof: B.COBBLE, path: B.PATH, pitched: true },
  savanna: { floor: B.PLANKS, wall: B.TERRA_ORANGE, post: B.WOOD, roof: B.TERRA_RED, path: B.PATH, pitched: true },
  desert:  { floor: B.SANDSTONE, wall: B.SANDSTONE, post: B.HIEROGLYPH, roof: B.SANDSTONE, path: B.SANDSTONE, pitched: false },
  snow:    { floor: B.DARK_PLANKS, wall: B.DARK_PLANKS, post: B.DARK_LOG, roof: B.SNOW, path: B.GRAVEL, pitched: true },
};

// One small house. t is a turned drawing (u across, v from the street door inwards), Y the floor level.
function drawHouse(t, Y, W, D, kind, pal) {
  const hw = (W - 1) / 2;
  t.fill(-hw - 1, Y + 1, -1, hw + 1, Y + 8, D, AIR);                   // clear space (also clears the trees)
  t.fill(-hw, Y, 0, hw, Y, D - 1, pal.floor);
  for (let u = -hw; u <= hw; u++) for (let v = 0; v < D; v++) {
    const edge = Math.abs(u) === hw || v === 0 || v === D - 1;
    if (!edge) continue;
    const corner = Math.abs(u) === hw && (v === 0 || v === D - 1);
    t.fill(u, Y + 1, v, u, Y + 3, v, corner ? pal.post : pal.wall);
  }
  t.fill(0, Y + 1, 0, 0, Y + 2, 0, AIR);                              // the door way
  for (const [u, v] of [[-hw, 2], [hw, 2], [-hw, D - 3], [hw, D - 3], [0, D - 1]]) t.set(u, Y + 2, v, B.GLASS);
  if (pal.pitched) {                                                   // a pitched roof, with the ridge along the house
    for (let k = 0; k <= hw; k++) t.fill(-(hw - k), Y + 4 + k, -1, hw - k, Y + 4 + k, D, pal.roof);
  } else {
    t.fill(-hw - 1, Y + 4, -1, hw + 1, Y + 4, D, pal.roof);
  }
  t.set(0, Y + 4, Math.floor(D / 2), B.GLOWSTONE);                     // a lamp in the ceiling
  const back = D - 2;
  switch (kind) {
    case 'library':
      t.fill(-hw + 1, Y + 1, back, hw - 1, Y + 2, back, B.BOOKSHELF);
      t.set(hw - 1, Y + 1, back - 1, B.CRAFTING);
      break;
    case 'smithy':
      t.set(-hw + 1, Y + 1, back, B.FURNACE);
      t.set(hw - 1, Y + 1, back, B.SMITHING);
      t.set(0, Y + 1, back, B.CHEST_VILLAGE);
      break;
    case 'farmer':
      t.set(-hw + 1, Y + 1, back, B.HAY); t.set(-hw + 1, Y + 2, back, B.HAY);
      t.set(hw - 1, Y + 1, back, B.BARREL);
      t.set(-hw + 1, Y + 1, back - 1, B.BED);
      break;
    case 'fisher':
      t.set(-hw + 1, Y + 1, back, B.BARREL); t.set(hw - 1, Y + 1, back, B.BARREL);
      t.set(hw - 1, Y + 1, back - 1, B.WOOL);
      break;
    case 'cartographer':
      t.set(hw - 1, Y + 1, back, B.CARTOGRAPHY);
      t.set(-hw + 1, Y + 1, back, B.BED);
      break;
    case 'lab':                                                         // the Overmon Lab: a quartz counter, a Sea Lantern and a red stripe over the door
      t.fill(-hw + 1, Y + 1, back, hw - 1, Y + 1, back, B.QUARTZ_BLOCK);
      t.set(0, Y + 2, back, B.SEA_LANTERN);
      t.set(0, Y + 3, 0, B.RED_BLOCK);
      break;
    default:
      t.set(-hw + 1, Y + 1, back, B.BED);
      t.set(hw - 1, Y + 1, back, B.CRAFTING);
  }
}

// A farm plot: rows of crops with a water channel down the middle. u -4..4, v 0..6.
function drawFarm(t, Y, rnd) {
  t.fill(-5, Y + 1, -1, 5, Y + 4, 7, AIR);
  for (let u = -4; u <= 4; u++) for (let v = 0; v <= 6; v++) {
    if (u === 0) { t.set(u, Y, v, B.WATER); continue; }
    t.set(u, Y, v, B.FARMLAND);
    const row = Math.abs(u), ripe = rnd() < 0.6 ? 3 : 2;
    const crop = row % 3 === 1 ? B.WHEAT_0 : row % 3 === 2 ? B.CARROT_0 : B.POTATO_0;
    if (row === 3 && v % 2 === 0) { t.set(u, Y, v, B.GRASS); t.set(u, Y + 1, v, B.PUMPKIN); continue; }          // a pumpkin patch
    t.set(u, Y + 1, v, crop + ripe);
  }
  for (const [u, v] of [[-5, -1], [5, -1], [-5, 7], [5, 7]]) t.set(u, Y + 1, v, B.WOOD);
}

function buildVillage(p, b) {
  const rnd = rng(p.seed), Y = p.y, pal = PALETTES[p.style];
  const houses = [], farms = [];
  const boxes = [];                                         // taken ground, as [x0, z0, x1, z1]
  const overlaps = (x0, z0, x1, z1) => boxes.some(q => x0 <= q[2] + 1 && x1 >= q[0] - 1 && z0 <= q[3] + 1 && z1 >= q[1] - 1);
  const o = { x: p.x, z: p.z };
  // streets: two lines crossing at the middle, 3 wide
  const street = (x, z) => (Math.abs(x) <= 1 && Math.abs(z) <= 24) || (Math.abs(z) <= 1 && Math.abs(x) <= 24) || (Math.abs(x) <= 3 && Math.abs(z) <= 3);
  boxes.push([-3, -3, 3, 3], [-1, -24, 1, 24], [-24, -1, 24, 1]);
  // candidate door spots: on both sides of each street at three distances
  const slots = [];
  for (const dist of [8, 15, 22]) for (const sgn of [-1, 1]) for (const side of [-1, 1]) {
    slots.push({ ax: 'x', pos: sgn * dist, side });     // along the x street (z near 0), on side -1 (north) or +1 (south)
    slots.push({ ax: 'z', pos: sgn * dist, side });
  }
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  const want = ['library', 'smithy', 'farmer', 'fisher', 'cartographer'];
  const extra = Math.floor(rnd() * 6);                                     // 0 to 5 more houses: 5 to 10 in all
  for (let i = 0; i < extra; i++) want.push('house');
  const placeAt = (slot, W, D) => {
    // the door wall stands 3 blocks out from the street's middle line; d points the house inwards
    const hw = (W - 1) / 2;
    let ox, oz, d, x0, z0, x1, z1;
    if (slot.ax === 'x') {
      ox = slot.pos; oz = slot.side * 3; d = slot.side < 0 ? 2 : 0;
      x0 = ox - hw; x1 = ox + hw; z0 = Math.min(oz, oz + slot.side * (D - 1)); z1 = Math.max(oz, oz + slot.side * (D - 1));
    } else {
      oz = slot.pos; ox = slot.side * 3; d = slot.side < 0 ? 1 : 3;
      z0 = oz - hw; z1 = oz + hw; x0 = Math.min(ox, ox + slot.side * (D - 1)); x1 = Math.max(ox, ox + slot.side * (D - 1));
    }
    return { ox, oz, d, box: [x0, z0, x1, z1] };
  };
  for (const kind of want) {
    const W = kind === 'house' && rnd() < 0.5 ? 7 : 5, D = kind === 'house' || kind === 'library' ? 6 : 5;
    for (let n = 0; n < slots.length; n++) {
      const pa = placeAt(slots[n], W, D);
      if (overlaps(...pa.box)) continue;
      boxes.push(pa.box);
      slots.splice(n, 1);
      houses.push({ kind, W, D, ...pa });
      break;
    }
  }
  // the Overmon Lab (an Overmon Keeper stands inside): the first free house spot that is left (no random numbers used)
  let lab = null;
  for (let n = 0; n < slots.length && !lab; n++) {
    const pa = placeAt(slots[n], 5, 5);
    if (overlaps(...pa.box)) continue;
    boxes.push(pa.box);
    lab = pa;
  }
  // farm plots: wider, one or two, in the same way
  const farmSlots = slots.filter(s => Math.abs(s.pos) >= 15);
  for (let n = 0, made = 0; n < farmSlots.length && made < 2; n++) {
    const pa = placeAt(farmSlots[n], 9, 7);
    if (overlaps(...pa.box)) continue;
    boxes.push(pa.box);
    farms.push(pa);
    made++;
  }
  // ground: streets (a path on the level ground), plaza
  const W2 = (lx, lz) => [o.x + lx, o.z + lz];
  for (let lz = -24; lz <= 24; lz++) for (let lx = -24; lx <= 24; lx++) {
    if (!street(lx, lz)) continue;
    const [x, z] = W2(lx, lz);
    b.set(x, Y, z, pal.path);
    b.fill(x, Y + 1, z, x, Y + 4, z, AIR);
  }
  // lamp posts along the streets
  for (const s of [-12, 12, -21, 21]) for (const [lx, lz] of [[s, 2], [2, s]]) {
    const [x, z] = W2(lx, lz);
    b.fill(x, Y + 1, z, x, Y + 3, z, pal.post); b.set(x, Y + 4, z, B.GLOWSTONE);
  }
  // the well in the middle: a ring of cobblestone round the water, four posts and a roof
  const wellT = turned(b, o.x, o.z, 0);
  for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
    if (u === 0 && v === 0) { wellT.set(0, Y, 0, B.WATER); wellT.set(0, Y - 1, 0, B.WATER); wellT.set(0, Y - 2, 0, B.COBBLE); continue; }
    wellT.set(u, Y, v, B.COBBLE);
  }
  for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) wellT.fill(u, Y + 1, v, u, Y + 3, v, B.WOOD);
  wellT.fill(-1, Y + 4, -1, 1, Y + 4, 1, B.PLANKS);
  wellT.set(0, Y + 1, 3, B.BELL);                                       // the bell
  p.info.bell = [o.x, Y + 1, o.z + 3];
  // houses
  p.info.villagers = [];
  p.info.chests = [];
  const JOB_OF = { library: 'librarian', smithy: 'smith', farmer: 'farmer', fisher: 'fisher', cartographer: 'cartographer', house: null };
  const JOBS = ['farmer', 'librarian', 'smith', 'fisher', 'cartographer'];
  houses.forEach((h, i) => {
    const t = turned(b, p.x + h.ox, p.z + h.oz, h.d);
    drawHouse(t, Y, h.W, h.D, h.kind, pal);
    t.set(0, Y, -1, pal.path);                                         // a path from the door to the street
    t.fill(0, Y + 1, -1, 0, Y + 3, -1, AIR);
    const job = JOB_OF[h.kind] || JOBS[Math.floor(rnd() * JOBS.length)];
    const [hx, hz] = t.w(0, 2), [wx, wz] = t.w(0, -2);
    p.info.villagers.push({ id: `${p.x},${p.z},${i}`, job, home: [hx, Y + 1, hz], work: [wx, Y + 1, wz] });
    if (h.kind === 'smithy') { const [cx, cz] = t.w(0, h.D - 2); p.info.chests.push([cx, Y + 1, cz]); }
  });
  if (lab) {
    const t = turned(b, p.x + lab.ox, p.z + lab.oz, lab.d);
    drawHouse(t, Y, 5, 5, 'lab', pal);
    t.set(0, Y, -1, pal.path);
    t.fill(0, Y + 1, -1, 0, Y + 3, -1, AIR);
    const [kx, kz] = t.w(0, 2);
    p.info.keeper = [kx, Y + 1, kz];                                    // where the Overmon Keeper stands
  }
  farms.forEach(f => drawFarm(turned(b, p.x + f.ox, p.z + f.oz, f.d), Y, rnd));
  p.info.golems = [[o.x + 3, Y + 1, o.z - 3]];
  if (houses.length >= 8) p.info.golems.push([o.x - 3, Y + 1, o.z + 3]);
  p.info.houses = houses.length;
}

// ---------- pillager outposts ----------
function buildOutpost(p, b) {
  const Y = p.y;
  const t = turned(b, p.x, p.z, 0);
  t.fill(-7, Y + 1, -7, 7, Y + 14, 7, AIR);
  t.fill(-3, Y, -3, 3, Y, 3, B.COBBLE);
  t.fill(-3, Y + 1, -3, 3, Y + 8, 3, B.DARK_PLANKS);
  t.fill(-2, Y + 1, -2, 2, Y + 4, 2, AIR);                              // the room on the ground floor
  for (const [u, v] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) t.fill(u, Y, v, u, Y + 8, v, B.DARK_LOG);
  t.fill(-3, Y + 1, 0, -3, Y + 2, 0, AIR);                              // the door, on the west side
  t.set(-3, Y + 2, -2, B.GLASS); t.set(-3, Y + 2, 2, B.GLASS); t.set(3, Y + 2, 0, B.GLASS);
  t.set(0, Y + 4, 0, B.GLOWSTONE);
  t.set(0, Y + 1, 2, B.CHEST_OUTPOST);
  // the deck on top, with a low wall
  for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) {
    if ((Math.abs(u) === 3 || Math.abs(v) === 3) && !(u === 3 && v === 3)) t.set(u, Y + 9, v, (u + v) % 2 ? B.DARK_PLANKS : B.DARK_LOG);
  }
  // a staircase up the outside of the east wall: 8 steps, each a block higher, ending level with the deck
  for (let k = 0; k <= 7; k++) t.fill(4, Y + 1, -4 + k, 4, Y + 1 + k, -4 + k, B.DARK_PLANKS);
  // a banner of red blocks on a post, and posts round the camp
  t.fill(0, Y + 9, 0, 0, Y + 11, 0, B.DARK_LOG); t.fill(1, Y + 10, 0, 1, Y + 11, 0, B.RED_BLOCK);
  for (const [u, v] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) t.fill(u, Y + 1, v, u, Y + 2, v, B.DARK_LOG);
  const spots = [];
  for (const [u, v, y] of [[2, 0, Y + 9], [-1, 1, Y + 9], [1, -2, Y + 9], [-6, 0, Y + 1], [6, 2, Y + 1], [0, 6, Y + 1]]) { const [x, z] = t.w(u, v); spots.push([x, y, z]); }
  p.info.raiders = spots;                                // pillagers stand here; the first one is the captain
  p.info.chest = t.w(0, 2);
  p.info.stand = t.w(-6, 0).concat([]);
  const [sx, sz] = t.w(-6, 0);
  p.info.stand = [sx, Y + 1, sz];
}

// ---------- ocean monuments ----------
function buildMonument(p, b) {
  const Y = p.y, top = p.top, t = turned(b, p.x, p.z, 0);
  const PB = B.PRISM_BRICKS, DK = B.PRISMARINE;
  // plinth under the footprint so nothing floats, then the floor
  for (let u = -12; u <= 12; u++) for (let v = -12; v <= 12; v++) {
    t.fill(u, Y - 4, v, u, Y - 1, v, DK);
    t.set(u, Y, v, (u + v) % 4 === 0 ? DK : PB);
  }
  // water inside up to the sea, air above it: the building is flooded
  for (let y = Y + 1; y <= top; y++) t.fill(-12, y, -12, 12, y, 12, y <= SEA ? B.WATER : AIR);
  // outer wall with four arched gates and sea lanterns
  for (let u = -12; u <= 12; u++) for (let v = -12; v <= 12; v++) {
    if (Math.max(Math.abs(u), Math.abs(v)) !== 12) continue;
    for (let y = Y + 1; y <= top; y++) t.set(u, y, v, (y - Y) % 4 === 0 && (u + v) % 2 === 0 ? DK : PB);
    if ((Math.abs(u) + Math.abs(v)) % 6 === 0) t.set(u, Y + 3, v, B.SEA_LANTERN);
  }
  for (const [u, v] of [[0, -12], [0, 12], [-12, 0], [12, 0]]) {
    for (let w = -1; w <= 1; w++) {
      const uu = Math.abs(v) === 12 ? w : u, vv = Math.abs(v) === 12 ? v : w;
      for (let y = Y + 1; y <= Y + 4; y++) t.set(uu, y, vv, y <= SEA ? B.WATER : AIR);
    }
  }
  // a middle wall with gaps, the pillars and the treasure room
  for (let u = -6; u <= 6; u++) for (let v = -6; v <= 6; v++) {
    const e = Math.max(Math.abs(u), Math.abs(v));
    if (e === 6 && !(Math.abs(u) <= 1 || Math.abs(v) <= 1)) for (let y = Y + 1; y <= Y + 6; y++) t.set(u, y, v, y === Y + 6 ? DK : PB);
    if (e === 6 && (Math.abs(u) <= 1 || Math.abs(v) <= 1)) for (let y = Y + 5; y <= Y + 6; y++) t.set(u, y, v, PB);   // arch tops over the gaps
  }
  for (const [u, v] of [[-9, -9], [9, -9], [-9, 9], [9, 9], [-9, 0], [9, 0], [0, -9], [0, 9]]) t.fill(u, Y + 1, v, u, top, v, DK);
  for (const [u, v] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) t.set(u, Y + 2, v, B.SEA_LANTERN);
  // the treasure room: walls at distance 3, an air room (you can breathe) with gold and a chest; the way in is in the south
  for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) {
    const e = Math.max(Math.abs(u), Math.abs(v));
    for (let y = Y + 1; y <= Y + 5; y++) {
      if (e === 3) t.set(u, y, v, DK);
      else t.set(u, y, v, AIR);
    }
    if (e <= 3) t.set(u, Y + 6, v, DK);
  }
  t.fill(0, Y + 1, 3, 0, Y + 3, 3, AIR);                                  // the gap in the south wall
  for (const [u, v] of [[-2, -2], [2, -2], [-2, 2], [2, 2], [-2, 0], [2, 0], [0, -2]]) t.set(u, Y + 1, v, B.GOLD_BLOCK);
  t.set(0, Y + 1, 0, B.CHEST_MONUMENT);
  t.set(0, Y + 5, 0, B.SEA_LANTERN);
  // lanterns up the sides
  for (let u = -11; u <= 11; u += 5) for (const v of [-11, 11]) t.set(u, Y + 1, v, B.SEA_LANTERN);
  // where the guardians are: in the rooms between the walls. The elder guardian floats in the north.
  const rnd = rng(p.seed), spots = [];
  for (const [u, v] of [[-8, -4], [8, -4], [-8, 5], [8, 5], [-4, 8], [4, -8], [5, 8], [-5, -8]]) { const [x, z] = t.w(u, v); spots.push([x + 0.5, Math.min(SEA - 1, Y + 3 + Math.floor(rnd() * 2)), z + 0.5]); }
  p.info.guardians = spots;
  const [ex, ez] = t.w(0, -8);
  p.info.elder = [ex + 0.5, Math.min(SEA - 1, Y + 4), ez + 0.5];
  p.info.chest = t.w(0, 0);
}

// ---------- shipwrecks ----------
function buildShipwreck(p, b) {
  const rnd = rng(p.seed), Y = p.y, t = turned(b, p.x, p.z, p.dir);
  // v from -7 (bow) to 7 (stern). The hull is open on top, only a block or two high in the middle so you can climb in.
  const half = v => (Math.abs(v) >= 6 ? 1 : 2);
  const broken = () => rnd() < 0.22;
  for (let v = -7; v <= 7; v++) {
    const h = half(v);
    for (let u = -(h + 1); u <= h + 1; u++) {
      t.fill(u, Y - 2, v, u, Y, v, B.SAND);                  // the wreck sits in the sand
      if (Math.abs(u) > h || !(rnd() < 0.1)) t.set(u, Y + 1, v, B.PLANKS);   // the keel and floor, with a few holes
      else t.set(u, Y + 1, v, p.beach ? AIR : B.WATER);
    }
    const wallTop = Math.abs(v) >= 5 ? Y + 4 : Y + 2;
    for (const s of [-1, 1]) for (let y = Y + 2; y <= wallTop; y++) if (!broken()) t.set(s * (h + 1), y, v, y === wallTop && wallTop > Y + 2 ? B.DARK_PLANKS : B.PLANKS);
  }
  for (let u = -2; u <= 2; u++) for (let y = Y + 2; y <= Y + 4; y++) if (!broken()) t.set(u, y, -7, B.PLANKS);   // the bow
  // the stern cabin: a cross wall with a doorway, a roof, and a wall at the very back
  for (let u = -2; u <= 2; u++) for (let y = Y + 2; y <= Y + 4; y++) if (!(u === 0 && y <= Y + 3)) t.set(u, y, 3, B.PLANKS);
  for (let u = -2; u <= 2; u++) for (let v = 3; v <= 7; v++) if (Math.abs(u) <= half(v) + 1 && !(rnd() < 0.15)) t.set(u, Y + 5, v, B.PLANKS);
  for (let u = -1; u <= 1; u++) for (let y = Y + 2; y <= Y + 4; y++) if (!broken()) t.set(u, y, 7, B.PLANKS);
  for (const v of [-3, 2]) for (const side of [-1, 1]) t.set(side * (half(v) + 1), Y, v, B.SUSPICIOUS_GRAVEL);    // buried finds for the Brush (tools.js)
  // the mast
  const mast = 3 + Math.floor(rnd() * 5);
  t.fill(0, Y + 2, -1, 0, Y + 1 + mast, -1, B.WOOD);
  if (mast > 4) t.fill(-2, Y + mast, -1, 2, Y + mast, -1, B.PLANKS);
  // two chests: one in the hold, one in the stern cabin
  t.set(1, Y + 2, 0, B.CHEST_SHIP);
  t.set(0, Y + 2, 5, B.CHEST_SHIP);
  p.info.chests = [t.w(1, 0), t.w(0, 5)].map(([x, z]) => [x, Y + 2, z]);
  const [sx, sz] = t.w(0, -2);
  p.info.stand = [sx, Y + 2, sz];
}

// ---------- buried treasure ----------
function buildTreasure(p, b) {
  b.set(p.x, p.y, p.z, B.CHEST_BURIED);
  p.info.chest = [p.x, p.y, p.z];
}

// ---------- desert temples ----------
function buildDesertTemple(p, b) {
  const Y = p.y, t = turned(b, p.x, p.z, p.dir);
  const S = B.SANDSTONE, HG = B.HIEROGLYPH;
  // the pyramid: 21 wide at the bottom, one layer smaller each step up
  for (let k = 0; k <= 9; k++) {
    const h = 10 - k;
    t.fill(-h, Y + 1 + k, -h, h, Y + 1 + k, h, (k % 3 === 2) ? HG : S);
  }
  t.set(0, Y + 11, 0, B.GOLD_BLOCK);
  // the entrance on the south side (v = -10), a tunnel to the hall
  t.fill(-1, Y + 1, -10, 1, Y + 3, -5, AIR);
  // the hall: 9 x 9, five high; a floor of sandstone; pillars
  t.fill(-4, Y + 1, -4, 4, Y + 5, 4, AIR);
  t.fill(-5, Y, -5, 5, Y, 5, S);
  for (const [u, v] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) t.fill(u, Y + 1, v, u, Y + 5, v, HG);
  for (const v of [-4, 4]) for (const u of [-2, 0, 2]) t.set(u, Y + 3, v, HG);
  t.set(0, Y + 5, 0, B.GLOWSTONE);
  for (const [u, v] of [[-2, -2], [2, 2], [-2, 2], [2, -2]]) t.set(u, Y, v, B.SUSPICIOUS_SAND);       // hidden treasure for the Brush (tools.js)
  for (const u of [-4, 4]) for (const v of [-1, 1]) t.set(u, Y + 2, v, B.GOLD_BLOCK);
  // the secret room below: floor, walls, air; 3 x 3 TNT under the middle; a pressure plate on top
  t.fill(-5, Y - 6, -5, 5, Y - 5, 5, S);
  t.fill(-5, Y - 4, -5, 5, Y - 1, 5, S);
  t.fill(-4, Y - 4, -4, 4, Y - 1, 4, AIR);
  t.fill(-1, Y - 6, -1, 1, Y - 6, 1, B.TNT);
  t.set(0, Y - 4, 0, B.PLATE);
  // the stairs from the hall's south-west corner down into the room: steps along u = -4
  for (let j = 0; j <= 4; j++) {
    const v = -4 + j;
    t.set(-4, Y - 1 - j, v, S);
    t.fill(-4, Y - j, v, -4, Y, v, AIR);
    if (j < 4) t.fill(-4, Y - 4, v, -4, Y - 2 - j, v, S);                // solid under the higher steps
  }
  for (const [u, v] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) t.set(u, Y - 4, v, B.CHEST_TEMPLE);
  for (const [u, v] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) t.set(u, Y - 3, v, B.GLOWSTONE);
  const [px, pz] = t.w(0, 0);
  p.info.plate = [px, Y - 4, pz];
  p.info.tnt = [px, Y - 6, pz];
  p.info.chests = [[3, 0], [-3, 0], [0, 3], [0, -3]].map(([u, v]) => { const [x, z] = t.w(u, v); return [x, Y - 4, z]; });
  const [ex, ez] = t.w(0, -11);
  p.info.stand = [ex, Y + 1, ez];
}

// ---------- jungle temples ----------
function buildJungleTemple(p, b) {
  const Y = p.y, t = turned(b, p.x, p.z, p.dir), rnd = rng(p.seed);
  const M = B.MOSSY_COBBLE, MB = B.MOSSY_BRICKS;
  const wall = (u, y, v) => (rnd() < 0.25 ? MB : M);
  // two tiers
  for (let y = Y + 1; y <= Y + 5; y++) for (let v = 0; v <= 13; v++) for (let u = -5; u <= 5; u++) t.set(u, y, v, wall(u, y, v));
  for (let y = Y + 6; y <= Y + 8; y++) for (let v = 2; v <= 11; v++) for (let u = -3; u <= 3; u++) t.set(u, y, v, wall(u, y, v));
  t.fill(-5, Y, -1, 5, Y, 14, M);
  // the door and the corridor with the tripwire
  t.fill(-1, Y + 1, 0, 1, Y + 3, 4, AIR);
  t.fill(-1, Y, 0, 1, Y, 4, M);
  for (let u = -1; u <= 1; u++) t.set(u, Y + 1, 3, B.TRIPWIRE);
  const disp = [[-2, 2], [2, 2], [-2, 4], [2, 4]];
  for (const [u, v] of disp) t.set(u, Y + 2, v, B.ARROW_DISPENSER);
  // the main room
  t.fill(-4, Y + 1, 5, 4, Y + 4, 10, AIR);
  t.fill(-4, Y, 5, 4, Y, 10, M);
  t.fill(-1, Y + 1, 4, 1, Y + 3, 4, AIR);
  for (const u of [-3, 3]) for (const v of [6, 9]) { t.fill(u, Y + 1, v, u, Y + 4, v, MB); }
  t.set(0, Y + 4, 7, B.GLOWSTONE);
  // the lever wall (v = 11): three levers with a red (turn on) or blue (leave off) block above each
  const pat = [rnd() < 0.5, rnd() < 0.5, rnd() < 0.5];
  if (!pat.some(Boolean)) pat[Math.floor(rnd() * 3)] = true;
  const leverU = [-3, -2, -1];
  leverU.forEach((u, i) => { t.set(u, Y + 2, 11, B.LEVER_OFF); t.set(u, Y + 3, 11, pat[i] ? B.RED_BLOCK : B.BLUE_BLOCK); });
  // the hidden door and the chest behind it
  t.fill(1, Y + 1, 12, 2, Y + 2, 12, AIR);
  t.set(1, Y + 1, 12, B.CHEST_TEMPLE);
  t.fill(1, Y + 1, 11, 1, Y + 2, 11, M);
  p.info.levers = leverU.map(u => { const [x, z] = t.w(u, 11); return [x, Y + 2, z]; });
  p.info.pattern = pat;
  const [sx0, sz0] = t.w(1, 11);
  p.info.seal = [[sx0, Y + 1, sz0], [sx0, Y + 2, sz0]];
  p.info.sealId = M;
  p.info.dispensers = disp.map(([u, v]) => { const [x, z] = t.w(u, v); return [x, Y + 2, z]; });
  p.info.tripwires = [-1, 0, 1].map(u => { const [x, z] = t.w(u, 3); return [x, Y + 1, z]; });
  p.info.chest = t.w(1, 12);
  const [ex, ez] = t.w(0, -2);
  p.info.stand = [ex, Y + 1, ez];
}

// ---------- woodland mansions ----------
const MANSION = { CW: 5, CD: 3, S: 5, FLOOR: 5 };
function buildMansion(p, b) {
  const { CW, CD, S, FLOOR } = MANSION, Y = p.y, rnd = rng(p.seed);
  const t0 = turned(b, p.x - 13, p.z - 8, 0), t = t0;
  const PL = B.DARK_PLANKS, LG = B.DARK_LOG;
  const WIDTH = CW * S, DEPTH = CD * S;                                  // wall lines at 0, 5, ..., 25 and 0, 5, 10, 15
  t.fill(-1, Y + 1, -1, WIDTH + 1, Y + 24, DEPTH + 1, AIR);
  t.fill(0, Y, 0, WIDTH, Y, DEPTH, B.COBBLE);
  const stairOf = f => (f === 0 ? [2, 1] : [0, 1]);                       // the stairs up from each floor
  const RING = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]];
  const rooms = [], chestRooms = [];
  for (let f = 0; f < 3; f++) {
    const F = Y + f * FLOOR;
    const slab = F + FLOOR;                                              // the ceiling of this floor
    // outer walls and the ceiling slab
    for (let u = 0; u <= WIDTH; u++) for (let v = 0; v <= DEPTH; v++) {
      const outer = u === 0 || v === 0 || u === WIDTH || v === DEPTH;
      t.set(u, slab, v, PL);
      if (outer) for (let y = F + 1; y <= F + 4; y++) {
        const post = u % 5 === 0 && v % 5 === 0;
        const window = !post && y >= F + 2 && y <= F + 3 && (u % 5 === 2 || u % 5 === 3 || v % 5 === 2 || v % 5 === 3);
        t.set(u, y, v, post ? LG : window ? B.GLASS : PL);
      }
    }
    // interior walls between cells, with doors on a spanning tree (+ a few extra)
    const seen = Array.from({ length: CW }, () => Array(CD).fill(false));
    const open = new Set();                                              // "c,r,E" or "c,r,S": a door east/south of the cell
    const stack = [[Math.floor(rnd() * CW), Math.floor(rnd() * CD)]];
    seen[stack[0][0]][stack[0][1]] = true;
    while (stack.length) {
      const [c, r] = stack[stack.length - 1];
      const nb = [[c + 1, r, 'E', c, r], [c - 1, r, 'E', c - 1, r], [c, r + 1, 'S', c, r], [c, r - 1, 'S', c, r - 1]].filter(([a, d]) => a >= 0 && d >= 0 && a < CW && d < CD && !seen[a][d]);
      if (!nb.length) { stack.pop(); continue; }
      const [a, d, dirn, kc, kr] = nb[Math.floor(rnd() * nb.length)];
      open.add(`${kc},${kr},${dirn}`);
      seen[a][d] = true;
      stack.push([a, d]);
    }
    for (let c = 0; c < CW; c++) for (let r = 0; r < CD; r++) { if (c < CW - 1 && rnd() < 0.2) open.add(`${c},${r},E`); if (r < CD - 1 && rnd() < 0.2) open.add(`${c},${r},S`); }
    for (let c = 0; c < CW; c++) for (let r = 0; r < CD; r++) {
      if (c < CW - 1) {                                                  // wall to the east at u = (c + 1) * 5
        const u = (c + 1) * S;
        for (let v = r * S + 1; v <= r * S + 4; v++) for (let y = F + 1; y <= F + 4; y++) {
          const door = open.has(`${c},${r},E`) && (v === r * S + 2 || v === r * S + 3) && y <= F + 3;
          t.set(u, y, v, door ? AIR : PL);
        }
      }
      if (r < CD - 1) {
        const v = (r + 1) * S;
        for (let u = c * S + 1; u <= c * S + 4; u++) for (let y = F + 1; y <= F + 4; y++) {
          const door = open.has(`${c},${r},S`) && (u === c * S + 2 || u === c * S + 3) && y <= F + 3;
          t.set(u, y, v, door ? AIR : PL);
        }
      }
    }
    for (let c = 1; c < CW; c++) for (let r = 1; r < CD; r++) t.fill(c * S, F + 1, r * S, c * S, F + 4, r * S, LG);   // pillars where walls meet
    // front door (floor 0): two blocks wide in the middle of the v = 0 wall
    if (f === 0) { t.fill(12, Y + 1, 0, 13, Y + 3, 0, AIR); t.fill(12, Y, -1, 13, Y, -2, B.PATH); t.fill(12, Y + 1, -2, 13, Y + 4, -1, AIR); t.fill(11, Y, -2, 14, Y, -1, B.COBBLE); }
    // rooms: furniture in the corners of the cell interior
    for (let c = 0; c < CW; c++) for (let r = 0; r < CD; r++) {
      const u0 = c * S + 1, v0 = r * S + 1;
      const sc = stairOf(f), isStairs = c === sc[0] && r === sc[1] && f < 2;
      rooms.push({ f, c, r, x: t.w(u0 + 1, v0 + 1)[0], z: t.w(u0 + 1, v0 + 1)[1], y: F + 1 });
      if (isStairs) continue;
      const kind = rnd();
      const corners = [[u0, v0], [u0 + 3, v0], [u0, v0 + 3], [u0 + 3, v0 + 3]];
      if (kind < 0.25) { for (let k = 0; k < 2; k++) { const [u, v] = corners[k]; t.fill(u, F + 1, v, u, F + 2, v, B.BOOKSHELF); } }
      else if (kind < 0.45) { t.set(corners[2][0], F + 1, corners[2][1], B.BED); t.set(corners[3][0], F + 1, corners[3][1], B.CRAFTING); }
      else if (kind < 0.62) { const [u, v] = corners[rnd() < 0.5 ? 2 : 3]; t.set(u, F + 1, v, B.CHEST_MANSION); { const [cx, cz] = t.w(u, v); chestRooms.push([cx, F + 1, cz]); } }
      else if (kind < 0.75) { t.set(corners[0][0], F + 1, corners[0][1], B.BARREL); }
      if (rnd() < 0.5) t.set(u0 + 1, slab, v0 + 1, B.GLOWSTONE);
    }
    // the stairs to the next floor: a ring of steps round a pillar in the stair cell, holes in the slab above
    if (f < 2) {
      const u0 = stairOf(f)[0] * S + 1, v0 = stairOf(f)[1] * S + 1;
      RING.forEach(([a, d], i) => {
        const k = i >= 1 && i <= 5 ? i : 0;
        if (k) t.fill(u0 + a, F + 1, v0 + d, u0 + a, F + k, v0 + d, PL);
        if (i >= 2 && i <= 4) t.set(u0 + a, slab, v0 + d, AIR);
      });
      t.fill(u0 + 1, F + 1, v0 + 1, u0 + 1, slab, v0 + 1, LG);          // the pillar
    }
  }
  // a roof: three stepped layers over the top floor, glowstone in the ridge
  const roofY = Y + 3 * FLOOR;
  for (let k = 0; k < 3; k++) t.fill(k * 2, roofY + 1 + k, k * 2, WIDTH - k * 2, roofY + 1 + k, DEPTH - k * 2, k === 2 ? B.PURPLE_ROOF : B.COBBLE);
  // flowers by the door and lanterns
  t.set(11, Y + 1, -2, B.GLOWSTONE); t.set(14, Y + 1, -2, B.GLOWSTONE);
  rooms.sort((a, c) => a.f - c.f || a.c - c.c || a.r - c.r);
  const usable = rooms.filter(r => !(r.f < 2 && r.c === stairOf(r.f)[0] && r.r === stairOf(r.f)[1]));
  const pickRooms = (n, minFloor) => { const pool = usable.filter(r => r.f >= minFloor); const out = []; for (let i = 0; i < n && pool.length; i++) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]); return out; };
  p.info.evokers = pickRooms(2, 1).map(r => [r.x + 0.5, r.y, r.z + 0.5]);
  p.info.vindicators = pickRooms(5, 0).map(r => [r.x + 0.5, r.y, r.z + 0.5]);
  p.info.chests = chestRooms;
  const [dx, dz] = t.w(12, -4);
  p.info.stand = [dx, Y + 1, dz];
  p.info.door = t.w(12, 0);
}

// ---------- mineshafts ----------
function buildMineshaft(p, b, col) {
  const Y = p.y, rnd = rng(p.seed);
  const carve = (cx, cz, alongX) => {                                    // one cell of a tunnel: 5 wide, 3 high
    for (let w = -2; w <= 2; w++) {
      const x = alongX ? cx : cx + w, z = alongX ? cz + w : cz;
      b.set(x, Y, z, rnd() < 0.2 ? B.PLANKS : B.STONE);
      for (let y = Y + 1; y <= Y + 3; y++) b.set(x, y, z, AIR);
    }
  };
  const cells = [];
  const tunnel = (x0, z0, len, dx, dz, chestAtEnd) => {
    const alongX = dx !== 0;
    for (let i = 0; i < len; i++) {
      const x = x0 + dx * i, z = z0 + dz * i;
      carve(x, z, alongX);
      if (rnd() < 0.8) b.set(x, Y + 1, z, alongX ? B.RAIL_EW : B.RAIL_NS);
      if (i % 5 === 2) {                                                 // supports: posts at the sides and a beam over the top
        for (const w of [-2, 2]) { const sx = alongX ? x : x + w, sz = alongX ? z + w : z; b.set(sx, Y + 1, sz, B.WOOD); b.set(sx, Y + 2, sz, B.WOOD); }
        for (let w = -2; w <= 2; w++) b.set(alongX ? x : x + w, Y + 3, alongX ? z + w : z, B.PLANKS);
        if (rnd() < 0.3) b.set(x, Y + 3, z, B.GLOWSTONE);
      } else if (rnd() < 0.04) b.set(x + (alongX ? 0 : 1), Y + 2, z + (alongX ? 1 : 0), B.COBWEB);
      if (i % 7 === 0) cells.push([x, Y + 1, z]);
    }
    if (chestAtEnd) {
      const x = x0 + dx * (len - 1), z = z0 + dz * (len - 1);
      b.set(x, Y + 1, z, B.CHEST_MINE);
      p.info.chests.push([x, Y + 1, z]);
    }
  };
  p.info.chests = [];
  const half = 26;
  tunnel(p.x - half, p.z, 2 * half + 1, 1, 0, false);                    // the main tunnel along x
  const branches = 3 + Math.floor(rnd() * 3);
  for (let i = 0; i < branches; i++) {
    const bx = p.x - half + 8 + Math.floor(rnd() * (2 * half - 16));
    const dz = rnd() < 0.5 ? -1 : 1;
    tunnel(bx, p.z + dz * 3, 8 + Math.floor(rnd() * 12), 0, dz, true);
    for (let w = 1; w <= 3; w++) { carve(bx, p.z + dz * w, false); }
    carve(bx, p.z + dz * 3, false);
  }
  // the stairs up to the surface from the west end of the main tunnel
  let fy = Y + 1;
  p.info.entrance = null;
  for (let i = 0; i < 40; i++) {
    const x = p.x - half - 1 - i, g = col(x, p.z).h;
    for (let w = -1; w <= 1; w++) {
      b.set(x, fy, p.z + w, B.PLANKS);
      for (let y = fy + 1; y <= Math.min(TOP, fy + 3); y++) b.set(x, y, p.z + w, AIR);
    }
    if (fy >= g) { p.info.entrance = [x, g + 1, p.z]; break; }
    fy++;
  }
  p.info.spots = cells;
  p.info.stand = p.info.entrance || [p.x - half, Y + 1, p.z];
}

const BUILDERS = {
  village: buildVillage, outpost: buildOutpost, monument: buildMonument, shipwreck: buildShipwreck, treasure: buildTreasure,
  desert_temple: buildDesertTemple, jungle_temple: buildJungleTemple, mansion: buildMansion,
  mineshaft: (p, b) => buildMineshaft(p, b, p.colFn),
  ...Object.fromEntries(Object.entries(MCP_BUILDERS).map(([kind, fn]) => [kind, (p, b) => fn(p, b, turned(b, p.x, p.z, p.dir), rng(p.seed))])),
};
