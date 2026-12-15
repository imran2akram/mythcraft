// More Minecraft-style structures (see structures.js, which runs them like the others): ocean ruins, igloos with a secret
// basement, trail ruins (buried loot) and desert wells. This file holds the site finders (where one may stand) and the
// builders (what it looks like). Nothing here needs Three.js. Helpers from structures.js come in as arguments.
import { B } from './blocks.js';

// Biome numbers (see BIOME in world.js).
const PLAINS = 0, FOREST = 1, DESERT = 2, SNOW = 3, JUNGLE = 4, OCEAN = 6, DARK_FOREST = 16, BIRCH = 17, TAIGA = 18, CORAL = 21;
const SEA = 20;
const AIR = B.AIR;
const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];

export const MCP_STRUCT_IDS = ['ocean_ruins', 'igloo', 'trail_ruins', 'desert_well'];
export const MCP_STRUCT_NAMES = { ocean_ruins: 'Ocean Ruins', igloo: 'Igloo', trail_ruins: 'Trail Ruins', desert_well: 'Desert Well' };
export const MCP_LOCATE_NAMES = {
  ocean_ruins: 'ocean_ruins', ocean_ruin: 'ocean_ruins', igloo: 'igloo', trail_ruins: 'trail_ruins', trail_ruin: 'trail_ruins',
  desert_well: 'desert_well', well: 'desert_well',
};
// region: size of the square each site is picked in. R: how far it reaches from its middle (see KINDS in structures.js).
export const MCP_KINDS = {
  ocean_ruins: { region: 320, R: 8, prob: 0.85, tries: 40 },
  igloo:       { region: 288, R: 7, prob: 0.85, tries: 40 },
  trail_ruins: { region: 352, R: 10, prob: 0.8, tries: 40 },
  desert_well: { region: 192, R: 4, prob: 0.9, tries: 30 },
};

// ---------- where they go ----------
// `h` has col(x, z) -> { h, biome, top }, sample(x, z, r, step, options) -> { hs, spread } | null, nearKingdom(x, z, r).
export function mcpFinders(h) {
  const { col, sample } = h;
  return {
    ocean_ruins(p) {
      if (![OCEAN, CORAL].includes(col(p.x, p.z).biome)) return null;         // not under the ice sheet of a frozen ocean
      if (h.nearKingdom && h.nearKingdom(p.x, p.z, 40)) return null;
      const s = sample(p.x, p.z, 6, 3, { hmin: 6, hmax: SEA - 3, biomes: [OCEAN, CORAL], frac: 0.85 });
      if (!s || s.spread > 3) return null;
      return { y: Math.max(...s.hs) };
    },
    igloo(p) {
      if (![SNOW, TAIGA].includes(col(p.x, p.z).biome)) return null;
      const s = sample(p.x, p.z, 5, 2, { hmin: SEA + 3, hmax: 34, biomes: [SNOW, TAIGA], frac: 0.85 });
      if (!s || s.spread > 2) return null;
      return { y: median(s.hs), flat: { r: 7, blend: 4, to: 8 } };
    },
    trail_ruins(p) {
      if (![FOREST, TAIGA, BIRCH, DARK_FOREST, JUNGLE, PLAINS].includes(col(p.x, p.z).biome)) return null;
      const s = sample(p.x, p.z, 8, 4, { hmin: SEA + 2, hmax: 34, biomes: [FOREST, TAIGA, BIRCH, DARK_FOREST, JUNGLE, PLAINS], frac: 0.7 });
      if (!s || s.spread > 5) return null;
      return { y: median(s.hs), flat: { r: 9, blend: 5, to: 6 } };
    },
    desert_well(p) {
      if (col(p.x, p.z).biome !== DESERT) return null;
      const s = sample(p.x, p.z, 3, 1, { hmin: SEA + 2, hmax: 34, biomes: [DESERT], frac: 1 });
      if (!s || s.spread > 2) return null;
      return { y: median(s.hs), flat: { r: 4, blend: 3, to: 6 } };
    },
  };
}

// ---------- what they look like ----------
// Every builder draws into `b` with the helpers `t` (a turned drawing helper), `rnd` and the site `p`, and fills p.info
// (chests, stand: a spot to stand at).

// Ocean ruins: a broken ring of mossy stone with a pillar and a chest, on the sea floor.
function buildOceanRuins(p, b, t, rnd) {
  const Y = p.y, MC = B.MOSSY_COBBLE, C = B.COBBLE;
  for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) {
    const edge = Math.max(Math.abs(u), Math.abs(v));
    t.set(u, Y, v, rnd() < 0.5 ? MC : C);                              // the floor
    if (edge === 4 && u !== 0 && v !== 0 && rnd() < 0.8) t.fill(u, Y + 1, v, u, Y + 1 + Math.floor(rnd() * 4), v, rnd() < 0.5 ? MC : B.PRISM_BRICKS);
  }
  for (const [u, v] of [[-2, -2], [2, 2], [-2, 2], [2, -2]]) if (rnd() < 0.8) t.fill(u, Y + 1, v, u, Y + 2 + Math.floor(rnd() * 3), v, B.PRISM_BRICKS);
  t.set(0, Y + 1, 0, B.CHEST_SHIP);
  t.set(0, Y + 1, 1, B.SEA_LANTERN);
  const [cx, cz] = t.w(0, 0);
  p.info.chests = [[cx, Y + 1, cz]];
  const [sx, sz] = t.w(0, -5);
  p.info.stand = [sx, Math.min(SEA, Y + 4), sz];
}

// Igloos: a snow dome with a bed, a table and a chest, and under the floor a hatch (a plank block) to a stair down to a
// stone basement with a brewing stand and a loot chest.
function buildIgloo(p, b, t, rnd) {
  const Y = p.y, S = B.SNOW;
  for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) {
    const d = Math.hypot(u, v);
    if (d <= 3.6) t.set(u, Y, v, S);                                   // the floor
    for (let y = 1; y <= 4; y++) {                                     // the dome: a shell one block thick
      const r = Math.hypot(d, y - 0.5);
      if (r <= 3.8 && r > 2.6) t.set(u, Y + y, v, S);
      else if (r <= 2.6 && d <= 3.6) t.set(u, Y + y, v, AIR);
    }
  }
  t.set(0, Y + 1, 4, AIR); t.set(0, Y + 2, 4, AIR);                    // the door
  t.set(0, Y + 1, 3, AIR); t.set(0, Y + 2, 3, AIR);
  t.set(-2, Y + 1, -2, B.BED);
  t.set(2, Y + 1, -2, B.CRAFTING);
  t.set(-2, Y + 1, 2, B.CHEST_VILLAGE);
  // the secret basement: 5 x 5 and 3 high, under the floor. A plank hatch at (1, 0) hides a scaffolding shaft down to it.
  t.fill(-3, Y - 5, -3, 3, Y - 1, 3, B.COBBLE);
  t.fill(-2, Y - 4, -2, 2, Y - 2, 2, AIR);
  t.set(1, Y, 0, B.PLANKS);                                            // the hatch: it looks different on purpose
  t.fill(1, Y - 4, 0, 1, Y - 1, 0, B.SCAFFOLDING);                     // climb down (jump up, sneak down)
  t.set(-2, Y - 4, -2, B.BREWING_STAND);
  t.set(2, Y - 4, 2, B.CHEST_VILLAGE);
  t.set(-2, Y - 4, 2, B.CHEST_TEMPLE);
  t.set(2, Y - 4, -2, B.GOLD_BLOCK);
  const at = (u, y, v) => { const [x, z] = t.w(u, v); return [x, y, z]; };
  p.info.chests = [at(-2, Y + 1, 2)];                                  // the one you can see
  p.info.secret = [at(2, Y - 4, 2), at(-2, Y - 4, 2)];                 // the basement chests, behind the hatch
  p.info.basement = [...t.w(1, 0), Y];
  const [sx, sz] = t.w(0, 5);
  p.info.stand = [sx, Y + 1, sz];
}

// Trail ruins: old terracotta-brick walls and dark planks, half buried in gravel, with loot chests under the gravel.
function buildTrailRuins(p, b, t, rnd) {
  const Y = p.y, chests = [];
  const bricks = [B.CLAY_BRICK, B.TERRA_ORANGE, B.TERRA_RED, B.TERRA_WHITE];
  for (let u = -6; u <= 6; u++) for (let v = -6; v <= 6; v++) {
    const d = Math.hypot(u, v);
    if (d > 6.4) continue;
    if (rnd() < 0.55) t.set(u, Y, v, B.GRAVEL);                        // patches of gravel
    const edge = Math.max(Math.abs(u), Math.abs(v));
    if (edge === 5 && u !== 0 && v !== 0 && rnd() < 0.7) {   // broken walls, partly sunk into the ground
      t.fill(u, Y - 1, v, u, Y + Math.floor(rnd() * 4), v, bricks[Math.floor(rnd() * 4)]);
    }
  }
  for (const [u, v] of [[-3, -3], [3, 3], [3, -3], [-3, 3]]) t.fill(u, Y - 1, v, u, Y + 1 + Math.floor(rnd() * 3), v, B.DARK_PLANKS);
  // chests: one in the open in the middle, and one or two buried under the gravel (dig for them!)
  t.set(0, Y + 1, 0, B.CHEST_TEMPLE);
  const [mx, mz] = t.w(0, 0);
  chests.push([mx, Y + 1, mz]);
  p.info.buried = [];
  for (const [u, v] of [[2, -1], [-2, 1]].slice(0, 1 + (rnd() < 0.5 ? 1 : 0))) {
    t.set(u, Y - 2, v, B.CHEST_TEMPLE);
    t.fill(u, Y - 1, v, u, Y, v, B.GRAVEL);
    const [cx, cz] = t.w(u, v);
    p.info.buried.push([cx, Y - 2, cz]);
  }
  p.info.chests = chests;
  const [sx, sz] = t.w(0, -7);
  p.info.stand = [sx, Y + 1, sz];
}

// Desert wells: a sandstone base with a pool of water in the middle, four posts and a roof, and a buried chest under it.
function buildDesertWell(p, b, t) {
  const Y = p.y, S = B.SANDSTONE;
  t.fill(-2, Y - 3, -2, 2, Y - 1, 2, S);
  t.fill(-2, Y, -2, 2, Y, 2, S);
  t.fill(-1, Y, -1, 1, Y, 1, B.WATER);                                 // the pool
  t.fill(0, Y - 1, 0, 0, Y - 1, 0, B.WATER);
  t.fill(-1, Y - 2, -1, 1, Y - 2, 1, B.WATER);
  t.set(0, Y - 3, 0, B.CHEST_TEMPLE);                                  // a chest at the bottom, under the water
  for (const [u, v] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) t.fill(u, Y + 1, v, u, Y + 3, v, S);
  t.fill(-2, Y + 4, -2, 2, Y + 4, 2, S);
  t.fill(-1, Y + 1, -1, 1, Y + 3, 1, AIR);
  const [cx, cz] = t.w(0, 0);
  p.info.chests = [[cx, Y - 3, cz]];
  const [sx, sz] = t.w(0, -4);
  p.info.stand = [sx, Y + 1, sz];
}

export const MCP_BUILDERS = { ocean_ruins: buildOceanRuins, igloo: buildIgloo, trail_ruins: buildTrailRuins, desert_well: buildDesertWell };
