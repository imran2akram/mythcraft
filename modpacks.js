// The rules of the content packs that need no Three.js: Mega Tools 3 x 3 mining, More Ores gem drops, Biome Pack
// patches, Teleport Stone order, Better Animals variants and the Tech Pack power check. storegame.js uses them while
// a pack's mod is on; test/store.test.mjs checks them.
import { B } from './blocks.js';
import { I } from './items.js';
import { STORE_FOOD_POINTS } from './storeblocks.js';

// ---------- Mega Tools ----------
// Blocks the Mega Hammer (pickaxe work) and the Excavator (shovel work) also break around the one you mined.
const HAMMER_OK = new Set([B.STONE, B.COBBLE, B.DEEPSLATE, B.COBBLED_DEEPSLATE, B.SANDSTONE, B.NETHERRACK, B.END_STONE, B.STONE_BRICKS, B.GRAVEL, B.COAL, B.IRON, B.GOLD_ORE, B.REDSTONE_ORE, B.DIAMOND]);
const SPADE_OK = new Set([B.DIRT, B.GRASS, B.SAND, B.GRAVEL, B.SNOW, B.FARMLAND, B.SOUL_SAND, B.MYCELIUM, B.PATH]);
export const breaksWith = heldId => (heldId === I.MEGA_HAMMER ? HAMMER_OK : heldId === I.EXCAVATOR ? SPADE_OK : null);

// The 8 blocks around the mined block `hit` ({x, y, z, nx, ny, nz}: the face you hit), in the plane of that face.
// Only blocks the tool is good at. `getBlock(x, y, z)` reads the world.
export function extraBreaks(heldId, hit, getBlock) {
  const ok = breaksWith(heldId);
  if (!ok) return [];
  const axis = hit.nx ? 0 : hit.ny ? 1 : 2;          // the axis the face looks along: the square is flat on the other two
  const out = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    if (!a && !b) continue;
    const d = [0, 0, 0];
    const [u, v] = axis === 0 ? [1, 2] : axis === 1 ? [0, 2] : [0, 1];
    d[u] = a; d[v] = b;
    const x = hit.x + d[0], y = hit.y + d[1], z = hit.z + d[2];
    if (ok.has(getBlock(x, y, z))) out.push([x, y, z]);
  }
  return out;
}

// ---------- More Ores ----------
// Gems hidden in stone: while mining stone (or deepslate, three times as often) a gem sometimes falls out.
export const GEM_CHANCE = 0.012;
export function gemDrops(blockId, rnd = Math.random) {
  const k = blockId === B.STONE ? 1 : blockId === B.DEEPSLATE ? 3 : 0;
  if (!k || rnd() >= GEM_CHANCE * 3 * k) return [];
  const r = rnd();
  return [r < 1 / 3 ? I.RUBY : r < 2 / 3 ? I.SAPPHIRE : I.TOPAZ];
}

// ---------- Biome Pack ----------
// What each seed grows: the ground block it turns into, and the plants/blocks on top. A patch is a 9 x 9 circle.
export const BIOME_SEEDS = {
  [I.CANDY_SEED]:   { name: 'Candy Meadow', ground: B.GRASS, top: [B.FLOWER_PINK, B.FLOWER_YELLOW, B.FLOWER_PINK], extra: B.CLOUD },
  [I.CRYSTAL_SEED]: { name: 'Crystal Desert', ground: B.SANDSTONE, top: [B.AMETHYST_CLUSTER, 0, 0, 0], extra: B.AMETHYST_BLOCK },
  [I.FROST_SEED]:   { name: 'Frost Garden', ground: B.SNOW, top: [0, 0, B.ICE], extra: B.ICE },
};
export const PATCH_RADIUS = 4;
// The changes for a patch centred on the ground block (cx, cy, cz): [x, y, z, id]. `surface(x, z)` gives the y of
// the highest solid ground block at that column. Only changes ground and the air above it, never water or lava.
export function biomePatch(seedId, cx, cz, surface, getBlock, rnd = Math.random) {
  const b = BIOME_SEEDS[seedId];
  if (!b) return [];
  const out = [];
  for (let dx = -PATCH_RADIUS; dx <= PATCH_RADIUS; dx++) for (let dz = -PATCH_RADIUS; dz <= PATCH_RADIUS; dz++) {
    if (dx * dx + dz * dz > PATCH_RADIUS * PATCH_RADIUS + 1) continue;
    const x = cx + dx, z = cz + dz, y = surface(x, z);
    const g = getBlock(x, y, z);
    if (g === B.WATER || g === B.LAVA || g === B.AIR || getBlock(x, y + 1, z) !== B.AIR) continue;
    out.push([x, y, z, rnd() < 0.15 && b.extra !== B.CLOUD ? b.extra : b.ground]);
    const t = b.top[Math.floor(rnd() * b.top.length)];
    if (t) out.push([x, y + 1, z, t]);
  }
  return out;
}

// ---------- Teleport Stones ----------
// The stone to jump to from stone number `from` of `n`: the next one, round and round. -1 when there is only one.
export const nextStone = (from, n) => (n < 2 ? -1 : (from + 1) % n);

// ---------- Better Animals ----------
// Rare looks for farm animals. [name, colour tint (null = rainbow), chance]
export const VARIANTS = [
  ['Golden', 0xffd040, 0.08], ['Pink', 0xff9ac8, 0.12], ['Spotted', 0x8a8a9a, 0.12], ['Rainbow', null, 0.05],
];
// Which variant (index) a new animal gets, or -1 for none. `rnd` returns 0..1.
export function pickVariant(rnd = Math.random) {
  let r = rnd();
  for (let i = 0; i < VARIANTS.length; i++) { r -= VARIANTS[i][2]; if (r < 0) return i; }
  return -1;
}

// ---------- Tech Pack ----------
// An Electric Furnace has power when a Solar Panel in daylight, or a Battery with charge, is within 3 blocks.
export const POWER_RANGE = 3;
export const BATTERY_MAX = 120, BATTERY_USE = 1;     // a battery holds 120 seconds of smelting; sun charges it 3 x as fast
export function powerNear(x, y, z, getBlock, isDay, batteries) {
  let battery = null;
  for (let dx = -POWER_RANGE; dx <= POWER_RANGE; dx++) for (let dy = -POWER_RANGE; dy <= POWER_RANGE; dy++) for (let dz = -POWER_RANGE; dz <= POWER_RANGE; dz++) {
    const id = getBlock(x + dx, y + dy, z + dz);
    if (id === B.SOLAR_PANEL && isDay) return { source: 'solar' };
    if (id === B.BATTERY && !battery) {
      const k = `${x + dx},${y + dy},${z + dz}`;
      if ((batteries.get(k) || 0) > 0) battery = { source: 'battery', key: k };
    }
  }
  return battery;
}
// Charge every Battery that has a Solar Panel next to it in daylight; lose charge when used (done by the caller).
export function chargeBattery(batteries, key, dt, sunny) {
  const v = batteries.get(key) || 0;
  batteries.set(key, Math.max(0, Math.min(BATTERY_MAX, v + (sunny ? dt * 3 : 0))));
}

// ---------- Cooking Plus ----------
export const storeFoods = () => Object.fromEntries(Object.entries(STORE_FOOD_POINTS).map(([k, v]) => [I[k], v]));
