// Where the one and only Void Block of a world is: deep in the Nether, buried in netherrack, found from the seed alone.
// No imports, so tests can load it alone. `put(x, y, z, id)` is the chunk writer of world.js (it ignores other chunks).
import { VOID_B } from './voidblocks.js';

const CHUNK_SIZE = 16;
// A small deterministic hash 0..1 from a seed and some numbers.
function hash(seed, a, b) {
  let h = Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(a | 0, 0xc2b2ae35) ^ Math.imul(b | 0, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
// The Void Block of this seed: 190 to 450 blocks from the Nether origin, in the middle of a chunk so its rock shell stays in one chunk.
export function voidSpot(seed) {
  const ang = hash(seed, 1, 11) * Math.PI * 2, rad = 190 + hash(seed, 2, 22) * 260;
  const cx = Math.floor(Math.cos(ang) * rad / CHUNK_SIZE), cz = Math.floor(Math.sin(ang) * rad / CHUNK_SIZE);
  return { cx, cz, x: cx * CHUNK_SIZE + 5 + Math.floor(hash(seed, 3, 33) * 6), y: 14 + Math.floor(hash(seed, 4, 44) * 20), z: cz * CHUNK_SIZE + 5 + Math.floor(hash(seed, 5, 55) * 6) };
}
// Called by the Nether generator after everything else: wraps the spot in 3x3x3 netherrack and puts the Void Block in the middle.
export function placeNether(seed, x0, z0, size, put, rockId) {
  const s = voidSpot(seed);
  if (s.x < x0 || s.z < z0 || s.x >= x0 + size || s.z >= z0 + size) return false;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) put(s.x + dx, s.y + dy, s.z + dz, rockId);
  put(s.x, s.y, s.z, VOID_B.VOID_BLOCK);
  return true;
}
