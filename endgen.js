// The outer End: scattered End Stone islands in the void beyond radius 200, with Chorus plants, End Cities (purpur
// towers with loot chests and Shulkers), End Ships and the gateway that leads back to the main island.
// Everything comes from the seed and one 64 x 64 cell at a time, so a chunk only looks at the cells it overlaps.
// No Three.js and no world: `put(x, y, z, id)` is given (it ignores spots outside the chunk).
import { EB } from './endblocks.js';

// Ids of the base game blocks used here (test/endextras.test.mjs checks them against blocks.js).
export const G = { AIR: 0, BEDROCK: 32, OBSIDIAN: 42, GLOWSTONE: 46, END_STONE: 56 };

export const CELL = 64;           // one island at most per cell, never more than 25 blocks from its middle
export const MIN_DIST = 200;      // cells whose island would be closer to the middle than this are left empty
export const GATEWAY_BACK = { x: -38, z: 0 };         // the gateway on the main island (built when the dragon is beaten)

// Plain integer hash, 0 up to 1.
export function hash2(x, z, s) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const cellOf = v => Math.floor(v / CELL);

// The island of cell (ci, cj), or null. { cx, cz (middle), R (radius 11-22), top (y of the surface), ph (shape phase),
// city, ship }. The tower and the ship have room only when R is 16 or more.
export function cellIsland(seed, ci, cj) {
  const s = seed + 4000;
  if (hash2(ci, cj, s) < 0.25) return null;
  const cx = ci * CELL + 27 + Math.floor(hash2(ci, cj, s + 1) * 11);
  const cz = cj * CELL + 27 + Math.floor(hash2(ci, cj, s + 2) * 11);
  if (Math.hypot(cx, cz) < MIN_DIST) return null;
  const R = 11 + Math.floor(hash2(ci, cj, s + 3) * 12);
  const top = 18 + Math.floor(hash2(ci, cj, s + 4) * 3);
  const city = R >= 16 && hash2(ci, cj, s + 5) < 0.6;
  return { ci, cj, cx, cz, R, top, ph: hash2(ci, cj, s + 6) * 6.28, city, ship: city && hash2(ci, cj, s + 7) < 0.55 };
}

// Top and bottom of the island at a column, or null where there is only void.
export function islandColumn(isl, x, z) {
  const dx = x - isl.cx, dz = z - isl.cz;
  if (Math.abs(dx) > isl.R * 1.2 || Math.abs(dz) > isl.R * 1.2) return null;
  const a = Math.atan2(dz, dx);
  const d = Math.hypot(dx, dz) / isl.R * (1 + 0.1 * Math.sin(a * 3 + isl.ph) + 0.04 * Math.sin(a * 5 + isl.ph * 2));
  if (d >= 1) return null;
  const top = isl.top - Math.floor(d * d * 3);
  return { top, bottom: Math.max(1, top - 3 - Math.floor(9 * Math.sqrt(1 - d))) };
}

// The islands whose cells touch the square from (x0, z0), `size` wide.
export function islandsNear(seed, x0, z0, size) {
  const out = [];
  for (let ci = cellOf(x0); ci <= cellOf(x0 + size - 1); ci++) {
    for (let cj = cellOf(z0); cj <= cellOf(z0 + size - 1); cj++) {
      const isl = cellIsland(seed, ci, cj);
      if (isl) out.push(isl);
    }
  }
  return out;
}

// ---------- the End City ----------
// A 9 x 9 purpur tower, three floors of 4 high (slabs at y0, y0+5, y0+10, roof at y0+15). A stair of purpur blocks
// along the north wall climbs each floor. The first floor has a hall with a chest, the second a chest room, and
// the third a hall; Shulkers sit in niches in the walls. Returns the chests and Shulker spots.
export const CITY_H = 15;                 // the roof is this far above the island's surface
export function cityOrigin(isl) { return { x: isl.cx - 4, z: isl.cz - 4, y: isl.top }; }

export function buildCity(isl, put) {
  const { x: ox, z: oz, y: y0 } = cityOrigin(isl);
  const out = { chests: [], shulkers: [] };
  const P = EB.PURPUR_BLOCK, PIL = EB.PURPUR_PILLAR, BR = EB.END_STONE_BRICKS;
  const at = (lx, y, lz, id) => put(ox + lx, y, oz + lz, id);
  // the stair of the floor below comes up through the slab: floor 1 over the north stair, floor 2 over the south one
  const hole = (f, lx, lz) => (f === 1 ? lz === 1 && lx >= 1 && lx <= 4 : f === 2 && lz === 7 && lx >= 4 && lx <= 7);
  for (let f = 0; f < 3; f++) {
    const yF = y0 + 5 * f;
    for (let lx = 0; lx <= 8; lx++) for (let lz = 0; lz <= 8; lz++) {
      const wall = lx === 0 || lx === 8 || lz === 0 || lz === 8;
      const corner = (lx === 0 || lx === 8) && (lz === 0 || lz === 8);
      if (!hole(f, lx, lz)) at(lx, yF, lz, wall ? BR : P);
      for (let y = yF + 1; y <= yF + 4; y++) {
        let id = G.AIR;
        if (wall) id = corner ? PIL : y === yF + 4 ? BR : P;
        at(lx, y, lz, id);
      }
    }
    // windows (one block wide, two high) in the middle of each wall, and the door on the south side of the ground floor
    for (const [lx, lz] of [[4, 0], [4, 8], [0, 4], [8, 4]]) for (const y of [yF + 2, yF + 3]) at(lx, y, lz, G.AIR);
    if (f === 0) for (const lx of [3, 4]) for (let y = y0 + 1; y <= y0 + 3; y++) at(lx, y, 8, G.AIR);
    for (const [lx, lz] of [[4, 4], [2, 6], [6, 6]]) at(lx, yF + 4, lz, G.GLOWSTONE);      // lamps in the ceiling
    for (let i = 0; i < 4; i++) {                          // the stair: 4 steps, one block higher each
      const lx = f === 0 ? 1 + i : 7 - i, lz = f === 0 ? 1 : 7;
      if (f < 2) for (let y = yF + 1; y <= yF + 1 + i; y++) at(lx, y, lz, P);
    }
    if (f === 1) {                                         // a wall across the room with a doorway: the chest room behind
      for (let lz = 2; lz <= 7; lz++) {
        if (lz === 4 || lz === 5) continue;
        for (let y = yF + 1; y <= yF + 3; y++) at(3, y, lz, P);
      }
    }
    const chestAt = f === 0 ? [7, 7] : [1, 7];
    at(chestAt[0], yF + 1, chestAt[1], EB.END_CITY_CHEST);
    out.chests.push([ox + chestAt[0], yF + 1, oz + chestAt[1]]);
    if (f > 0) {                                           // a niche in the wall with a Shulker in it
      const niche = f === 1 ? 7 : 1;                       // east wall on the second floor, west wall on the third
      for (let lz = 2; lz <= 4; lz++) for (let y = yF + 1; y <= yF + 3; y++) at(niche, y, lz, lz === 3 && y === yF + 2 ? G.AIR : P);
      out.shulkers.push([ox + niche + 0.5, yF + 2, oz + 3 + 0.5]);
    }
  }
  const yR = y0 + 15;                                      // roof, battlements and a spire
  for (let lx = 0; lx <= 8; lx++) for (let lz = 0; lz <= 8; lz++) {
    at(lx, yR, lz, P);
    const rim = lx === 0 || lx === 8 || lz === 0 || lz === 8;
    if (rim && (lx + lz) % 2 === 0) at(lx, yR + 1, lz, PIL);
  }
  for (let y = yR + 1; y <= yR + 4; y++) at(4, y, 4, PIL);
  at(4, yR + 5, 4, G.GLOWSTONE);
  return out;
}

// ---------- the End Ship ----------
// A purpur ship floating beside the tower: 13 long, 5 wide, prow pointing away from the city, a cabin at the stern,
// a chest with the Elytra and a Dragon Head on the prow.
export function shipOrigin(isl) { return { x: isl.cx - 11, z: isl.cz + 4, y: isl.top + 12 }; }

export function buildShip(isl, put) {
  const { x: sx, z: sz, y: ys } = shipOrigin(isl);
  const P = EB.PURPUR_BLOCK, PIL = EB.PURPUR_PILLAR;
  const at = (u, v, y, id) => put(sx - u, y, sz + v, id);       // u 0 (stern) to 12 (prow), v -2 to 2
  const half = u => (u <= 8 ? 2 : u === 9 ? 2 : u === 10 ? 1 : u === 11 ? 1 : 0);
  for (let u = 0; u <= 12; u++) {
    const h = half(u);
    for (let v = -h; v <= h; v++) {
      at(u, v, ys + 1, P);                                      // deck
      if (Math.abs(v) <= 1 && u >= 2 && u <= 10) at(u, v, ys, P);   // keel
      for (let y = ys + 2; y <= ys + 3; y++) {
        const edge = Math.abs(v) === h || u === 12 || (u === 0);
        if (edge && !(u === 0 && v === 0 && y === ys + 2)) at(u, v, y, y === ys + 3 && u < 12 ? PIL : P);
        else at(u, v, y, G.AIR);
      }
    }
  }
  for (let u = 0; u <= 3; u++) for (let v = -2; v <= 2; v++) at(u, v, ys + 4, P);   // the cabin roof
  at(0, 0, ys + 2, G.AIR);                                          // the door at the stern
  at(2, 0, ys + 2, EB.END_SHIP_CHEST);
  at(12, 0, ys + 4, EB.DRAGON_HEAD);                                // on top of the prow
  return { chest: [sx - 2, ys + 2, sz] };
}

// ---------- chorus plants ----------
// A plant grows from one End Stone column: a trunk 3 to 5 high, with up to four branches that go sideways and
// up, and a flower on every tip. Returns [dx, dy, dz, id] (dy 1 is the block above the surface).
export function plantShape(seed, x, z) {
  const out = [];
  const h = 3 + Math.floor(hash2(x, z, seed + 301) * 3);
  for (let y = 1; y <= h; y++) out.push([0, y, 0, EB.CHORUS_PLANT]);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  dirs.forEach(([dx, dz], i) => {
    if (hash2(x + i, z - i, seed + 302) > 0.45) return;
    const by = 2 + Math.floor(hash2(x - i, z + i, seed + 303) * (h - 1));       // where the branch leaves the trunk
    const len = 1 + Math.floor(hash2(x * 3 + i, z, seed + 304) * 2);
    for (let k = 1; k <= len; k++) out.push([dx * k, by, dz * k, EB.CHORUS_PLANT]);
    const up = 1 + Math.floor(hash2(x, z * 3 + i, seed + 305) * 2);
    for (let k = 1; k <= up; k++) out.push([dx * len, by + k, dz * len, EB.CHORUS_PLANT]);
    out.push([dx * len, by + up + 1, dz * len, EB.CHORUS_FLOWER]);
  });
  out.push([0, h + 1, 0, EB.CHORUS_FLOWER]);
  return out;
}

// Is there a chorus plant rooted in this column? Not near the tower, the ship's side or the gateway.
function plantRoot(seed, isl, gate, x, z) {
  if (hash2(x, z, seed + 300) > 0.012) return false;
  const col = islandColumn(isl, x, z);
  if (!col || Math.hypot(x - isl.cx, z - isl.cz) > isl.R * 0.8) return false;
  if (isl.city && Math.abs(x - isl.cx) < 8 && Math.abs(z - isl.cz) < 8) return false;
  if (gate && Math.abs(x - gate.x) < 4 && Math.abs(z - gate.z) < 4) return false;
  return true;
}

// ---------- the gateway ----------
// A 3 x 3 bedrock plinth with a corner post at each corner and End Gateway blocks in the middle (two high).
// (x, z) is the middle and `top` the y of the End Stone surface. Returns [x, y, z, id] for every block.
export function gatewayBlocks(x, top, z) {
  const out = [];
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    out.push([x + dx, top - 1, z + dz, G.END_STONE], [x + dx, top, z + dz, G.END_STONE]);
    const middle = dx === 0 && dz === 0;
    out.push([x + dx, top + 1, z + dz, middle ? EB.END_GATEWAY : G.BEDROCK]);
    out.push([x + dx, top + 2, z + dz, middle ? EB.END_GATEWAY : (dx !== 0 && dz !== 0) ? G.BEDROCK : G.AIR]);
    out.push([x + dx, top + 3, z + dz, middle ? G.AIR : (dx !== 0 && dz !== 0) ? G.BEDROCK : G.AIR]);
  }
  return out;
}

// ---------- which island the gateway leads to ----------
const landingCache = new Map();
// The island the main gateway leads to: the nearest End City island within 330 blocks, or else the nearest island
// with room (radius 16 or more). Its return gateway is 11 blocks north of its middle; you land just south of it.
export function landingIsland(seed) {
  if (landingCache.has(seed)) return landingCache.get(seed);
  let city = null, plain = null;
  for (let ci = -8; ci <= 8; ci++) for (let cj = -8; cj <= 8; cj++) {
    const isl = cellIsland(seed, ci, cj);
    if (!isl || isl.R < 16) continue;
    const d = Math.hypot(isl.cx, isl.cz);
    if (isl.city && d <= 330 && (!city || d < city.d)) city = { isl, d };
    if (!plain || d < plain.d) plain = { isl, d };
  }
  const best = (city || plain || {}).isl || null;
  landingCache.set(seed, best);
  return best;
}
export function landingGateway(seed) {
  const isl = landingIsland(seed);
  if (!isl) return null;
  const z = isl.cz - 11, col = islandColumn(isl, isl.cx, z);
  return { x: isl.cx, z, top: col ? col.top : isl.top };
}
// Where you stand after stepping through the main gateway.
export function landingSpot(seed) {
  const g = landingGateway(seed), isl = landingIsland(seed);
  if (!g) return null;
  const col = islandColumn(isl, g.x, g.z + 4);
  return { x: g.x + 0.5, y: (col ? col.top : g.top) + 1, z: g.z + 4.5 };
}

// ---------- filling a chunk ----------
// Everything of the outer End in the chunk at (x0, z0): islands, plants, cities, ships and the return gateway.
export function fillOuterEnd(seed, x0, z0, size, put) {
  const li = landingIsland(seed);
  for (const isl of islandsNear(seed, x0, z0, size)) {
    const gate = li && li.ci === isl.ci && li.cj === isl.cj ? landingGateway(seed) : null;
    for (let x = x0; x < x0 + size; x++) for (let z = z0; z < z0 + size; z++) {
      const col = islandColumn(isl, x, z);
      if (col) for (let y = col.bottom; y <= col.top; y++) put(x, y, z, G.END_STONE);
    }
    for (let x = x0 - 4; x < x0 + size + 4; x++) for (let z = z0 - 4; z < z0 + size + 4; z++) {      // plants reach over chunk edges
      if (!plantRoot(seed, isl, gate, x, z)) continue;
      const col = islandColumn(isl, x, z);
      for (const [dx, dy, dz, id] of plantShape(seed, x, z)) put(x + dx, col.top + dy, z + dz, id);
    }
    if (isl.city && x0 < isl.cx + 6 && x0 + size > isl.cx - 6 && z0 < isl.cz + 6 && z0 + size > isl.cz - 6) buildCity(isl, put);
    if (isl.ship && x0 < isl.cx - 10 && x0 + size > isl.cx - 24 && z0 < isl.cz + 7 && z0 + size > isl.cz + 1) buildShip(isl, put);
    if (gate) for (const [x, y, z, id] of gatewayBlocks(gate.x, gate.top, gate.z)) put(x, y, z, id);
  }
}

// ---------- finding things ----------
// The End Cities with their features, nearest first, around (x, z): [{ x, y, z (middle of the tower, y of the floor),
// chests, shulkers, ship }]. `cells` is how many cells out to look.
export function findCities(seed, x, z, cells = 6) {
  const out = [];
  const ci0 = cellOf(x), cj0 = cellOf(z);
  for (let ci = ci0 - cells; ci <= ci0 + cells; ci++) for (let cj = cj0 - cells; cj <= cj0 + cells; cj++) {
    const isl = cellIsland(seed, ci, cj);
    if (!isl || !isl.city) continue;
    const f = buildCity(isl, () => {});
    out.push({ x: isl.cx, y: isl.top, z: isl.cz, chests: f.chests, shulkers: f.shulkers, ship: isl.ship, d: Math.hypot(isl.cx - x, isl.cz - z) });
  }
  return out.sort((a, b) => a.d - b.d);
}
