import { B } from './blocks.js';

// Big world features made from the seed alone, so every chunk agrees: volcanoes, cave pockets
// (crystal, geode, lush, dripstone) and the Sky Kingdom. world.js calls these while it makes a chunk.
// `put(x, y, z, id, onlyIntoAir)` writes into the chunk being made and ignores anything outside it.

const CHUNK = 16;
function hash2(x, z, s) {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const hash3 = (x, y, z, s) => hash2(x + Math.imul(y, 7919), z, s);
const ckey = (a, b) => `${a},${b}`;
const caches = { volc: new Map(), cave: new Map(), sky: new Map() };
export function resetFeatures() { for (const c of Object.values(caches)) c.clear(); lastVolc = { rx: NaN, rz: NaN, v: null }; }

// Run fn for every x, z that is inside both the chunk and the box.
function eachColumn(x0, z0, minX, maxX, minZ, maxZ, fn) {
  for (let z = Math.max(z0, minZ); z <= Math.min(z0 + CHUNK - 1, maxZ); z++) {
    for (let x = Math.max(x0, minX); x <= Math.min(x0 + CHUNK - 1, maxX); x++) fn(x, z);
  }
}

// ---------- volcanoes ----------
// At most one in each 256 x 256 area, and not in every area. A cone of basalt with a lava crater on top.
export const VOLC_REGION = 256, VOLC_R = 24, VOLC_RIM = 40, VOLC_FLOOR = 33;

export function volcanoIn(seed, rx, rz) {
  const k = ckey(rx, rz);
  if (caches.volc.has(k)) return caches.volc.get(k);
  let v = null;
  if (hash2(rx, rz, seed + 100) < 0.4) {
    v = { x: rx * VOLC_REGION + 40 + Math.floor(hash2(rx, rz, seed + 101) * (VOLC_REGION - 80)),
          z: rz * VOLC_REGION + 40 + Math.floor(hash2(rx, rz, seed + 102) * (VOLC_REGION - 80)) };
  }
  caches.volc.set(k, v);
  return v;
}

// If x, z is on a volcano: how far from its middle, and how tall the cone is there. Otherwise null.
let lastVolc = { rx: NaN, rz: NaN, v: null };       // columns come in runs, so remember the last area looked up
export function volcanoShape(seed, x, z) {
  const rx = Math.floor(x / VOLC_REGION), rz = Math.floor(z / VOLC_REGION);
  if (lastVolc.rx !== rx || lastVolc.rz !== rz) lastVolc = { rx, rz, v: volcanoIn(seed, rx, rz) };
  const v = lastVolc.v;
  if (!v) return null;
  const d = Math.hypot(x - v.x, z - v.z);
  if (d > VOLC_R) return null;
  const cone = d <= 4.5 ? VOLC_FLOOR : VOLC_RIM - Math.max(0, d - 5) * 1.1;
  return { d, cone: Math.round(cone) };
}

// The volcano nearest to x, z (looking a few areas out), as { x, z }. null if none.
export function findVolcano(seed, x, z, maxRing = 6) {
  const rx0 = Math.floor(x / VOLC_REGION), rz0 = Math.floor(z / VOLC_REGION);
  let best = null, bd = Infinity;
  for (let ring = 0; ring <= maxRing && !best; ring++) {
    for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
      if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring) continue;
      const v = volcanoIn(seed, rx, rz);
      const d = v ? Math.hypot(v.x - x, v.z - z) : Infinity;
      if (d < bd) { bd = d; best = v; }
    }
  }
  return best;
}

// ---------- cave pockets ----------
// Each 40 x 40 area can hold a few pockets under the ground. They are spheres (or squashed ones) that are
// carved out and lined with something special.
const CAVE_CELL = 40;
const CAVE_TYPES = [
  { type: 'crystal', p: 0.09, y: [11, 17], rx: [5, 8], ry: [3, 5] },
  { type: 'geode', p: 0.22, y: [9, 17], rx: [4, 6], ry: [4, 6] },
  { type: 'lush', p: 0.25, y: [14, 20], rx: [6, 9], ry: [3, 4] },
  { type: 'drip', p: 0.25, y: [12, 18], rx: [5, 8], ry: [3, 5] },
];

function cavePocketsIn(seed, ax, az) {
  const k = ckey(ax, az);
  if (caches.cave.has(k)) return caches.cave.get(k);
  const out = [];
  CAVE_TYPES.forEach((t, i) => {
    if (hash2(ax, az, seed + 120 + i * 5) >= t.p) return;
    const span = (a, b, s) => a + Math.floor(hash2(ax, az, seed + 121 + i * 5 + s) * (b - a + 1));
    const rx = span(...t.rx, 0), ry = t.type === 'geode' ? rx : span(...t.ry, 1);
    out.push({
      type: t.type, rx, ry, rz: t.type === 'geode' ? rx : span(...t.rx, 3),
      x: ax * CAVE_CELL + 11 + Math.floor(hash2(ax, az, seed + 124 + i * 5) * (CAVE_CELL - 22)),
      y: span(...t.y, 2),
      z: az * CAVE_CELL + 11 + Math.floor(hash2(ax, az, seed + 125 + i * 5) * (CAVE_CELL - 22)),
    });
  });
  caches.cave.set(k, out);
  return out;
}

// What a pocket puts at one spot. `dd` is the distance from the middle (1 = the wall), `old` the block there now.
// `inBelow`/`inAbove` say whether the spot under / over this one is inside the pocket too.
function pocketBlock(p, seed, x, y, z, dd, inBelow, inAbove, old) {
  const r = hash3(x, y, z, seed + 130);
  if (p.type === 'crystal') {
    const col = hash3(x, y, z, seed + 131) < 0.5 ? B.CRYSTAL_BLUE : B.CRYSTAL_PINK;
    if (dd > 1) return dd < 1.35 ? col : -1;
    if (!inBelow && r < 0.2) return col;                                  // crystals growing from the floor
    if (!inAbove && r < 0.1) return col;                                  // and hanging from the roof
    return B.AIR;
  }
  if (p.type === 'geode') {
    const R = p.rx;
    const dist = dd * R;
    if (dist > R) return -1;
    if (dist > R - 1) return B.CALCITE;
    if (dist > R - 2) return r < 0.15 ? B.BUDDING_AMETHYST : B.AMETHYST_BLOCK;
    if (dist > R - 3 && r < 0.2) return B.AMETHYST_CLUSTER;
    return B.AIR;
  }
  if (p.type === 'lush') {
    if (dd > 1) return dd < 1.3 && (y < p.y || r < 0.5) ? B.MOSS : -1;
    if (y <= p.y - Math.ceil(p.ry / 2)) return B.WATER;                   // a pool on the floor (axolotls live here)
    if (!inAbove && r < 0.3) return B.GLOW_BERRIES;
    if (!inBelow && r < 0.1) return B.AZALEA;
    return B.AIR;
  }
  if (dd > 1) return dd < 1.3 ? B.DRIPSTONE : -1;                         // dripstone cave
  if (!inBelow && r < 0.2) return B.STALAGMITE;
  if (!inAbove && r < 0.2) return B.STALACTITE;
  return old === B.WATER ? old : B.AIR;
}

const spheroid = (p, x, y, z) => Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry, (z - p.z) / p.rz);

// Carve every pocket that reaches this chunk. `hs` holds the ground height of each column, so a pocket never
// breaks through to the surface. `get(x, y, z)` reads the chunk as it is now.
export function placeCavePockets(seed, x0, z0, hs, put, get) {
  for (let az = Math.floor(z0 / CAVE_CELL); az <= Math.floor((z0 + CHUNK - 1) / CAVE_CELL); az++) {
    for (let ax = Math.floor(x0 / CAVE_CELL); ax <= Math.floor((x0 + CHUNK - 1) / CAVE_CELL); ax++) {
      for (const p of cavePocketsIn(seed, ax, az)) carvePocket(p, seed, x0, z0, hs, put, get);
    }
  }
}

function carvePocket(p, seed, x0, z0, hs, put, get) {
  const reachX = Math.ceil(p.rx * 1.35), reachY = Math.ceil(p.ry * 1.35);
  eachColumn(x0, z0, p.x - reachX, p.x + reachX, p.z - reachX, p.z + reachX, (x, z) => {
    const top = hs[(x - x0) + (z - z0) * CHUNK] - 4;                  // keep a roof of rock
    for (let y = Math.max(3, p.y - reachY); y <= Math.min(top, p.y + reachY); y++) {
      const dd = spheroid(p, x, y, z);
      if (dd >= 1.4) continue;
      const old = get(x, y, z);
      if (old === B.BEDROCK || old === B.LAVA) continue;
      const id = pocketBlock(p, seed, x, y, z, dd, spheroid(p, x, y - 1, z) < 1, spheroid(p, x, y + 1, z) < 1, old);
      if (id !== -1 && !(old === B.WATER && id !== B.AIR)) put(x, y, z, id);
    }
  });
}

// ---------- the Sky Kingdom ----------
// Rare. A big island with a small castle, two or three little ones, and bridges (rainbow or cloud) between them,
// all floating high up. Each area of 112 x 112 can hold one.
export const SKY_REGION = 112;

export function skyKingdomIn(seed, rx, rz, heightAt) {
  const k = ckey(rx, rz);
  if (caches.sky.has(k)) return caches.sky.get(k);
  let kd = null;
  if (hash2(rx, rz, seed + 140) < 0.3) {
    const x = rx * SKY_REGION + 32 + Math.floor(hash2(rx, rz, seed + 141) * (SKY_REGION - 64));
    const z = rz * SKY_REGION + 32 + Math.floor(hash2(rx, rz, seed + 142) * (SKY_REGION - 64));
    if (heightAt(x, z) <= 30) kd = makeKingdom(seed, rx, rz, x, z);
  }
  caches.sky.set(k, kd);
  return kd;
}

function makeKingdom(seed, rx, rz, x, z) {
  const main = { x, z, y: 36 + Math.floor(hash2(rx, rz, seed + 143) * 3), r: 10, castle: true };
  const islands = [main], links = [], clouds = [];
  const n = 2 + Math.floor(hash2(rx, rz, seed + 144) * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n + hash2(rx, rz, seed + 145 + i) * 0.3) * Math.PI * 2, dist = 24 + hash2(rx, rz, seed + 150 + i) * 8;
    const isl = { x: Math.round(x + Math.cos(a) * dist), z: Math.round(z + Math.sin(a) * dist),
                  y: 34 + Math.floor(hash2(rx, rz, seed + 155 + i) * 6), r: 4 + Math.floor(hash2(rx, rz, seed + 160 + i) * 3) };
    islands.push(isl);
    links.push({ a: main, b: isl, kind: i === 0 ? 'rainbow' : 'cloud' });
  }
  for (let i = 0; i < 10; i++) {
    const a = hash2(rx, rz, seed + 170 + i) * Math.PI * 2, dist = 14 + hash2(rx, rz, seed + 180 + i) * 32;
    clouds.push({ x: Math.round(x + Math.cos(a) * dist), z: Math.round(z + Math.sin(a) * dist),
                  y: 30 + Math.floor(hash2(rx, rz, seed + 190 + i) * 16), rx: 3 + Math.floor(hash2(rx, rz, seed + 200 + i) * 3),
                  rz: 3 + Math.floor(hash2(rx, rz, seed + 210 + i) * 3) });
  }
  return { x, z, main, islands, links, clouds };
}

// Every kingdom that could reach the chunk at x0, z0.
function skyKingdomsNear(seed, x0, z0, heightAt) {
  const out = [];
  const rx0 = Math.floor((x0 + 8) / SKY_REGION), rz0 = Math.floor((z0 + 8) / SKY_REGION);
  for (let rz = rz0 - 1; rz <= rz0 + 1; rz++) for (let rx = rx0 - 1; rx <= rx0 + 1; rx++) {
    const kd = skyKingdomIn(seed, rx, rz, heightAt);
    if (kd && Math.hypot(kd.x - x0 - 8, kd.z - z0 - 8) < 70) out.push(kd);
  }
  return out;
}

// The kingdom nearest to x, z as { x, y, z } (the castle island), looking a few areas out. null if none.
export function findSkyKingdom(seed, x, z, heightAt, maxRing = 8) {
  const rx0 = Math.floor(x / SKY_REGION), rz0 = Math.floor(z / SKY_REGION);
  let best = null, bd = Infinity;
  for (let ring = 0; ring <= maxRing && !best; ring++) {
    for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
      if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring) continue;
      const kd = skyKingdomIn(seed, rx, rz, heightAt);
      const d = kd ? Math.hypot(kd.x - x, kd.z - z) : Infinity;
      if (d < bd) { bd = d; best = kd; }
    }
  }
  return best && { x: best.x, y: best.main.y + 1, z: best.z };
}

// One floating island: grass on top, a cone of dirt and stone under it.
function placeIsland(seed, isl, x0, z0, put) {
  eachColumn(x0, z0, isl.x - isl.r, isl.x + isl.r, isl.z - isl.r, isl.z + isl.r, (x, z) => {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d > isl.r) return;
    const depth = 1 + Math.floor((1 - d / isl.r) * isl.r * 0.7) + (hash2(x, z, seed + 112) < 0.3 ? 1 : 0);
    for (let y = isl.y - depth; y <= isl.y; y++) put(x, y, z, y === isl.y ? B.GRASS : y >= isl.y - 2 ? B.DIRT : B.STONE, true);
  });
}

// The block of the castle at (dx, dz) from the island's middle, dy above its grass; -1 means leave it.
function castleBlock(dx, dy, dz) {
  const ax = Math.abs(dx), az = Math.abs(dz);
  if (ax > 7 || az > 7 || dy < 0) return -1;
  if (dy === 0) return ax <= 6 && az <= 6 ? B.STONE_BRICKS : -1;
  const crenel = (h, off = 0) => (dy === h && (ax + az + off) % 2 === 0 ? B.STONE_BRICKS : dy < h ? B.STONE_BRICKS : B.AIR);
  if (ax >= 5 && az >= 5) {                                            // corner towers, 3 x 3, 7 high
    const wall = ax === 5 || ax === 7 || az === 5 || az === 7;
    return wall ? crenel(7) : dy === 3 ? B.PLANKS : B.AIR;
  }
  if (ax <= 2 && az <= 2) {                                            // the keep, 5 x 5, 8 high
    if (ax === 0 && az === 0 && dy === 1) return B.CHEST;
    if (dz === 2 && dx === 0 && dy <= 2) return B.AIR;                 // door
    const wall = ax === 2 || az === 2;
    return wall ? crenel(8) : B.AIR;
  }
  if (ax === 6 || az === 6) {                                          // the outer wall, 4 high, with a gate
    if (dz === 6 && ax <= 1 && dy <= 3) return B.AIR;
    return crenel(5);
  }
  return B.AIR;
}

function placeCastle(isl, x0, z0, put) {
  eachColumn(x0, z0, isl.x - 7, isl.x + 7, isl.z - 7, isl.z + 7, (x, z) => {
    for (let dy = 0; dy <= 8; dy++) {
      const id = castleBlock(x - isl.x, dy, z - isl.z);
      if (id !== -1) put(x, isl.y + dy, z, id);
    }
  });
}

// A path between two islands, 3 wide, at the height of the island it starts from, sloping to the other.
function placeLink(l, x0, z0, put) {
  const id = l.kind === 'rainbow' ? B.RAINBOW : B.CLOUD;
  const len = Math.hypot(l.b.x - l.a.x, l.b.z - l.a.z);
  const ux = (l.b.x - l.a.x) / len, uz = (l.b.z - l.a.z) / len;
  for (let s = 0; s <= len; s += 0.5) {
    const y = Math.round(l.a.y + (l.b.y - l.a.y) * (s / len));
    for (let w = -1; w <= 1; w++) {
      const x = Math.round(l.a.x + ux * s - uz * w), z = Math.round(l.a.z + uz * s + ux * w);
      put(x, y, z, id, true);
      if (l.kind === 'cloud') put(x, y - 1, z, id, true);
    }
  }
}

// A puff of cloud: a flattened ball.
function placeCloud(c, x0, z0, put) {
  eachColumn(x0, z0, c.x - c.rx, c.x + c.rx, c.z - c.rz, c.z + c.rz, (x, z) => {
    for (let dy = -1; dy <= 1; dy++) {
      if (Math.hypot((x - c.x) / c.rx, dy / 1.6, (z - c.z) / c.rz) <= 1) put(x, c.y + dy, z, B.CLOUD, true);
    }
  });
}

// Everything of every nearby Sky Kingdom that is in this chunk. `plant(x, y, z, kind)` grows a tree there.
export function placeSkyKingdoms(seed, x0, z0, put, plant, heightAt) {
  for (const kd of skyKingdomsNear(seed, x0, z0, heightAt)) {
    for (const isl of kd.islands) {
      placeIsland(seed, isl, x0, z0, put);
      if (isl.castle) placeCastle(isl, x0, z0, put);
      else plant(isl.x, isl.y, isl.z, 'redmush');                      // a bouncy mushroom in the middle
      for (let z = Math.max(z0 - 3, isl.z - isl.r); z < Math.min(z0 + CHUNK + 3, isl.z + isl.r + 1); z++) {
        for (let x = Math.max(x0 - 3, isl.x - isl.r); x < Math.min(x0 + CHUNK + 3, isl.x + isl.r + 1); x++) {
          const d = Math.hypot(x - isl.x, z - isl.z);
          const castleArea = isl.castle && Math.abs(x - isl.x) <= 8 && Math.abs(z - isl.z) <= 8;
          if (d < isl.r - 2 && !castleArea && hash2(x, z, seed + 113) < 0.03) plant(x, isl.y, z, 'oak');
        }
      }
    }
    for (const l of kd.links) placeLink(l, x0, z0, put);
    for (const c of kd.clouds) placeCloud(c, x0, z0, put);
  }
}
