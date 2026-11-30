import { B } from './blocks.js';

// Mythical places: 14 super-rare structures in the Overworld (Labyrinth, Olympus, Asgard, ...).
// Each place has its own salt, and every 1024 x 1024 area holds one candidate of each, in its own 256 x 256 slot
// (the slots are shuffled per area), so places never sit on top of each other. A candidate only exists if the
// land (or sea) there suits it. Sites are worked out once per area and cached. A chunk then asks `blockAt` for
// the blocks of its own columns only, so generation stays cheap.

export const PLACE_IDS = ['labyrinth', 'olympus', 'asgard', 'vanaheim', 'folkvangr', 'valhalla', 'atlantis',
  'avalon', 'camelot', 'el_dorado', 'xibalba', 'pyramid_of_ra', 'kunlun', 'babylon'];
export const PLACE_NAMES = {
  labyrinth: 'Labyrinth', olympus: 'Mount Olympus', asgard: 'Asgard', vanaheim: 'Vanaheim', folkvangr: 'Folkvangr',
  valhalla: 'Valhalla', atlantis: 'Atlantis', avalon: 'Avalon', camelot: 'Camelot', el_dorado: 'El Dorado',
  xibalba: 'Xibalba', pyramid_of_ra: 'Pyramid of Ra', kunlun: 'Mount Kunlun', babylon: 'Babylon',
};
// The name as used in a sentence: "the Labyrinth", "Asgard".
export const placeTitle = id => (id === 'labyrinth' || id === 'pyramid_of_ra' ? 'the ' : '') + PLACE_NAMES[id];

const AREA = 1024, SLOT = 256, MARGIN = 56, JITTER = 144, TRIES = 12;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const AIR = B.AIR;
const SEA = 20;

// ---------- small helpers ----------
const sq = (a, b, ha, hb) => Math.abs(a) <= ha && Math.abs(b) <= hb;
const edge = (a, b) => Math.max(Math.abs(a), Math.abs(b));

function rng(seed) {                       // small seeded random numbers, 0 to 1
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The 8 cells round the middle of a spiral stair, in walking order, as [dx, dz].
const SPIRAL = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]];
// A 3 x 3 spiral stair: a pillar in the middle and one step per block of height. n is the height above the
// first step, top the highest step. Returns -1 outside the 3 x 3.
function spiral(a, b, n, top, mat) {
  if (Math.abs(a) > 1 || Math.abs(b) > 1 || n < 0 || n > top + 4) return -1;
  if (a === 0 && b === 0) return n <= top ? mat : AIR;
  const k = SPIRAL.findIndex(c => c[0] === a && c[1] === b);
  return n <= top && n % 8 === k ? mat : AIR;
}

// Flattened ground: below the floor fills up to it, the top block, and clear air above (this also removes trees).
function pad(p, h, gh, inside, top, sub, clear = 14) {
  if (!inside) return -1;
  if (h < 0) return p.y + h > gh ? sub : -1;
  if (h === 0) return top;
  return h <= clear ? AIR : -1;
}

// A tapered cloud island: 4 layers, with `top` as the surface block.
function island(h, r, R, top) {
  if (h > 0 || h < -3 || r > R + 2 * h) return -1;
  return h === 0 ? top : B.CLOUD;
}

// A pitched roof over a hall |u| <= hu: layer k has half-width hv - k.
function roof(u, v, h, h0, hu, hv, mat, alt) {
  const k = h - h0;
  if (k < 0 || Math.abs(u) > hu || Math.abs(v) > hv - k) return -1;
  return alt && (u + k) % 2 ? alt : mat;
}

// ---------- the labyrinth ----------
const MAZE_N = 13, MAZE_ARENA = [5, 7];
// A perfect maze by recursive backtracker. open.right[c][r]: passage from cell (c, r) to (c + 1, r).
function makeMaze(seed) {
  const rnd = rng(seed), N = MAZE_N;
  const right = Array.from({ length: N }, () => Array(N).fill(false));
  const down = Array.from({ length: N }, () => Array(N).fill(false));
  const seen = Array.from({ length: N }, () => Array(N).fill(false));
  const stack = [[Math.floor(N / 2), N - 1]];
  seen[stack[0][0]][stack[0][1]] = true;
  while (stack.length) {
    const [c, r] = stack[stack.length - 1];
    const next = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen[a][b]);
    if (!next.length) { stack.pop(); continue; }
    const [a, b] = next[Math.floor(rnd() * next.length)];
    if (a !== c) right[Math.min(a, c)][r] = true; else down[c][Math.min(b, r)] = true;
    seen[a][b] = true;
    stack.push([a, b]);
  }
  return { right, down };
}

// Maze block at lx, lz (0 to 39): 'wall', 'pillar' or 'floor'.
function mazeCell(p, lx, lz) {
  const N = MAZE_N, ax = lx % 3, az = lz % 3, [lo, hi] = MAZE_ARENA;
  if (!p.maze) p.maze = makeMaze(p.seed);
  const inArena = (c, r) => c >= lo && c <= hi && r >= lo && r <= hi;
  if (ax === 0 && az === 0) return 'pillar';
  if (ax !== 0 && az !== 0) return 'floor';
  if (ax === 0) {                                   // wall line between cell k - 1 and k, along z
    const k = lx / 3, r = Math.floor(lz / 3);
    if (k === 0) return 'wall';
    if (k === N) return 'wall';
    return p.maze.right[k - 1][r] || (inArena(k - 1, r) && inArena(k, r)) ? 'floor' : 'wall';
  }
  const k = lz / 3, c = Math.floor(lx / 3);         // wall line between cell k - 1 and k, along x
  if (k === 0) return 'wall';
  if (k === N) return c === Math.floor(N / 2) ? 'floor' : 'wall';        // the entrance
  return p.maze.down[c][k - 1] || (inArena(c, k - 1) && inArena(c, k)) ? 'floor' : 'wall';
}

function labyrinthBlock(p, u, v, h, dx, dz, gh) {
  const lx = dx + 20, lz = dz + 20;
  if (lx >= 0 && lx < 40 && lz >= 0 && lz < 40) {
    const c = mazeCell(p, lx, lz);
    if (h === 0) return dx >= -1 && dx <= 0 && dz >= -1 && dz <= 0 ? B.GOLD_BLOCK : (lx + lz) % 7 === 0 ? B.COBBLE : B.STONE_BRICKS;
    if (c === 'floor') return h <= 14 ? AIR : -1;
    const outer = lx === 0 || lz === 0 || lx === 39 || lz === 39;
    const top = c === 'pillar' && lx > 15 && lx < 24 && lz > 15 && lz < 24 ? 6 : outer ? 5 : 4;
    if (h > top) return h <= 14 ? AIR : -1;
    if (h === top && top === 6) return B.GLOWSTONE;
    return (lx * 7 + lz * 13 + h) % 5 === 0 ? B.MOSSY_BRICKS : B.STONE_BRICKS;
  }
  return pad(p, h, gh, dx >= -22 && dx <= 21 && dz >= -22 && dz <= 21, B.GRASS, B.DIRT);
}

// ---------- sky places ----------
function olympusBlock(p, u, v, h, dx, dz) {
  const r = Math.hypot(dx, dz);
  const isl = island(h, r, 14, B.CLOUD);
  if (isl !== -1) return isl;
  if (h >= 1 && h <= 11) {
    if (h === 1 && sq(u + 3, v, 1, 1)) return B.GOLD_BLOCK;                         // the throne's dais
    if (h === 1 && sq(u, v, 9, 7)) return B.MARBLE;
    const col = (Math.abs(u) === 8 && v % 2 === 0 && Math.abs(v) <= 6) || (Math.abs(v) === 6 && u % 2 === 0 && Math.abs(u) <= 8);
    if (h <= 8 && col) return B.MARBLE;
    if (h <= 8 && sq(u, v, 5, 3)) {                                                  // the inner room
      if (Math.abs(u) === 5 || Math.abs(v) === 3) return u === 5 && Math.abs(v) <= 1 && h <= 3 ? AIR : B.MARBLE;
      if (h === 8) return B.MARBLE;
      if (h === 7 && u === 0 && v === 0) return B.GLOWSTONE;
      return AIR;
    }
    if (h === 9 && sq(u, v, 9, 7)) return B.MARBLE;
    if (h === 10 && sq(u, v, 7, 5)) return B.MARBLE;
    if (h === 11 && sq(u, v, 5, 3)) return B.MARBLE;
    if (h <= 8 && sq(u, v, 9, 7)) return AIR;
  }
  return -1;
}

function asgardBlock(p, u, v, h, dx, dz) {
  const r = Math.hypot(dx, dz);
  const isl = island(h, r, 16, r <= 15 ? B.GRASS : B.CLOUD);
  if (isl !== -1 && !(h === 0 && sq(u, v, 8, 5))) return isl;
  if (h === 0 && sq(u, v, 8, 5)) return B.MARBLE;                                    // hall floor
  if (h >= 1 && h <= 4 && sq(u, v, 8, 5)) {
    if (h === 1 && sq(u + 6, v, 1, 1)) return B.GOLD_BLOCK;                           // throne
    if (Math.abs(u) === 8 || Math.abs(v) === 5) {
      if (u === 8 && Math.abs(v) <= 1 && h <= 3) return AIR;                         // the door
      return (u + v) % 3 === 0 ? B.MARBLE : B.GOLD_BLOCK;
    }
    if (h === 4 && v === 0 && u % 4 === 0) return B.GLOWSTONE;
    return AIR;
  }
  const rf = roof(u, v, h, 5, 8, 5, B.GOLD_BLOCK);
  return rf;
}

// ---------- ground places ----------
function treeGrid(p, R, step) {            // one tree per cell of a grid, kept out of the middle
  const g = {}, rnd = rng(p.seed + 5);
  for (let i = -Math.ceil(R / step); i <= Math.ceil(R / step); i++) for (let j = -Math.ceil(R / step); j <= Math.ceil(R / step); j++) {
    const tx = i * step + Math.floor(rnd() * step) - 2, tz = j * step + Math.floor(rnd() * step) - 2, th = 5 + Math.floor(rnd() * 3);
    g[`${i},${j}`] = Math.hypot(tx, tz) < 8 || Math.hypot(tx, tz) > R - 3 ? null : { tx, tz, th };
  }
  return g;
}

function vanaheimBlock(p, u, v, h, dx, dz, gh) {
  const R = 18, r = Math.hypot(dx, dz);
  if (r > R) return -1;
  if (h >= 1 && h <= 11) {
    if (!p.trees) p.trees = treeGrid(p, R, 7);
    const ci = Math.round(dx / 7), cj = Math.round(dz / 7);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      const t = p.trees[`${i},${j}`];
      if (!t) continue;
      if (dx === t.tx && dz === t.tz && h <= t.th) return B.WOOD;
      const d2 = (dx - t.tx) ** 2 + (dz - t.tz) ** 2 + (h - t.th - 1) ** 2;
      if (d2 <= 10) return B.LEAVES;
    }
  }
  for (let k = 0; k < 6; k++) {                                                      // circle of mossy pillars
    const a = k * Math.PI / 3;
    if (dx === Math.round(Math.cos(a) * 5) && dz === Math.round(Math.sin(a) * 5) && h >= 1 && h <= 5) return h === 5 ? B.GLOWSTONE : B.MOSSY_BRICKS;
  }
  if (h === 0 && r <= 3.5) return B.MOSSY_BRICKS;
  if (h === 1 && sq(dx, dz, 1, 1)) return B.MOSSY_BRICKS;                            // the altar
  return pad(p, h, gh, true, B.GRASS, B.DIRT);
}

function folkvangrBlock(p, u, v, h, dx, dz, gh) {
  const R = 20, r = Math.hypot(dx, dz);
  if (r > R) return -1;
  if (sq(u, v, 7, 4)) {                                                              // Freyja's hall
    if (h === 0) return B.PLANKS;
    if (h >= 1 && h <= 3 && (Math.abs(u) === 7 || Math.abs(v) === 4)) {
      if (u === 7 && Math.abs(v) <= 1 && h <= 3) return AIR;
      return (u + v) % 3 === 0 ? B.WOOD : B.PLANKS;
    }
    if (h >= 1 && h <= 3) return h === 3 && u % 3 === 0 && v === 0 ? B.GLOWSTONE : AIR;
  }
  const rf = roof(u, v, h, 4, 7, 4, B.FLOWER_PINK);
  if (rf !== -1) return rf;
  const roll = p.seedHash(p.x + dx, p.z + dz);                                       // the flower field
  return pad(p, h, gh, true, roll < 0.4 ? B.FLOWER_PINK : roll < 0.7 ? B.FLOWER_YELLOW : B.GRASS, B.DIRT);
}

function valhallaBlock(p, u, v, h, dx, dz, gh) {
  if (sq(u, v, 14, 7)) {
    if (h === 0) return B.PLANKS;
    const wall = Math.abs(u) === 14 || Math.abs(v) === 7;
    if (h >= 1 && h <= 4) {
      if (wall) {
        if (u === 14 && Math.abs(v) <= 1 && h <= 3) return AIR;                      // the great door
        if (h === 3 && Math.abs(v) === 7 && u % 2 === 0) return B.SHIELD;
        return (u + v) % 4 === 0 ? B.WOOD : B.PLANKS;
      }
      if (h === 1 && Math.abs(v) === 3 && Math.abs(u) <= 11) return B.PLANKS;        // long tables
      if (h === 1 && u === -13 && v === 0) return B.GOLD_BLOCK;                      // the high seat
      if (h === 2 && u === -13 && v === 0) return B.GOLD_BLOCK;
      if (h === 4 && Math.abs(v) === 6 && u % 4 === 0) return B.GLOWSTONE;
      return AIR;
    }
  }
  const rf = roof(u, v, h, 5, 14, 7, B.SHIELD, B.GOLD_BLOCK);                       // roof of shields
  if (rf !== -1) return rf;
  return pad(p, h, gh, sq(u, v, 19, 12), B.GRASS, B.DIRT);
}

function camelotBlock(p, u, v, h, dx, dz, gh) {
  const e = edge(u, v), ku = u + 4;                                                  // the keep is a little back
  const inKeep = sq(ku, v, 7, 7);
  if (inKeep) {
    if (h === 0) return B.MARBLE;
    const kEdge = edge(ku, v) === 7;
    if (h >= 1 && h <= 9) {
      if (kEdge) {
        if (u === 3 && Math.abs(v) <= 1 && h <= 3) return AIR;                       // the keep's door
        if (h === 4 && (u + v) % 4 === 0) return AIR;                                // arrow slits
        return B.STONE_BRICKS;
      }
      if (h === 1 && Math.hypot(ku, v) <= 3.5) return Math.hypot(ku, v) < 1 ? B.GOLD_BLOCK : B.PLANKS;   // the Round Table
      if (h === 9 && Math.abs(ku) === 5 && Math.abs(v) === 5) return B.GLOWSTONE;
      return AIR;
    }
    if (h === 10) return B.STONE_BRICKS;
    if (h === 11 && kEdge && (u + v) % 2 === 0) return B.STONE_BRICKS;
  }
  if (e === 19 || (Math.abs(u) >= 17 && Math.abs(v) >= 17 && e <= 19)) {            // walls and corner towers
    const tower = Math.abs(u) >= 17 && Math.abs(v) >= 17;
    if (u === 19 && Math.abs(v) <= 2 && h >= 1 && h <= 4) return AIR;                // the gate
    if (tower && h >= 1 && h <= 9) return h === 5 && (u === 19 || v === 19 || u === -19 || v === -19) ? B.SHIELD : B.STONE_BRICKS;
    if (tower && h === 10 && (u + v) % 2 === 0) return B.STONE_BRICKS;
    if (!tower && h >= 1 && h <= 6) return h === 5 && u === 19 && Math.abs(v) <= 4 ? B.SHIELD : B.STONE_BRICKS;
    if (!tower && h === 7 && (u + v) % 2 === 0) return B.STONE_BRICKS;
  }
  if (h === 0 && Math.abs(v) <= 1 && u > 3 && u <= 19) return B.COBBLE;              // the road to the gate
  return pad(p, h, gh, sq(u, v, 21, 21), B.GRASS, B.DIRT);
}

function elDoradoBlock(p, u, v, h, dx, dz, gh) {
  const half = 10 - h, e = edge(u, v);
  if (h >= 1 && h <= 8 && e <= half) return e === half || e === half - 1 ? B.GOLD_BLOCK : B.MOSSY_BRICKS;
  if (h >= 9 && h <= 11 && Math.abs(u) === 2 && Math.abs(v) === 2) return B.GOLD_BLOCK;   // the temple on top
  if (h === 12 && e <= 2) return B.GOLD_BLOCK;
  if (h >= 9 && h <= 11 && e <= 2) return AIR;
  for (const [cu, cv] of [[13, 13], [13, -13], [-13, 13], [-13, -13]]) {            // four golden houses
    const a = u - cu, b = v - cv;
    if (!sq(a, b, 2, 2) || h < 0) continue;
    if (h === 0) return B.GOLD_BLOCK;
    if (h === 4) return a === 0 && b === 0 ? B.GLOWSTONE : B.GOLD_BLOCK;
    if (h >= 1 && h <= 3) {
      if (edge(a, b) < 2) return AIR;
      const door = (cu > 0 ? a === -2 : a === 2) && b === 0 && h <= 2;
      return door ? AIR : B.GOLD_BLOCK;
    }
  }
  return pad(p, h, gh, sq(u, v, 19, 19), B.GRASS, B.DIRT);
}

function pyramidBlock(p, u, v, h, dx, dz, gh) {
  const half = 16 - h, e = edge(u, v);
  if (h >= 1 && h <= 15 && Math.abs(u) <= 4 && Math.abs(v) <= 3 && h <= 6) {       // the burial chamber
    if (u === -4 && h >= 2 && h <= 4 && (v + h) % 2 === 0) return B.HIEROGLYPH;
    if (h === 1 && v === 0 && u >= -2 && u <= 0) return B.GOLD_BLOCK;                // the sarcophagus
    if (h === 3 && Math.abs(v) === 3 && Math.abs(u) === 2) return B.GLOWSTONE;
    if (h === 1 && v === 0 && u === 2) return -1;                                    // the chest goes here
    return AIR;
  }
  if (h >= 1 && h <= 3 && Math.abs(v) <= 1 && u > 4 && u <= 16) return AIR;         // the way in
  if (h === 0 && Math.abs(v) <= 1 && u > 4 && u <= 18) return B.SANDSTONE;
  if (h === 16 && e === 0) return B.GOLD_BLOCK;
  if (h >= 1 && h <= 15 && e <= half) return e === half && h % 4 === 0 ? B.HIEROGLYPH : B.SANDSTONE;
  if (Math.abs(u - 18) <= 0 && Math.abs(Math.abs(v) - 4) === 0 && h >= 1 && h <= 9) return h === 9 ? B.GOLD_BLOCK : B.SANDSTONE;   // two obelisks
  return pad(p, h, gh, sq(u, v, 19, 19), B.SAND, B.SANDSTONE);
}

function kunlunBlock(p, u, v, h, dx, dz, gh) {
  const R = 26, r = Math.hypot(dx, dz);
  if (r >= R) return -1;
  const sy = Math.min(17, Math.floor(0.9 * (R - r)));                                // height of the slope here
  const ph = h - 17;                                                                 // height above the plateau
  if (sq(u, v, 5, 5) || ph >= 0) {                                                   // the jade palace
    if (ph === 0 && sq(u, v, 4, 4)) return B.MARBLE;
    if (ph >= 1 && ph <= 3 && sq(u, v, 4, 4)) {
      if (edge(u, v) === 4) return u === 4 && Math.abs(v) <= 1 && ph <= 2 ? AIR : (u + v) % 4 === 0 && ph === 2 ? AIR : B.JADE;
      return ph === 3 && Math.abs(u) === 3 && Math.abs(v) === 3 ? B.GLOWSTONE : AIR;
    }
    if (ph === 4 && sq(u, v, 5, 5)) return B.JADE;
    if (ph === 5 && sq(u, v, 3, 3)) return B.JADE;
    if (ph === 6 && sq(u, v, 1, 1)) return B.GOLD_BLOCK;
  }
  if (h > sy || p.y + h <= gh) return -1;
  const path = Math.abs(v) <= 1 && u > 5;                                            // a jade path up the slope
  if (h === sy) return path ? B.JADE : sy >= 8 ? B.SNOW : B.STONE;
  return B.STONE;
}

function babylonBlock(p, u, v, h, dx, dz, gh) {
  const cu = -6;
  const a = u - cu;
  const hs = 3 - u;                                                                  // the stair into the ziggurat
  if (Math.abs(v) <= 1 && u <= 3 && u >= -9) {
    if (h === hs) return B.CLAY_BRICK;
    if (h < hs && h >= 0) return B.CLAY_BRICK;
    if (h > hs && h <= hs + 3) return AIR;
  }
  if (h >= 1 && h <= 12 && edge(a, v) <= 8 - 2 * Math.floor((h - 1) / 4)) {         // three tiers
    const half = 8 - 2 * Math.floor((h - 1) / 4), topLayer = h % 4 === 0, e = edge(a, v);
    if (topLayer && e < half) return B.GRASS;                                        // hanging gardens
    return e === half ? B.BLUE_BRICK : B.CLAY_BRICK;
  }
  if (h >= 5 && h <= 13 && h % 4 === 1 && Math.abs(v) > 1 && edge(a, v) === 7 - 2 * (Math.floor((h - 1) / 4) - 1) && p.seedHash(p.x + dx, p.z + dz) < 0.5) return B.LEAVES;   // bushes
  if (u >= 12 && u <= 14 && Math.abs(v) <= 22) {                                     // the Ishtar Gate and its walls
    const tower = Math.abs(v) >= 3 && Math.abs(v) <= 7;
    const top = tower ? 12 : 8;
    if (Math.abs(v) <= 2 && h >= 1 && h <= (Math.abs(v) === 2 ? 4 : 5)) return AIR;   // the arch
    if (h >= 1 && h <= top) return (h === 4 || h === 7) && v % 3 === 0 ? B.CLAY_BRICK : B.BLUE_BRICK;
    if (h === top + 1 && v % 2 === 0) return B.BLUE_BRICK;
  }
  if (h === 0 && Math.abs(v) <= 3 && u >= -1 && u <= 11) return B.CLAY_BRICK;        // the processional way
  return pad(p, h, gh, sq(u, v, 24, 24), B.GRASS, B.DIRT);
}

// ---------- places in the sea and underground ----------
function atlantisBlock(p, u, v, h, dx, dz, gh) {
  const r = Math.hypot(dx, dz);
  if (r > 27) return -1;
  const y = p.y + h;
  const lowest = Math.min(gh, r <= 21 ? p.y : p.y + Math.ceil((r - 21) * 2.2));     // a round dug-out basin
  if (y < lowest) return -1;
  const b = atlantisCity(p, u, v, h, dx, dz, r);
  if (b !== -1) return b;
  if (y === lowest) return r <= 20 ? B.MARBLE : B.SAND;
  return y <= SEA ? B.WATER : -1;
}

function dome(a, b, h, rad, door) {        // a hollow marble dome with doors on its 4 sides; AIR inside, -1 outside
  const d = Math.sqrt(a * a + b * b + h * h);
  if (h < 0 || d > rad + 0.6) return -1;
  if (d > rad - 1 && h > 0) return door && (Math.abs(a) <= 1 || Math.abs(b) <= 1) && h <= 3 ? AIR : B.MARBLE;
  return h === 0 ? -1 : AIR;
}

function atlantisCity(p, u, v, h, dx, dz, r) {
  if (Math.abs(dx) <= 2 && Math.abs(dz) <= 2 && h >= 1 && h <= 14) {                // the tower stair up to the surface
    const ring = Math.abs(dx) === 2 || Math.abs(dz) === 2;
    if (ring) return h >= 9 ? B.MARBLE : AIR;
    return spiral(dx, dz, h - 1, 13, B.MARBLE);
  }
  if (h === 1 && u === 5 && v === 0) return B.GOLD_BLOCK;                            // the altar
  const big = dome(dx, dz, h, 9, true);
  if (big !== -1) return big;
  for (let k = 0; k < 6; k++) {                                                      // six little houses
    const a = k * Math.PI / 3;
    const hx = dx - Math.round(Math.cos(a) * 16), hz = dz - Math.round(Math.sin(a) * 16);
    const d = dome(hx, hz, h, 4, true);
    if (d !== -1) return d;
  }
  if (r >= 19 && r <= 21 && h >= 1 && h <= 6) {                                      // a ring of 12 pillars
    for (let k = 0; k < 12; k++) {
      const px = Math.round(Math.cos(k * Math.PI / 6) * 20), pz = Math.round(Math.sin(k * Math.PI / 6) * 20);
      if (dx === px && dz === pz) return h === 6 ? B.GLOWSTONE : B.MARBLE;
    }
  }
  return -1;
}

function avalonTop(r) { return SEA + 1 + Math.min(8, Math.floor((17 - r) * 0.8)); }
const AVALON_TREES = [[9, 3], [-8, -5], [2, -10]];

function avalonBlock(p, u, v, h, dx, dz, gh) {
  const r = Math.hypot(dx, dz), y = p.y + h;
  if (r > 26) return -1;
  for (const [tx, tz] of AVALON_TREES) {                                             // apple trees
    const tt = avalonTop(Math.hypot(tx, tz)) + 4;
    if (dx === tx && dz === tz && y > tt - 4 && y <= tt) return B.WOOD;
    if ((dx - tx) ** 2 + (dz - tz) ** 2 + (y - tt) ** 2 <= 6 && !(dx === tx && dz === tz && y <= tt)) return B.LEAVES;
  }
  for (let k = 0; k < 6; k++) {                                                      // the stone circle
    const a = k * Math.PI / 3;
    if (dx === Math.round(Math.cos(a) * 5) && dz === Math.round(Math.sin(a) * 5) && h >= 1 && h <= 3) return B.MOSSY_BRICKS;
  }
  if (h === 1 && dx === 0 && dz === 0) return B.COBBLE;                              // the stone with the sword
  if (r >= 12 && r <= 25 && y === SEA + 4 && p.seedHash(Math.floor(dx / 4), Math.floor(dz / 4)) < 0.3
    && ((dx % 4) + 4) % 4 < 3 && ((dz % 4) + 4) % 4 < 3) return B.CLOUD;            // drifting mist
  if (r < 17) {
    const top = avalonTop(r);
    if (y > gh && y <= top) return y === top ? (r > 14 ? B.SAND : B.GRASS) : y > top - 4 ? B.DIRT : B.STONE;
  }
  return -1;
}

function xibalbaBlock(p, u, v, h, dx, dz, gh) {
  const e = edge(u, v), S = 20;
  const ru = u - S;
  if (Math.abs(v) <= 1 && Math.abs(ru) <= 1) {                                       // the stair up to the surface
    const n = h, top = p.shaftH - p.y;
    const s = spiral(ru, v, n, top, B.JADE);
    if (s !== -1) return s;
  }
  if (Math.abs(v) <= 1 && u >= 16 && u <= S - 2 && h >= 0 && h <= 4) return h === 0 ? B.JADE : AIR;   // tunnel
  if (e > 15) return -1;
  if (h < 0 || h > 10) return -1;
  if (h === 0) return u === -12 && Math.abs(v) <= 12 ? B.LAVA : (u + v) % 2 ? B.MOSSY_BRICKS : B.JADE;
  if (e === 15 || h === 10) {
    if (u === 15 && Math.abs(v) <= 1 && h <= 4) return AIR;
    return h === 5 && (u + v) % 6 === 0 ? B.SOUL_LANTERN : B.MOSSY_BRICKS;
  }
  const half = 8 - h;
  if (h <= 7 && e <= half) return e === half ? B.JADE : B.MOSSY_BRICKS;             // the step pyramid
  if (Math.abs(u) === 11 && Math.abs(v) === 11 && h <= 8) return h === 4 ? B.SOUL_LANTERN : B.JADE;
  return AIR;
}

// ---------- the table of places ----------
// R: half-size of the footprint (a chunk looks at a place only inside it). enter: how close counts as "arrived".
const DEFS = {
  labyrinth:     { R: 24, enter: 22, kind: 'ground', block: labyrinthBlock, chest: [0, 0, 1] },
  olympus:       { R: 14, enter: 15, kind: 'sky', FY: 36, block: olympusBlock, chest: [-3, 0, 2], deck: B.MARBLE, solid: true },
  asgard:        { R: 16, enter: 17, kind: 'sky', FY: 36, block: asgardBlock, chest: [-6, 0, 2], deck: B.RAINBOW, solid: false },
  vanaheim:      { R: 19, enter: 18, kind: 'ground', block: vanaheimBlock, chest: [0, 0, 2], flat: 3 },
  folkvangr:     { R: 21, enter: 20, kind: 'ground', block: folkvangrBlock, chest: [-5, 0, 1], flat: 3 },
  valhalla:      { R: 22, enter: 20, kind: 'ground', block: valhallaBlock, chest: [-12, 0, 1], flat: 4 },
  atlantis:      { R: 28, enter: 26, kind: 'sea', block: atlantisBlock, chest: [5, 0, 2] },
  avalon:        { R: 27, enter: 22, kind: 'island', block: avalonBlock, chest: [0, 0, 2] },
  camelot:       { R: 22, enter: 21, kind: 'ground', block: camelotBlock, chest: [-4, 0, 2], flat: 4 },
  el_dorado:     { R: 20, enter: 19, kind: 'ground', block: elDoradoBlock, chest: [0, 0, 9], flat: 3 },
  xibalba:       { R: 22, enter: 17, kind: 'under', block: xibalbaBlock, chest: [0, 0, 8] },
  pyramid_of_ra: { R: 20, enter: 19, kind: 'ground', block: pyramidBlock, chest: [2, 0, 1], flat: 3 },
  kunlun:        { R: 27, enter: 22, kind: 'peak', block: kunlunBlock, chest: [0, 0, 18] },
  babylon:       { R: 25, enter: 24, kind: 'ground', block: babylonBlock, chest: [-6, 0, 13], flat: 4 },
};
const LAND_MAX = 28;                        // the tallest ground a place is built on (some are 13 blocks high)

// The blocks of the places are made by this: one block (or -1 for "leave what is there") at world x, y, z.
// gh is the ground height of that column.
export function blockAt(p, x, y, z, gh) {
  const d = DEFS[p.id];
  const dx = x - p.x, dz = z - p.z, [ux, uz] = p.dir;
  const u = dx * ux + dz * uz, v = -dx * uz + dz * ux, h = y - p.y;
  const c = d.chest;
  if (h === c[2] && u === c[0] && v === c[1]) return B.MYTHIC_CHEST;
  const b = d.block(p, u, v, h, dx, dz, gh);
  if (b !== -1) return b;
  return p.ramp ? rampBlock(p, d, u, v, y, gh) : -1;
}

// The ramp up to a sky island: 3 wide, one step up per block, starting at the island's edge.
function rampBlock(p, d, u, v, y, gh) {
  const i = u - (d.R - 1);
  if (i < 1 || i > p.ramp || Math.abs(v) > 1) return -1;
  const top = p.y - (i - 1);
  if (y === top) return d.deck;
  if (y > top && y <= top + 4) return AIR;
  return y < top && d.solid && y > gh ? d.deck : -1;
}

// World position of the chest of place p.
export function chestPos(p) {
  const d = DEFS[p.id], [cu, cv, ch] = d.chest, [ux, uz] = p.dir;
  return { x: p.x + cu * ux - cv * uz, y: p.y + ch, z: p.z + cu * uz + cv * ux };
}

// How far a place's blocks reach from its middle: sky islands also have their ramp.
const reachOf = p => DEFS[p.id].R + (p.ramp || 0) + 1;
export const placeEnter = id => DEFS[id].enter;
export const placeKind = id => DEFS[id].kind;
// Sizes the walking test needs: the footprint's half-size and the ramp length.
export const placeReach = reachOf;
export const placeUnderground = id => DEFS[id].kind === 'under';

// ---------- where places are ----------
// env: { seed(), col(x, z) -> { h }, enabled(), hash(x, z, s) }
export function createPlaces(env) {
  const cache = new Map();
  const col = (x, z) => env.col(x, z);

  // Flat dry ground for the whole footprint: returns the middle's height or -1.
  function flatGround(x, z, R, tol, maxH) {
    const h = col(x, z).h;
    if (h < SEA + 2 || h > maxH) return -1;
    for (let a = -R; a <= R; a += 4) for (let b = -R; b <= R; b += 4) {
      const g = col(x + a, z + b).h;
      if (Math.abs(g - h) > tol || g < SEA + 1) return -1;
    }
    return h;
  }
  // Mostly sea: the middle is ocean and nearly all of the footprint is too (land at the rim just gets a lake).
  const mostlySea = (x, z, R, share) => {
    if (col(x, z).h > SEA - 2) return false;
    let sea = 0, all = 0;
    for (let a = -R; a <= R; a += 4) for (let b = -R; b <= R; b += 4) {
      if (Math.hypot(a, b) > R) continue;
      all++;
      if (col(x + a, z + b).h <= SEA - 2) sea++;
    }
    return sea >= all * share;
  };

  // Sky island: nothing tall under it, and a ramp that reaches dry land on one side.
  function skySite(p, d) {
    for (let a = -d.R - 4; a <= d.R + 4; a += 4) for (let b = -d.R - 4; b <= d.R + 4; b += 4) {
      if (col(p.x + a, p.z + b).h > d.FY - 6) return false;
    }
    const start = Math.floor(env.hash(p.x, p.z, env.seed() + 301) * 4);
    for (let k = 0; k < 4; k++) {
      const dir = DIRS[(start + k) % 4];
      for (let i = 1; i <= 30; i++) {
        const g = col(p.x + dir[0] * (d.R - 1 + i), p.z + dir[1] * (d.R - 1 + i)).h, y = d.FY - (i - 1);
        if (g >= y - 1) {
          if (g >= SEA + 2) { p.dir = dir; p.ramp = i; return true; }
          break;
        }
      }
    }
    return false;
  }

  function underSite(p) {
    if (col(p.x, p.z).h < SEA + 4) return false;
    const start = Math.floor(env.hash(p.x, p.z, env.seed() + 302) * 4);
    for (let k = 0; k < 4; k++) {
      const dir = DIRS[(start + k) % 4];
      const sx = p.x + dir[0] * 20, sz = p.z + dir[1] * 20, g = col(sx, sz).h;
      let ok = g >= SEA + 2;
      for (let a = -3; ok && a <= 3; a++) for (let b = -3; ok && b <= 3; b++) if (Math.abs(col(sx + a, sz + b).h - g) > 1) ok = false;
      if (ok) { p.dir = dir; p.shaftH = g; return true; }
    }
    return false;
  }

  // Try to make place `id` at x, z. Returns the place or null.
  function trySite(id, x, z) {
    const d = DEFS[id];
    const p = { id, x, z, y: 0, dir: DIRS[Math.floor(env.hash(x, z, env.seed() + 303) * 4)], seed: Math.floor(env.hash(x, z, env.seed() + 304) * 1e9),
      seedHash: (a, b) => env.hash(a, b, env.seed() + 305) };
    if (id === 'labyrinth') p.dir = [1, 0];
    if (d.kind === 'ground') {
      if (flatGround(x, z, d.R - 2, d.flat || 3, LAND_MAX) < 0) return null;
      p.y = col(x, z).h;
    } else if (d.kind === 'sky') {
      p.y = d.FY;
      if (!skySite(p, d)) return null;
    } else if (d.kind === 'sea') {
      if (!mostlySea(x, z, 27, 0.65)) return null;
      p.y = 6;
    } else if (d.kind === 'island') {
      if (!mostlySea(x, z, 17, 0.8)) return null;
      p.y = avalonTop(0);
    } else if (d.kind === 'peak') {
      const h = col(x, z).h;
      if (h < SEA + 2 || h > 24) return null;
      p.y = h;
    } else if (d.kind === 'under') {
      p.y = 6;
      if (!underSite(p)) return null;
    }
    return p;
  }

  // The place `id` in area (ax, az), or null.
  function inArea(id, ax, az) {
    const k = `${id}|${ax},${az}`;
    if (cache.has(k)) return cache.get(k);
    const seed = env.seed();
    const order = Array.from({ length: 16 }, (_, i) => i).sort((a, b) => env.hash(a, ax * 7919 + az, seed + 300) - env.hash(b, ax * 7919 + az, seed + 300));
    const idx = PLACE_IDS.indexOf(id), slot = order[idx];
    const sx = ax * AREA + (slot % 4) * SLOT, sz = az * AREA + Math.floor(slot / 4) * SLOT;
    let found = null;
    const tries = DEFS[id].kind === 'sea' || DEFS[id].kind === 'island' ? TRIES * 4 : TRIES;
    for (let t = 0; t < tries && !found; t++) {
      const x = sx + MARGIN + Math.floor(env.hash(ax * 31 + t, az, seed + 310 + idx * 13) * JITTER);
      const z = sz + MARGIN + Math.floor(env.hash(ax, az * 31 + t, seed + 311 + idx * 13) * JITTER);
      found = trySite(id, x, z);
    }
    cache.set(k, found);
    return found;
  }

  // Nearest place `id` to x, z, looking up to 4 areas out. null if none (or if places are off).
  function find(id, x, z) {
    if (!env.enabled()) return null;
    let best = null, bd = Infinity;
    const ax0 = Math.floor(x / AREA), az0 = Math.floor(z / AREA);
    for (let ring = 0; ring <= 4 && !best; ring++) {
      for (let az = az0 - ring; az <= az0 + ring; az++) for (let ax = ax0 - ring; ax <= ax0 + ring; ax++) {
        if (Math.max(Math.abs(ax - ax0), Math.abs(az - az0)) !== ring) continue;
        const p = inArea(id, ax, az);
        const dist = p ? Math.hypot(p.x - x, p.z - z) : Infinity;
        if (dist < bd) { bd = dist; best = p; }
      }
    }
    return best;
  }

  // Every place whose footprint reaches within `pad` of x, z.
  function near(x, z, padBy = 0) {
    const out = [];
    if (!env.enabled()) return out;
    for (const id of PLACE_IDS) {
      const r = DEFS[id].R + (DEFS[id].kind === 'sky' ? 32 : 0) + padBy;
      for (let az = Math.floor((z - r) / AREA); az <= Math.floor((z + r) / AREA); az++) {
        for (let ax = Math.floor((x - r) / AREA); ax <= Math.floor((x + r) / AREA); ax++) {
          const p = inArea(id, ax, az);
          if (p && Math.abs(p.x - x) <= reachOf(p) + padBy && Math.abs(p.z - z) <= reachOf(p) + padBy) out.push(p);
        }
      }
    }
    return out;
  }

  // Write the part of every nearby place that lies in this chunk.
  function writeChunk(x0, z0, size, put) {
    for (const p of near(x0 + size / 2, z0 + size / 2, size / 2 + 1)) {
      const R = reachOf(p);
      for (let z = Math.max(z0, p.z - R); z < Math.min(z0 + size, p.z + R + 1); z++) {
        for (let x = Math.max(x0, p.x - R); x < Math.min(x0 + size, p.x + R + 1); x++) {
          const gh = col(x, z).h;
          for (let y = 1; y < 48; y++) {
            const id = blockAt(p, x, y, z, gh);
            if (id !== -1) put(x, y, z, id);
          }
        }
      }
    }
  }

  return { find, near, writeChunk, clear: () => cache.clear() };
}
