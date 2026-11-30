// The Moon: a grey cratered world with low gravity, no day sky and a Moon Base with a glass dome here and there.
// Pure functions of the seed (no Three.js), so the same seed always makes the same Moon and tests can run in Node.
// world.js calls `moonChunk` to fill a chunk and the find functions for /locate.
import { B } from './blocks.js';

export const MOON_BASE_REGION = 160, MOON_BASE_R = 8;
export const MOON_GRAVITY = 0.3;            // the Moon pulls 0.3 times as hard (main.js multiplies gravity by this)
const CRATER_CELL = 28;
const GLASS = B.GLASS;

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

// The crater (if any) of one grid cell: { x, z, r, d }.
function craterIn(seed, cx, cz) {
  if (hash2(cx, cz, seed + 301) > 0.75) return null;
  return {
    x: cx * CRATER_CELL + 4 + Math.floor(hash2(cx, cz, seed + 302) * (CRATER_CELL - 8)),
    z: cz * CRATER_CELL + 4 + Math.floor(hash2(cx, cz, seed + 303) * (CRATER_CELL - 8)),
    r: 4 + Math.floor(hash2(cx, cz, seed + 304) * 6),
    d: 2 + Math.floor(hash2(cx, cz, seed + 305) * 3),
  };
}

// Ground height of a Moon column: gentle hills, bowl-shaped craters with a raised rim.
export function moonHeight(seed, x, z) {
  let h = 20 + Math.floor(noise2(x / 40, z / 40, seed + 300) * 8 + noise2(x / 12, z / 12, seed + 306) * 3);
  const cx0 = Math.floor(x / CRATER_CELL), cz0 = Math.floor(z / CRATER_CELL);
  for (let cz = cz0 - 1; cz <= cz0 + 1; cz++) for (let cx = cx0 - 1; cx <= cx0 + 1; cx++) {
    const c = craterIn(seed, cx, cz);
    if (!c) continue;
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.r) h -= Math.round(c.d * (1 - (d / c.r) * (d / c.r)));
    else if (d < c.r + 1.5) h += 1;
  }
  return Math.max(6, Math.min(40, h));
}

// ---------- Moon Bases ----------
const baseCache = new Map();
// At most one base per area; flat enough ground is not needed because the base levels its own footprint.
export function moonBaseIn(seed, rx, rz) {
  const k = `${seed}:${rx},${rz}`;
  if (baseCache.has(k)) return baseCache.get(k);
  let base = null;
  if (hash2(rx, rz, seed + 320) < 0.7) {
    const x = rx * MOON_BASE_REGION + 24 + Math.floor(hash2(rx, rz, seed + 321) * (MOON_BASE_REGION - 48));
    const z = rz * MOON_BASE_REGION + 24 + Math.floor(hash2(rx, rz, seed + 322) * (MOON_BASE_REGION - 48));
    // the floor sits at the middle's ground height, but not in a deep crater
    let y = 0;
    for (const [dx, dz] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]]) y = Math.max(y, moonHeight(seed, x + dx, z + dz));
    base = { x, z, y, chest: { x: x + 3, y: y + 1, z: z + 3 } };
  }
  baseCache.set(k, base);
  return base;
}

// The nearest Moon Base to x, z, looking a few areas out. null if there is none.
export function findMoonBase(seed, x, z) {
  const rx0 = Math.floor(x / MOON_BASE_REGION), rz0 = Math.floor(z / MOON_BASE_REGION);
  let best = null, bd = Infinity;
  for (let ring = 0; ring <= 4 && !best; ring++) {
    for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
      if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring) continue;
      const b = moonBaseIn(seed, rx, rz);
      const d = b ? Math.hypot(b.x - x, b.z - z) : Infinity;
      if (d < bd) { bd = d; best = b; }
    }
  }
  return best;
}

// Build one base: level the ground, a floor of panels, a glass dome with a door on the +x side, a lamp, a table, a bed and a chest.
function placeBase(b, put) {
  const R = MOON_BASE_R;
  for (let dx = -R - 1; dx <= R + 1; dx++) for (let dz = -R - 1; dz <= R + 1; dz++) {
    const d = Math.hypot(dx, dz);
    if (d > R + 1) continue;
    for (let y = b.y - 3; y < b.y; y++) put(b.x + dx, y, b.z + dz, B.MOON_ROCK);
    put(b.x + dx, b.y, b.z + dz, d <= R ? B.MOON_PANEL : B.MOON_DUST);
    for (let y = b.y + 1; y <= b.y + R + 2; y++) put(b.x + dx, y, b.z + dz, B.AIR);
  }
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) for (let dy = 1; dy <= R; dy++) {
    const d = Math.sqrt(dx * dx + dz * dz + dy * dy);
    if (d < R - 1 || d >= R) continue;
    const door = dx >= R - 2 && Math.abs(dz) <= 1 && dy <= 3;           // airlock on the +x side
    if (!door) put(b.x + dx, b.y + dy, b.z + dz, GLASS);
  }
  // panel ring at the foot of the dome, and a doorway frame
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    const d = Math.hypot(dx, dz);
    if (d >= R - 1 && d < R && !(dx >= R - 2 && Math.abs(dz) <= 1)) put(b.x + dx, b.y + 1, b.z + dz, B.MOON_PANEL);
  }
  for (let dz = -2; dz <= 2; dz += 4) for (let dy = 1; dy <= 4; dy++) put(b.x + R - 1, b.y + dy, b.z + dz, B.MOON_PANEL);
  for (let dz = -2; dz <= 2; dz++) put(b.x + R - 1, b.y + 4, b.z + dz, B.MOON_PANEL);
  put(b.x, b.y + 1, b.z, B.MOON_PANEL); put(b.x, b.y + 2, b.z, B.MOON_PANEL); put(b.x, b.y + 3, b.z, B.GLOWSTONE);   // a lamp post
  put(b.x - 3, b.y + 1, b.z - 3, B.CRAFTING);
  put(b.x - 3, b.y + 1, b.z + 3, B.BED);
  put(b.x - 4, b.y + 1, b.z, B.BOOKSHELF);
  put(b.chest.x, b.chest.y, b.chest.z, B.LAIR_CHEST);
  for (let i = R + 1; i <= R + 6; i++) {                                              // a path from the door
    put(b.x + i, b.y, b.z, B.MOON_PANEL);
    for (let y = b.y + 1; y <= b.y + 3; y++) put(b.x + i, y, b.z, B.AIR);
  }
}

// Fill one 16 x 16 chunk of the Moon. `put(x, y, z, id)` ignores anything outside the chunk.
export function moonChunk(seed, x0, z0, size, put) {
  for (let lz = 0; lz < size; lz++) for (let lx = 0; lx < size; lx++) {
    const x = x0 + lx, z = z0 + lz, h = moonHeight(seed, x, z);
    put(x, 0, z, B.BEDROCK);
    for (let y = 1; y <= h; y++) {
      let id = y === h || (y === h - 1 && hash2(x, z, seed + 310) < 0.5) ? B.MOON_DUST : B.MOON_ROCK;
      if (y < h - 1) {
        const r = hash3(x, y, z, seed + 311);
        if (r < 0.016) id = B.MOON_CHEESE_ORE;
        else if (r < 0.022 && y < 18) id = B.IRON;
        else if (r < 0.0235 && y < 10) id = B.DIAMOND;
        else if (r < 0.0255 && y < 14) id = B.CRYSTAL_ORE;
      }
      put(x, y, z, id);
    }
  }
  const r0x = Math.floor((x0 - MOON_BASE_R - 2) / MOON_BASE_REGION), r1x = Math.floor((x0 + size + MOON_BASE_R + 2) / MOON_BASE_REGION);
  const r0z = Math.floor((z0 - MOON_BASE_R - 2) / MOON_BASE_REGION), r1z = Math.floor((z0 + size + MOON_BASE_R + 2) / MOON_BASE_REGION);
  for (let rz = r0z; rz <= r1z; rz++) for (let rx = r0x; rx <= r1x; rx++) {
    const b = moonBaseIn(seed, rx, rz);
    if (b) placeBase(b, put);
  }
}
