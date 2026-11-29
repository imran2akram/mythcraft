import * as THREE from 'three';
import { BLOCKS, B, isSolidId, tileUV } from './blocks.js';

export const W = 96, D = 96, H = 48, SEA = 20;

export const BIOME = { PLAINS: 0, FOREST: 1, DESERT: 2, SNOW: 3, JUNGLE: 4, MOUNTAINS: 5, OCEAN: 6 };
export const BIOME_NAMES = ['Plains', 'Forest', 'Desert', 'Snowy Tundra', 'Jungle', 'Mountains', 'Ocean'];
const GRASS_TINT = [0x8ac55a, 0x6aaa45, 0xc2b060, 0x9fc47a, 0x3fbf3a, 0x8aa070, 0x8ac55a];
const LEAF_TINT = [0x6fb04a, 0x3f8f2f, 0x6fb04a, 0x2e5e4a, 0x2fb02f, 0x5f8f4a, 0x6fb04a];

const data = new Uint8Array(W * D * H);
const biomeMap = new Uint8Array(W * D);
const heightMap = new Uint8Array(W * D);
export const idx = (x, y, z) => x + z * W + y * W * D;
export const inBounds = (x, y, z) => x >= 0 && x < W && y >= 0 && y < H && z >= 0 && z < D;
export const getBlock = (x, y, z) => (inBounds(x, y, z) ? data[idx(x, y, z)] : 0);
export const isSolid = (x, y, z) => isSolidId(getBlock(x, y, z));
export const setBlock = (x, y, z, id) => { if (inBounds(x, y, z)) data[idx(x, y, z)] = id; };
// Positions of every block with one of these ids. Used for redstone.
export function findBlocks(ids) {
  const out = [];
  for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    if (ids.includes(data[idx(x, y, z)])) out.push([x, y, z]);
  }
  return out;
}

export const biomeAt = (x, z) => (inBounds(x, 0, z) ? biomeMap[x + z * W] : BIOME.PLAINS);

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
function placeTree(x, y, z, kind, seed) {
  const r = hash2(x, z, seed);
  const setAir = (px, py, pz, id) => {
    if (inBounds(px, py, pz) && data[idx(px, py, pz)] === 0) data[idx(px, py, pz)] = id;
  };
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

// Superflat: a thin layer of dirt and grass on stone, like Minecraft's Classic Flat preset.
function generateFlat(seed, structures) {
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const col = x + z * W;
    biomeMap[col] = BIOME.PLAINS;
    heightMap[col] = 3;
    data[idx(x, 0, z)] = B.STONE;
    data[idx(x, 1, z)] = B.DIRT;
    data[idx(x, 2, z)] = B.DIRT;
    data[idx(x, 3, z)] = B.GRASS;
  }
  if (structures) placeTrialChambers(seed, 0);
}

// opts.type: 'default', 'flat' (Superflat), 'amplified' (huge mountains) or 'large' (Large Biomes).
// opts.structures: place Trial Chambers (default true).
export function generateWorld(seed = 1, opts = {}) {
  const type = opts.type || 'default';
  const structures = opts.structures !== false;
  data.fill(0);
  if (type === 'flat') { generateFlat(seed, structures); return; }
  const biomeScale = type === 'large' ? 170 : 70;
  const columnTop = new Uint8Array(W * D);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const n1 = noise2(x / 50, z / 50, seed), n2 = noise2(x / 14, z / 14, seed + 1);
    const n3 = noise2(x / 45, z / 45, seed + 2);
    const t = noise2(x / biomeScale, z / biomeScale, seed + 3), m = noise2(x / biomeScale, z / biomeScale, seed + 4);
    let h = type === 'amplified'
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
    const col = x + z * W;
    biomeMap[col] = biome;
    heightMap[col] = h;

    let top = B.GRASS, sub = B.DIRT;
    if (biome === BIOME.OCEAN || h <= SEA + 1 || biome === BIOME.DESERT) { top = B.SAND; sub = B.SAND; }
    else if (biome === BIOME.SNOW) top = B.SNOW;
    else if (biome === BIOME.MOUNTAINS) { top = h >= 40 ? B.SNOW : B.STONE; sub = B.STONE; }

    for (let y = 0; y <= h; y++) {
      let id = B.STONE;
      if (y === h) id = top;
      else if (y >= h - 3) id = sub;
      if (y > 0 && y < h - 3) {
        const r = hash3(x, y, z, seed + 9);
        if (r < 0.02 && y < 14 && hash3(x, y, z, 77) < 0.2) id = B.DIAMOND;
        else if (r < 0.03 && y < 40) id = B.IRON;
        else if (r < 0.07) id = B.COAL;
      }
      if (y > 2 && y < h - 3 && noise3(x / 8, y / 6, z / 8, seed + 7) > 0.66) id = B.AIR;
      if (y === 0) id = B.STONE;
      data[idx(x, y, z)] = id;
    }
    for (let y = h + 1; y <= SEA && h < SEA; y++) data[idx(x, y, z)] = B.WATER;
    columnTop[col] = h;
  }

  // trees and cacti
  for (let z = 4; z < D - 4; z++) for (let x = 4; x < W - 4; x++) {
    const col = x + z * W;
    const h = heightMap[col], biome = biomeMap[col];
    const top = data[idx(x, h, z)];
    const r = hash2(x, z, 555);
    if (biome === BIOME.DESERT && top === B.SAND && r < 0.012) placeTree(x, h, z, 'cactus', seed);
    else if (top === B.GRASS && biome === BIOME.FOREST && r < 0.05) placeTree(x, h, z, 'oak', seed);
    else if (top === B.GRASS && biome === BIOME.PLAINS && r < 0.004) placeTree(x, h, z, 'oak', seed);
    else if (top === B.GRASS && biome === BIOME.JUNGLE && r < 0.05) placeTree(x, h, z, 'jungle', seed);
    else if (top === B.SNOW && biome === BIOME.SNOW && r < 0.025) placeTree(x, h, z, 'pine', seed);
  }
  if (structures) placeTrialChambers(seed, SEA + 2);
}

// A few trial chambers per world: a cobblestone floor with a Trial Spawner in the middle.
// `minH`: lowest ground height allowed (keeps them out of the sea).
function placeTrialChambers(seed, minH) {
  let placed = 0;
  for (let k = 0; k < 40 && placed < 4; k++) {
    const x = 6 + Math.floor(hash2(k, 11, seed + 21) * (W - 12));
    const z = 6 + Math.floor(hash2(k, 13, seed + 22) * (D - 12));
    const h = heightMap[x + z * W];
    if (h < minH || h > H - 6) continue;
    // only on flat ground, so the floor is never a pit you can't climb out of
    let flat = true;
    for (let dx = -3; dx <= 3 && flat; dx++) for (let dz = -3; dz <= 3; dz++) {
      if (Math.abs(heightMap[(x + dx) + (z + dz) * W] - h) > 1) { flat = false; break; }
    }
    if (!flat) continue;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      data[idx(x + dx, h, z + dz)] = B.COBBLE;
      for (let dy = 1; dy <= 4; dy++) data[idx(x + dx, h + dy, z + dz)] = 0;
    }
    data[idx(x, h + 1, z)] = B.TRIAL_SPAWNER;
    placed++;
  }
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
    const x = cx + dx, y = cy + dy, z = cz + dz;
    if (y > 0 && inBounds(x, y, z) && data[idx(x, y, z)] !== 0) { data[idx(x, y, z)] = 0; changed = true; }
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

let scene = null, solidMesh = null, waterMesh = null, solidMat = null, waterMat = null;
export function initRender(s, sMat, wMat) { scene = s; solidMat = sMat; waterMat = wMat; }

export function rebuildMesh() {
  const solid = newBucket(), water = newBucket();
  for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const id = data[idx(x, y, z)];
    if (!id) continue;
    const biome = biomeMap[x + z * W];
    const bk = BLOCKS[id].liquid ? water : solid;
    for (const f of FACES) {
      const nb = getBlock(x + f.n[0], y + f.n[1], z + f.n[2]);
      if (BLOCKS[id].liquid) {
        if (nb === id || isSolidId(nb)) continue;
      } else if (isSolidId(nb)) continue;
      addFace(bk, x, y, z, f, id, biome);
    }
  }
  const replace = (old, bk, mat) => {
    if (old) { old.geometry.dispose(); scene.remove(old); }
    if (bk.ind.length === 0) return null;
    const m = new THREE.Mesh(toGeometry(bk), mat);
    scene.add(m);
    return m;
  };
  solidMesh = replace(solidMesh, solid, solidMat);
  waterMesh = replace(waterMesh, water, waterMat);
}

export function findSpawn() {
  const c = Math.floor(W / 2), cz = Math.floor(D / 2);
  for (let r = 0; r < 48; r += 2) {
    for (let a = 0; a < 16; a++) {
      const x = Math.round(c + Math.cos(a / 16 * Math.PI * 2) * r);
      const z = Math.round(cz + Math.sin(a / 16 * Math.PI * 2) * r);
      if (!inBounds(x, 0, z) || x < 2 || z < 2 || x >= W - 2 || z >= D - 2) continue;
      const y = surfaceY(x, z);
      if (y > SEA && getBlock(x, y, z) !== B.LEAVES) return { x, y: y + 1, z };
    }
  }
  return { x: c, y: surfaceY(c, cz) + 1, z: cz };
}

// ---------- saving ----------
// Blocks as run-length pairs [id, count, id, count, ...]. A world is mostly air, so this is small.
export function exportBlocks() {
  const out = [];
  let prev = data[0], run = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === prev) run++;
    else { out.push(prev, run); prev = data[i]; run = 1; }
  }
  out.push(prev, run);
  return out;
}

export function importBlocks(pairs) {
  let i = 0;
  for (let k = 0; k < pairs.length; k += 2) {
    data.fill(pairs[k], i, i + pairs[k + 1]);
    i += pairs[k + 1];
  }
}
