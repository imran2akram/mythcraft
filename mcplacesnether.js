// The Nether biomes (Crimson Forest, Warped Forest, Soul Sand Valley, Basalt Deltas, and the plain Nether Wastes) and the
// Bastion Remnants. Everything comes from the seed alone. world.js hands in what it has (`env`): the seed, noise and hash
// functions, the block ids, and a way to ask whether a spot is rock. No imports from world.js, so there is no loop.
import { B } from './blocks.js';

// ---------- the biome map ----------
// Two slow noises pick the biome. The numbers match BIOME in world.js (passed in as `bio`).
export function netherBiomeAt(env, bio, x, z) {
  const v = env.noise2(x / 64, z / 64, env.seed + 200), w = env.noise2(x / 48, z / 48, env.seed + 201);
  if (w > 0.6) return bio.SOUL_VALLEY;
  if (w < 0.37) return bio.BASALT_DELTAS;
  if (v > 0.57) return bio.CRIMSON;
  if (v < 0.43) return bio.WARPED;
  return bio.NETHER_WASTES;
}

// What the floor of a cave in this biome is made of at x, y, z (null: leave it).
export function netherFloorBlock(env, bio, biome, x, y, z) {
  switch (biome) {
    case bio.CRIMSON: return B.CRIMSON_NYLIUM;
    case bio.WARPED: return B.WARPED_NYLIUM;
    case bio.SOUL_VALLEY: return B.SOUL_SAND;
    case bio.BASALT_DELTAS: {
      return env.hash3(x, y, z, env.seed + 203) < 0.3 ? B.BLACKSTONE : B.BASALT;
    }
    default: return null;
  }
}

// Basalt pillars rise from the floors of the deltas.
export function basaltPillarAt(env, x, y, z) {
  return env.hash3(x, 0, z, env.seed + 204) < 0.035 ? 2 + Math.floor(env.hash3(x, 1, z, env.seed + 205) * 4) : 0;
}

// A giant fungus: a stem with a crown of wart blocks and glowing shroomlight. `put` only writes into air.
export function fungus(env, kind, x, y, z, put) {
  const crimson = kind === 'crimson';
  const stem = crimson ? B.CRIMSON_STEM : B.WARPED_STEM, wart = crimson ? B.NETHER_WART_BLOCK : B.WARPED_WART_BLOCK;
  const th = 4 + Math.floor(env.hash2(x, z, env.seed + 206) * 4);
  for (let i = 1; i <= th; i++) put(x, y + i, z, stem);
  for (let dy = -1; dy <= 1; dy++) {
    const rad = dy === 1 ? 1.5 : 3;
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      if (dx * dx + dz * dz <= rad * rad + 0.5) put(x + dx, y + th + dy, z + dz, env.hash3(x + dx, y + dy, z + dz, env.seed + 207) < 0.08 && dy === -1 ? B.SHROOMLIGHT : wart);
    }
  }
  put(x, y + th + 2, z, wart);
}

// ---------- bastion remnants ----------
// At most one in each 160 x 160 area (about half the areas): a squat blackstone fortress 17 wide on four pillars with a
// gold-lined hall, gold blocks and two chests, a treasure room under the floor, and doors in all four sides. Piglins live here.
export const BASTION_REGION = 160, BASTION_R = 9;
const cache = new Map();

export function bastionIn(env, rx, rz) {
  const k = `${rx},${rz}`;
  if (cache.has(k)) return cache.get(k);
  let b = null;
  if (env.hash2(rx, rz, env.seed + 210) < 0.55) {
    b = {
      x: rx * BASTION_REGION + 20 + Math.floor(env.hash2(rx, rz, env.seed + 211) * (BASTION_REGION - 40)),
      z: rz * BASTION_REGION + 20 + Math.floor(env.hash2(rx, rz, env.seed + 212) * (BASTION_REGION - 40)),
      fy: 20 + Math.floor(env.hash2(rx, rz, env.seed + 213) * 8),
    };
    if (env.fortressNear && env.fortressNear(b.x, b.z, 42)) b = null;           // keep clear of nether fortresses
  }
  if (b) {
    const q = Math.floor(env.hash2(rx, rz, env.seed + 214) * 4);
    b.chests = [[q & 1 ? 5 : -5, q & 2 ? 5 : -5], [q & 1 ? -5 : 5, q & 2 ? -5 : 5]];
  }
  cache.set(k, b);
  return b;
}
export const clearBastions = () => cache.clear();

// The block (or -1: leave it) at offset dx, dz from the middle and height y. v is the height above the floor.
export function bastionBlock(b, dx, y, dz) {
  const ax = Math.abs(dx), az = Math.abs(dz), edge = Math.max(ax, az), v = y - b.fy;
  if (edge > BASTION_R) return -1;
  const BS = B.BLACKSTONE;
  if (v < -3) return (ax === 6 || az === 6) && ax % 6 === 0 && az % 6 === 0 ? BS : -1;      // pillars under the treasure room
  if (v < 0) {                                         // the treasure room under the floor: 11 x 11, 2 high
    if (edge > 6) return -1;
    if (edge === 6 || v === -3) return BS;
    const step = ax + az === 1;                        // a step under each hole in the floor, so you can climb out
    if (step && v === -2) return BS;
    if (v === -2 && ax === 0 && az === 0) return B.CHEST_TEMPLE;
    if (v === -2 && ax === 2 && az === 2) return B.GOLD_BLOCK;
    return B.AIR;
  }
  if (v === 0) {                                       // the floor, with four holes round the middle gold block
    if (ax + az === 1) return B.AIR;
    return (ax + az) % 4 === 0 ? B.GILDED_BLACKSTONE : BS;
  }
  if (v > 7) return -1;
  if (v === 7) return BS;                              // the roof
  if (edge === BASTION_R) {                            // the walls, with a doorway in each side
    if ((ax <= 1 || az <= 1) && v <= 3) return B.AIR;
    return v === 4 ? B.GILDED_BLACKSTONE : BS;
  }
  if (ax === 6 && az === 6) return BS;                 // inner pillars
  if (v === 1) {
    if (dx === 0 && dz === 0) return B.GOLD_BLOCK;
    for (const c of b.chests) if (dx === c[0] && dz === c[1]) return B.CHEST_TEMPLE;
    if (edge === 4 && ax !== az && (ax + az) % 4 === 0) return B.GOLD_BLOCK;
  }
  if (v === 2 && dx === 0 && dz === 0) return B.GOLD_BLOCK;
  return B.AIR;
}

// Every bastion whose area could reach x, z (within `pad` blocks).
export function bastionsNear(env, x, z, pad) {
  const out = [];
  const r = BASTION_R + 2 + pad;
  for (let rz = Math.floor((z - r) / BASTION_REGION); rz <= Math.floor((z + r) / BASTION_REGION); rz++) {
    for (let rx = Math.floor((x - r) / BASTION_REGION); rx <= Math.floor((x + r) / BASTION_REGION); rx++) {
      const b = bastionIn(env, rx, rz);
      if (b) out.push(b);
    }
  }
  return out;
}

// Write the part of every nearby bastion that lies in this chunk.
export function placeBastions(env, x0, z0, size, put, H) {
  for (const b of bastionsNear(env, x0 + size / 2, z0 + size / 2, size)) {
    for (let z = Math.max(z0, b.z - BASTION_R - 1); z < Math.min(z0 + size, b.z + BASTION_R + 2); z++) {
      for (let x = Math.max(x0, b.x - BASTION_R - 1); x < Math.min(x0 + size, b.x + BASTION_R + 2); x++) {
        for (let y = 2; y < H - 2; y++) {
          const id = bastionBlock(b, x - b.x, y, z - b.z);
          if (id !== -1) put(x, y, z, id);
        }
      }
    }
  }
}

// The nearest bastion to x, z (Nether coordinates), looking a few areas out. null if none.
export function findBastion(env, x, z) {
  let best = null, bd = Infinity;
  const rx0 = Math.floor(x / BASTION_REGION), rz0 = Math.floor(z / BASTION_REGION);
  for (let ring = 0; ring <= 8 && !best; ring++) {
    for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
      if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring) continue;
      const b = bastionIn(env, rx, rz);
      const d = b ? Math.hypot(b.x - x, b.z - z) : Infinity;
      if (d < bd) { bd = d; best = b; }
    }
  }
  return best && { x: best.x, y: best.fy + 1, z: best.z };
}

// The bastion (or null) whose middle is within `r` blocks of x, z. Piglins gather there.
export function bastionWithin(env, x, z, r) {
  for (const b of bastionsNear(env, x, z, r)) if (Math.hypot(b.x - x, b.z - z) <= r) return { x: b.x, y: b.fy + 1, z: b.z };
  return null;
}
