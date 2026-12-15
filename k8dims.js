// K8 Magic and powers: the "Long Ago" dimension (a prehistoric jungle with volcanoes, reached by the Time Travel portal) and the Enchanted
// Forest patches of the Overworld. Pure functions of the seed (no Three.js), so Node tests can use them. H = 48, SEA = 20.
import { B } from './blocks.js';
import { K8_B } from './k8blocks.js';

export const LONGAGO = 'longago';
export const LONGAGO_NAME = 'Long Ago', LONGAGO_ICON = '🦕';
export const LONGAGO_TEXT = 'A prehistoric jungle with volcanoes, long, long ago. Step back into the portal to go home.';
export const LONGAGO_LOOK = { sky: 0xe8c890, ambient: 0xfff0d0, light: 0.7, stars: false };
const SEA = 20;

function hash2(x, z, s) {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise2(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi, s), b = hash2(xi + 1, zi, s), c = hash2(xi, zi + 1, s), d = hash2(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ---------- Long Ago ----------
const VOLCANO_CELL = 96;
// The volcano of a 96-block cell, or null: { x, z, r (foot radius), top (height of the rim) }.
export function volcanoOf(seed, cx, cz) {
  if (hash2(cx, cz, seed + 801) > 0.45) return null;
  return { x: cx * VOLCANO_CELL + 20 + Math.floor(hash2(cx, cz, seed + 802) * 56), z: cz * VOLCANO_CELL + 20 + Math.floor(hash2(cx, cz, seed + 803) * 56), r: 18 + Math.floor(hash2(cx, cz, seed + 804) * 8), top: 40 };
}
// Ground height at x, z (volcanoes rise from the hills).
export function longagoHeight(seed, x, z) {
  let h = 23 + noise2(x / 34, z / 34, seed + 805) * 9 + noise2(x / 11, z / 11, seed + 806) * 2.5;
  const cx = Math.floor(x / VOLCANO_CELL), cz = Math.floor(z / VOLCANO_CELL);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const v = volcanoOf(seed, cx + dx, cz + dz);
    if (!v) continue;
    const d = Math.hypot(x - v.x, z - v.z);
    if (d < v.r) h = Math.max(h, 24 + (v.top - 24) * (1 - d / v.r) ** 0.8);
  }
  return Math.min(44, Math.floor(h));
}
const jungleTree = (seed, x, z) => (hash2(x, z, seed + 807) < 0.035 ? 6 + Math.floor(hash2(x, z, seed + 808) * 5) : 0);

export function longagoChunk(seed, x0, z0, size, put) {
  const hs = [];
  for (let lz = 0; lz < size; lz++) for (let lx = 0; lx < size; lx++) {
    const x = x0 + lx, z = z0 + lz, h = longagoHeight(seed, x, z), cx = Math.floor(x / VOLCANO_CELL), cz = Math.floor(z / VOLCANO_CELL);
    hs.push(h);
    let near = null;                                         // the volcano this column is on, if any
    for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1; dx++) {
      const v = volcanoOf(seed, cx + dx, cz + dz);
      if (v && Math.hypot(x - v.x, z - v.z) < v.r * 0.85) { near = { v, d: Math.hypot(x - v.x, z - v.z) }; break; }
    }
    put(x, 0, z, B.BEDROCK);
    for (let y = 1; y <= h; y++) {
      let id = B.STONE;
      if (y === h) id = near && h > 30 ? (hash2(x, z, seed + 809) < 0.3 ? B.MAGMA_BLOCK : B.BASALT) : h <= SEA ? B.SAND : B.GRASS;
      else if (y >= h - 3) id = near && h > 30 ? B.BASALT : h <= SEA ? B.SAND : B.DIRT;
      put(x, y, z, id);
    }
    if (near && near.d < 4.5) for (let y = Math.max(26, h - 2); y <= near.v.top; y++) put(x, y, z, y <= 36 ? B.LAVA : 0);       // the crater
    if (h < SEA) for (let y = h + 1; y <= SEA; y++) put(x, y, z, B.WATER);                                                     // lagoons
    else if (!near && h > SEA && hash2(x, z, seed + 810) < 0.05) put(x, h + 1, z, hash2(x, z, seed + 811) < 0.5 ? B.FLOWER_YELLOW : B.FLOWER_PINK);
  }
  // giant jungle trees (leaves first, so trunks win), including leaves that reach in from the next chunk
  for (let z = z0 - 3; z < z0 + size + 3; z++) for (let x = x0 - 3; x < x0 + size + 3; x++) {
    const n = jungleTree(seed, x, z);
    if (!n) continue;
    const h = longagoHeight(seed, x, z);
    if (h <= SEA + 1 || h > 30) continue;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -1; dy <= 1; dy++) {
      if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy) > 3) continue;
      put(x + dx, h + n + dy, z + dz, B.LEAVES);
    }
    for (let i = 1; i <= n; i++) put(x, h + i, z, B.WOOD);
  }
}

// ---------- the Enchanted Forest patch (Overworld) ----------
const PATCH_CELL = 160;
// The patch of a cell, or null: { x, z, r }.
export function patchOf(seed, cx, cz) {
  if (hash2(cx, cz, seed + 821) > 0.4) return null;
  return { x: cx * PATCH_CELL + 30 + Math.floor(hash2(cx, cz, seed + 822) * 100), z: cz * PATCH_CELL + 30 + Math.floor(hash2(cx, cz, seed + 823) * 100), r: 14 + Math.floor(hash2(cx, cz, seed + 824) * 10) };
}
export function inPatch(seed, x, z) {
  const cx = Math.floor(x / PATCH_CELL), cz = Math.floor(z / PATCH_CELL);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const p = patchOf(seed, cx + dx, cz + dz);
    if (p && Math.hypot(x - p.x, z - p.z) < p.r) return true;
  }
  return false;
}
// Glowing trees, pink flowers and a Fairy Ring at the heart. `col(x, z)` gives { h, top } of the ground (world.js columnInfo).
export function enchantedForestChunk(seed, x0, z0, size, put, col) {
  for (let z = z0 - 3; z < z0 + size + 3; z++) for (let x = x0 - 3; x < x0 + size + 3; x++) {
    if (!inPatch(seed, x, z)) continue;
    const info = col(x, z);
    if (!info || info.h <= SEA + 1 || info.top !== B.GRASS) continue;
    const r = hash2(x, z, seed + 825);
    if (r < 0.045) {                                           // a glowing tree
      const n = 4 + Math.floor(hash2(x, z, seed + 826) * 3);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -1; dy <= 1; dy++) {
        if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy) > 3) continue;
        put(x + dx, info.h + n + dy, z + dz, K8_B.ENCHANTED_LEAVES);
      }
      for (let i = 1; i <= n; i++) put(x, info.h + i, z, B.WOOD);
    } else if (x >= x0 && x < x0 + size && z >= z0 && z < z0 + size) {
      if (r < 0.12) put(x, info.h + 1, z, B.FLOWER_PINK);
    }
  }
  for (let cz = Math.floor((z0 - 1) / PATCH_CELL); cz <= Math.floor((z0 + size) / PATCH_CELL); cz++) {
    for (let cx = Math.floor((x0 - 1) / PATCH_CELL); cx <= Math.floor((x0 + size) / PATCH_CELL); cx++) {
      const p = patchOf(seed, cx, cz);
      if (!p || p.x < x0 || p.x >= x0 + size || p.z < z0 || p.z >= z0 + size) continue;
      const info = col(p.x, p.z);
      if (info && info.h > SEA + 1 && info.top === B.GRASS) put(p.x, info.h + 1, p.z, K8_B.FAIRY_RING);
    }
  }
}
