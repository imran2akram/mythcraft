// Three more dimensions, as pure functions of the seed (no Three.js, so Node tests can use them):
//   upside  the Upside-down World: the land hangs from the sky like a mirror image, with a sea of cloud below. Gravity is normal.
//   dream   the Dream World: pastel floating islands joined by cloud stepping stones, with slow falling
//   crystal the Crystal World: caverns of glowing ground and crystals, all the way up
// world.js calls the *Chunk functions to fill a chunk. Each dimension has its own portal frame block (see mythblocks.js).
import { B } from './blocks.js';
import { PLATFORM, PLATFORM_NAME, PLATFORM_ICON, PLATFORM_TEXT, PLATFORM_LOOK } from './platformdim.js';      // the Platform World
import { LONGAGO, LONGAGO_NAME, LONGAGO_ICON, LONGAGO_TEXT, LONGAGO_LOOK } from './k8dims.js';      // the Time Travel dimension "Long Ago"
import { BEDROCK_DIM, BEDROCK_TITLE, BEDROCK_ICON, BEDROCK_TEXT, BEDROCK_LOOK } from './bedrockdim.js';      // the Bedrock Dimension

export const MYTH_DIMS = ['upside', 'dream', 'crystal', LONGAGO, BEDROCK_DIM, PLATFORM];
export const MYTH_DIM_NAMES = { upside: 'the Upside-down World', dream: 'the Dream World', crystal: 'the Crystal World', [LONGAGO]: LONGAGO_NAME, [BEDROCK_DIM]: 'the Bedrock Dimension', [PLATFORM]: PLATFORM_NAME };
export const MYTH_DIM_TITLES = { upside: 'Upside-down World', dream: 'Dream World', crystal: 'Crystal World', [LONGAGO]: LONGAGO_NAME, [BEDROCK_DIM]: BEDROCK_TITLE, [PLATFORM]: PLATFORM_NAME };
export const MYTH_DIM_ICONS = { upside: '🙃', dream: '☁️', crystal: '💎', [LONGAGO]: LONGAGO_ICON, [BEDROCK_DIM]: BEDROCK_ICON, [PLATFORM]: PLATFORM_ICON };
export const MYTH_DIM_TEXT = {
  upside: 'The land hangs from the sky! Walk on the clouds below it. Step back into the portal to go home.',
  dream: 'Pastel islands float in the sky and you fall slowly. Hop across the clouds. Step back into the portal to go home.',
  crystal: 'Caverns of glowing crystals. Step back into the portal to go home.',
  [LONGAGO]: LONGAGO_TEXT,
  [BEDROCK_DIM]: BEDROCK_TEXT,
  [PLATFORM]: PLATFORM_TEXT,
};
// Sky, fog and light for each dimension (main.js uses these): sky colour, ambient colour, ambient strength, stars.
export const MYTH_LOOK = {
  upside: { sky: 0xe8a070, ambient: 0xfff0e0, light: 0.62, stars: false },
  dream: { sky: 0xf4d4ee, ambient: 0xfff4ff, light: 0.78, stars: true },
  crystal: { sky: 0x0e2a3a, ambient: 0xc8f8ff, light: 0.62, stars: false },
  [LONGAGO]: LONGAGO_LOOK,
  [BEDROCK_DIM]: BEDROCK_LOOK,
  [PLATFORM]: PLATFORM_LOOK,
};
// Dream World: you fall slowly (no fall damage), and the main loop moves you back to an island if you fall out.
export const DREAM_GRAVITY = 0.35, DREAM_FALL_SPEED = 5;
export const gravityMulOf = dim => (dim === 'dream' ? DREAM_GRAVITY : 1);
export const UPSIDE_FLOOR = 6;               // the top block of the cloud sea in the Upside-down World

function hash2(x, z, s) {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const hash3 = (x, y, z, s) => hash2(x + Math.imul(y, 7919), z, s);
function noise2(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi, s), b = hash2(xi + 1, zi, s), c = hash2(xi, zi + 1, s), d = hash2(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function noise3(x, y, z, s) {
  const yi = Math.floor(y), f = y - yi, t = f * f * (3 - 2 * f);
  const a = noise2(x + yi * 17.3, z - yi * 9.1, s), b = noise2(x + (yi + 1) * 17.3, z - (yi + 1) * 9.1, s);
  return a + (b - a) * t;
}

// ---------- the Upside-down World ----------
// Where the underside of the hanging land is, at x, z: the lowest solid block. 46 or 47 means just a thin sky ceiling.
export function upsideBottom(seed, x, z) {
  const h = 22 + noise2(x / 38, z / 38, seed + 501) * 22 + noise2(x / 13, z / 13, seed + 502) * 5;     // a mirrored hill height
  return Math.min(45, 47 - Math.max(0, Math.floor((h - 18) * 0.8)));
}
// A hanging tree: its trunk grows down from the underside. Returns the trunk length, or 0 for no tree here.
const upsideTree = (seed, x, z) => (hash2(x, z, seed + 503) < 0.012 ? 4 + Math.floor(hash2(x, z, seed + 504) * 3) : 0);

export function upsideChunk(seed, x0, z0, size, put) {
  for (let lz = 0; lz < size; lz++) for (let lx = 0; lx < size; lx++) {
    const x = x0 + lx, z = z0 + lz, yb = upsideBottom(seed, x, z);
    put(x, 0, z, B.BEDROCK);
    for (let y = 1; y <= UPSIDE_FLOOR; y++) put(x, y, z, B.CLOUD);                   // the sea of cloud below
    if (hash2(x, z, seed + 505) < 0.03) put(x, UPSIDE_FLOOR + 1, z, hash2(x, z, seed + 506) < 0.5 ? B.FLOWER_PINK : B.FLOWER_YELLOW);
    for (let y = yb; y <= 47; y++) {
      let id = B.STONE;
      if (y === 47) id = B.BEDROCK;
      else if (y === yb) id = B.SKY_GRASS;
      else if (y <= yb + 2) id = B.DIRT;
      else {
        const r = hash3(x, y, z, seed + 507);
        id = r < 0.012 ? B.COAL : r < 0.017 ? B.IRON : r < 0.0185 ? B.DIAMOND : r < 0.021 ? B.GOLD_ORE : B.STONE;
      }
      put(x, y, z, id);
    }
  }
  // hanging trees, including leaves that reach in from the next chunk
  for (let z = z0 - 3; z < z0 + size + 3; z++) for (let x = x0 - 3; x < x0 + size + 3; x++) {
    const n = upsideTree(seed, x, z);
    if (!n) continue;
    const yb = upsideBottom(seed, x, z);
    for (let i = 1; i <= n; i++) put(x, yb - i, z, B.WOOD);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) {
      if (Math.abs(dx) + Math.abs(dz) + dy > 3 || (dx === 0 && dz === 0 && dy === 0)) continue;
      put(x + dx, yb - n - dy, z + dz, B.LEAVES, true);
    }
  }
}

// ---------- the Dream World ----------
const DREAM_CELL = 24;
const DREAM_ROCKS = [B.DREAM_PINK, B.DREAM_BLUE, B.DREAM_MINT];
// The island of one grid cell: { x, z, y, r, rock } or null. Cell 0,0 always has one (you arrive there).
export function dreamIsland(seed, cx, cz) {
  const home = cx === 0 && cz === 0;
  if (!home && hash2(cx, cz, seed + 511) > 0.85) return null;
  const j = home ? 0 : 5;
  return {
    x: cx * DREAM_CELL + 12 + (home ? 0 : Math.floor((hash2(cx, cz, seed + 512) - 0.5) * 2 * j)),
    z: cz * DREAM_CELL + 12 + (home ? 0 : Math.floor((hash2(cx, cz, seed + 513) - 0.5) * 2 * j)),
    y: home ? 24 : 18 + Math.floor(hash2(cx, cz, seed + 514) * 10),
    r: home ? 8 : 5 + Math.floor(hash2(cx, cz, seed + 515) * 4),
    rock: DREAM_ROCKS[Math.floor(hash2(cx, cz, seed + 516) * 3)],
  };
}
// The nearest island to x, z: the top of it is where you stand. Used to arrive in the Dream World and to catch you if you fall out.
export function nearestDreamSpot(seed, x, z) {
  const cx0 = Math.floor(x / DREAM_CELL), cz0 = Math.floor(z / DREAM_CELL);
  let best = null, bd = Infinity;
  for (let cz = cz0 - 2; cz <= cz0 + 2; cz++) for (let cx = cx0 - 2; cx <= cx0 + 2; cx++) {
    const i = dreamIsland(seed, cx, cz), d = i ? Math.hypot(i.x - x, i.z - z) : Infinity;
    if (d < bd) { bd = d; best = i; }
  }
  return best && { x: best.x, y: best.y + 1, z: best.z, floor: best.y };
}

// One island: a flat pastel top, a body of cloud that narrows towards the bottom, a lollipop tree and flowers.
function dreamIslandBlocks(i, seed, put) {
  const R = i.r;
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
    const d = Math.hypot(dx, dz);
    if (d > R) continue;
    const depth = Math.ceil((R - d) * 0.7);                 // the underside narrows
    for (let k = 0; k <= Math.min(depth, 6); k++) put(i.x + dx, i.y - k, i.z + dz, k === 0 ? i.rock : B.CLOUD);
    for (let y = i.y + 1; y <= i.y + 9; y++) put(i.x + dx, y, i.z + dz, B.AIR);       // clear room above
    if (k0(i, dx, dz, seed) && d < R - 1 && !(Math.abs(dx) <= 1 && Math.abs(dz) <= 1)) put(i.x + dx, i.y + 1, i.z + dz, (dx + dz) & 1 ? B.FLOWER_PINK : B.FLOWER_YELLOW);
  }
  if (i.r < 8) {                                            // a lollipop tree (not on the arrival island)
    for (let h = 1; h <= 3; h++) put(i.x + 2, i.y + h, i.z - 2, B.WOOL);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) {
      if (Math.abs(dx) + Math.abs(dz) + dy > 3) continue;
      put(i.x + 2 + dx, i.y + 4 + dy, i.z - 2 + dz, (i.rock === B.DREAM_BLUE ? B.LOLLIPOP_BLUE : B.LOLLIPOP_PINK));
    }
  }
}
const k0 = (i, dx, dz, seed) => hash2(i.x + dx, i.z + dz, seed + 517) < 0.12;

// Cloud stepping stones from an island towards the next cell's island (east and south): a 3 x 3 pad every 3 blocks.
function dreamPads(a, b, put) {
  const dist = Math.hypot(b.x - a.x, b.z - a.z), n = Math.floor((dist - a.r - b.r) / 3);
  for (let k = 1; k <= n; k++) {
    const t = (a.r + 1.5 + k * 3) / dist, x = Math.round(a.x + (b.x - a.x) * t), z = Math.round(a.z + (b.z - a.z) * t);
    const y = Math.round(a.y + (b.y - a.y) * t);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      put(x + dx, y, z + dz, B.CLOUD);
      for (let h = 1; h <= 4; h++) put(x + dx, y + h, z + dz, B.AIR);
    }
  }
}

export function dreamChunk(seed, x0, z0, size, put) {
  const c0x = Math.floor((x0 - 14) / DREAM_CELL), c1x = Math.floor((x0 + size + 14) / DREAM_CELL);
  const c0z = Math.floor((z0 - 14) / DREAM_CELL), c1z = Math.floor((z0 + size + 14) / DREAM_CELL);
  for (let cz = c0z; cz <= c1z + 1; cz++) for (let cx = c0x; cx <= c1x + 1; cx++) {
    const i = dreamIsland(seed, cx, cz);
    if (!i) continue;
    if (cx <= c1x && cz <= c1z) dreamIslandBlocks(i, seed, put);
    for (const [ex, ez] of [[1, 0], [0, 1]]) {
      const j = dreamIsland(seed, cx + ex, cz + ez);
      if (j && cx <= c1x && cz <= c1z) dreamPads(i, j, put);
    }
  }
  // (a bedrock floor far below, so there is no hole in the world's bottom; the main loop catches you before you reach it)
  for (let lz = 0; lz < size; lz++) for (let lx = 0; lx < size; lx++) put(x0 + lx, 0, z0 + lz, B.BEDROCK);
}

// ---------- the Crystal World ----------
const GEMS = [B.CRYSTAL_BLUE, B.CRYSTAL_PINK, B.AMETHYST_BLOCK, B.CALCITE];
// Is this block hollow (cavern air)? Big rooms from two layers of smooth noise.
const isHollow = (seed, x, y, z) => y > 1 && y < 46 && (noise3(x / 15, y / 7, z / 15, seed + 521) < 0.4 || noise3(x / 24 + 50, y / 11, z / 24, seed + 522) < 0.3);

export function crystalChunk(seed, x0, z0, size, put) {
  for (let lz = 0; lz < size; lz++) for (let lx = 0; lx < size; lx++) {
    const x = x0 + lx, z = z0 + lz;
    put(x, 0, z, B.BEDROCK);
    put(x, 47, z, B.BEDROCK);
    for (let y = 1; y < 47; y++) {
      if (isHollow(seed, x, y, z)) continue;                 // air (the chunk starts empty)
      const r = hash3(x, y, z, seed + 523);
      const open = (dy) => isHollow(seed, x, y + dy, z);
      let id = B.STONE;
      if (open(1) && y > 1) id = B.GLOW_GROUND;              // the floor of a cavern glows
      else if (open(-1) && r < 0.35) id = GEMS[Math.floor(hash3(x, y, z, seed + 524) * GEMS.length)];     // crystals on the ceiling
      else if (r < 0.05) id = GEMS[Math.floor(hash3(x, y, z, seed + 525) * GEMS.length)];
      else if (r < 0.058) id = B.DIAMOND;
      else if (r < 0.066) id = B.CRYSTAL_ORE;
      else if (r < 0.074) id = B.GOLD_ORE;
      put(x, y, z, id);
    }
    // crystal spikes on cavern floors
    for (let y = 2; y < 45; y++) {
      if (!isHollow(seed, x, y, z) || isHollow(seed, x, y - 1, z) || hash3(x, y, z, seed + 526) > 0.05) continue;
      put(x, y, z, B.AMETHYST_CLUSTER);
    }
  }
}
