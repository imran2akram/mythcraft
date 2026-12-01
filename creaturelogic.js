// Creatures: plain rules, spawn tables, buckets, tadpole growth, hives, trading and the mermaid kingdom's layout.
// No Three.js and no world access, so tests can load it alone (creatures.js draws and moves them).
import { CI } from './creatureitems.js';
import { CREATURE_B as CB } from './creatureblocks.js';

// Biome numbers (the same as BIOME in world.js; test/creatures.test.mjs checks they match).
export const BIO = { PLAINS: 0, FOREST: 1, DESERT: 2, SNOW: 3, JUNGLE: 4, MOUNTAINS: 5, OCEAN: 6, CHERRY: 7, MUSHROOM: 8,
  ICE_SPIKES: 9, BADLANDS: 10, BAMBOO: 11, CANDY: 12, VOLCANO: 13, ICEBERGS: 20, CORAL: 21 };
const isSeaBiome = b => b === BIO.OCEAN || b === BIO.ICEBERGS || b === BIO.CORAL;      // oceans, frozen oceans and coral reefs
// A few ids from the other block lists (the test checks them against blocks.js).
export const BASE = { GRASS: 1, DIRT: 2, SAND: 4, WATER: 8, FARMLAND: 62, MYTHIC_CHEST: 81, PRISMARINE: 98, MOSS: 156, MYCELIUM: 134 };

// ---------- kinds ----------
// w, h: size of the body box. cap: most that live in the world around you at once. water: lives in water.
export const KINDS = {
  cod:        { name: 'Cod', w: 0.5, h: 0.4, hp: 3, speed: 1.6, water: true, cap: 8, bucket: true },
  salmon:     { name: 'Salmon', w: 0.5, h: 0.4, hp: 3, speed: 1.9, water: true, cap: 5, bucket: true },
  tropical:   { name: 'Tropical Fish', w: 0.4, h: 0.4, hp: 3, speed: 1.4, water: true, cap: 5, bucket: true },
  axolotl:    { name: 'Axolotl', w: 0.7, h: 0.45, hp: 14, speed: 1.3, water: true, cap: 5, bucket: true },
  tadpole:    { name: 'Tadpole', w: 0.35, h: 0.3, hp: 3, speed: 0.9, water: true, cap: 5, bucket: true },
  frog:       { name: 'Frog', w: 0.6, h: 0.55, hp: 10, speed: 2.4, cap: 5 },
  allay:      { name: 'Allay', w: 0.5, h: 0.7, hp: 20, speed: 3.2, fly: true, cap: 1 },
  sniffer:    { name: 'Sniffer', w: 1.6, h: 1.7, hp: 28, speed: 1.0, cap: 2 },
  bee:        { name: 'Bee', w: 0.4, h: 0.4, hp: 6, speed: 2.6, fly: true, cap: 6 },
  mermaid:    { name: 'Mermaid', w: 0.7, h: 1.3, hp: 20, speed: 1.4, water: true, cap: 8, npc: true },
  mermaid_queen: { name: 'Mermaid Queen', w: 0.8, h: 1.6, hp: 40, speed: 0, water: true, cap: 1, npc: true },
};
export const CREATURE_KEYS = Object.keys(KINDS);
export const isCreatureKind = k => Object.prototype.hasOwnProperty.call(KINDS, k);

export const AXOLOTL_COLORS = ['Pink', 'Blue', 'Gold', 'Cyan'];
export const FROG_KINDS = ['Temperate', 'Cold', 'Warm'];
export const FISH_KINDS = ['cod', 'salmon', 'tropical'];

// A new record for a creature: the part that is saved and tested. variant: axolotl colour, frog kind, fish pattern.
export function newCreature(kind, opts = {}) {
  if (!isCreatureKind(kind)) throw new Error('unknown creature ' + kind);
  return { kind, variant: opts.variant || 0, hp: KINDS[kind].hp, age: opts.age || 0, item: opts.item || 0, carry: 0,
    keep: !!opts.keep, deadT: 0 };
}

// ---------- where they spawn ----------
// c: { biome, inWater, depth (blocks of water), cave (underground), lush (moss nearby), nearWater, lowland, flowers,
//      nearNest, day }.  Returns the kinds that may spawn there, most likely first (with the chance to try each).
export function spawnCandidates(c) {
  const out = [];
  const outdoors = !c.cave;
  if (c.inWater && c.cave && c.lush) out.push(['axolotl', 0.7]);
  if (c.inWater && outdoors && isSeaBiome(c.biome) && c.depth >= 3) out.push(['cod', 0.5], ['salmon', 0.3], ['tropical', 0.3]);
  if (c.inWater && outdoors && !isSeaBiome(c.biome) && c.biome !== BIO.MUSHROOM && c.depth >= 1 && c.depth <= 3) out.push(['tadpole', 0.4]);
  if (!c.inWater && outdoors && c.lowland && c.nearWater && !isSeaBiome(c.biome) && c.biome !== BIO.MUSHROOM) out.push(['frog', 0.5]);
  if (c.day && !c.inWater && outdoors && (c.biome === BIO.FOREST || c.biome === BIO.CHERRY)) out.push(['allay', 0.05]);
  if (c.day && !c.inWater && outdoors && (c.biome === BIO.CHERRY || c.flowers || c.nearNest)) out.push(['bee', c.biome === BIO.CHERRY || c.nearNest ? 0.6 : 0.4]);
  return out;
}

// Pick one kind to spawn, or null. counts: { kind: how many exist }. A kind at its cap is never picked.
export function pickCreature(c, counts, rnd = Math.random) {
  for (const [kind, p] of spawnCandidates(c)) {
    if ((counts[kind] || 0) >= KINDS[kind].cap) continue;
    if (rnd() < p) return kind;
  }
  return null;
}

// Axolotl colours: pink and cyan are common, gold less so and blue is the rare one.
export function axolotlVariant(rnd = Math.random) {
  const r = rnd();
  return r < 0.05 ? 1 : r < 0.15 ? 2 : r < 0.575 ? 0 : 3;
}
export const fishVariant = rnd => Math.floor(rnd() * 3);

// ---------- axolotls ----------
export const PLAY_DEAD_TIME = 6;
// Hurt an axolotl. When it drops below half health it plays dead for a few seconds (and gets better).
export function hurtAxolotl(rec, dmg) {
  rec.hp -= dmg;
  if (rec.hp <= 0) return { dead: true, playDead: false };
  const play = rec.hp < KINDS.axolotl.hp / 2 && rec.deadT <= 0;
  if (play) rec.deadT = PLAY_DEAD_TIME;
  return { dead: false, playDead: play };
}
// While it plays dead it heals 1 health a second; true when it gets up.
export function tickPlayDead(rec, dt) {
  if (rec.deadT <= 0) return false;
  rec.deadT -= dt;
  rec.hp = Math.min(KINDS.axolotl.hp, rec.hp + dt);
  if (rec.deadT <= 0) { rec.deadT = 0; return true; }
  return false;
}

// ---------- frogs and tadpoles ----------
export const TADPOLE_GROW = 600;                 // 10 minutes in the water
// Frog colour by the biome it grows up in: cold ones in snow, warm ones in hot places, else green.
export function frogVariant(biome) {
  if (biome === BIO.SNOW || biome === BIO.ICE_SPIKES || biome === BIO.MOUNTAINS) return 1;
  if (biome === BIO.DESERT || biome === BIO.BADLANDS || biome === BIO.JUNGLE || biome === BIO.BAMBOO || biome === BIO.VOLCANO) return 2;
  return 0;
}
// Add time to a tadpole. Returns true when it is ready to become a frog.
export function growTadpole(rec, dt) {
  rec.age += dt;
  return rec.age >= TADPOLE_GROW;
}
export const FROG_BITE = 4, FROG_RANGE = 7;      // a frog eats slimes it can see, a bite at a time

// ---------- buckets ----------
export const BUCKET_FOR = {
  axolotl: [CI.AXOLOTL_PINK, CI.AXOLOTL_BLUE, CI.AXOLOTL_GOLD, CI.AXOLOTL_CYAN],
  cod: [CI.COD_BUCKET], salmon: [CI.SALMON_BUCKET], tropical: [CI.TROPICAL_BUCKET], tadpole: [CI.TADPOLE_BUCKET],
};
const AXO_ITEMS = BUCKET_FOR.axolotl;
// The bucket item that carries this creature, or 0.
export const bucketFor = (kind, variant = 0) => (BUCKET_FOR[kind] ? BUCKET_FOR[kind][kind === 'axolotl' ? variant : 0] : 0);
// What is inside a bucket item: { kind, variant } or null.
export function creatureOfBucket(id) {
  if (AXO_ITEMS.includes(id)) return { kind: 'axolotl', variant: AXO_ITEMS.indexOf(id) };
  for (const k of ['cod', 'salmon', 'tropical', 'tadpole']) if (BUCKET_FOR[k][0] === id) return { kind: k, variant: 0 };
  return null;
}
export const isBucket = id => id === CI.BUCKET || id === CI.WATER_BUCKET || id === CI.LAVA_BUCKET || !!creatureOfBucket(id);

// What happens when a bucket is used. target: { type: 'water' | 'lava' | 'creature' | 'place', kind, variant }.
// Returns null (nothing), or { action, give (the item that replaces the held one), block (to place), take (block to remove), kind, variant }.
export function bucketUse(held, target) {
  if (!target) return null;
  if (held === CI.BUCKET) {
    if (target.type === 'water') return { action: 'scoop', give: CI.WATER_BUCKET, take: BASE.WATER };
    if (target.type === 'lava') return { action: 'scoop', give: CI.LAVA_BUCKET, take: 49 };
    return null;
  }
  if (held === CI.WATER_BUCKET) {
    if (target.type === 'creature') {
      const k = KINDS[target.kind];
      if (!k || !k.bucket) return null;
      const give = bucketFor(target.kind, target.variant);
      return give ? { action: 'catch', give } : null;
    }
    if (target.type === 'place') return { action: 'place', give: CI.BUCKET, block: BASE.WATER };
    return null;
  }
  if (held === CI.LAVA_BUCKET) return target.type === 'place' ? { action: 'place', give: CI.BUCKET, block: 49 } : null;
  const inside = creatureOfBucket(held);
  if (inside && target.type === 'place') return { action: 'release', give: CI.BUCKET, block: BASE.WATER, kind: inside.kind, variant: inside.variant };
  return null;
}

// ---------- allays ----------
export const ALLAY_RANGE = 16, ALLAY_CARRY = 16;
// Give an allay an item: from then on it collects that item. Returns true if it took it.
export function allayTake(rec, itemId) {
  if (!itemId) return false;
  rec.item = itemId;
  rec.keep = true;
  return true;
}
// The nearest dropped item the allay wants, from a list of { id, x, y, z }. null if none.
export function allayTarget(rec, drops, pos, range = ALLAY_RANGE) {
  if (!rec.item) return null;
  let best = null, bd = range;
  for (const d of drops) {
    if (d.id !== rec.item) continue;
    const dist = Math.hypot(d.x - pos.x, d.y - pos.y, d.z - pos.z);
    if (dist < bd) { bd = dist; best = d; }
  }
  return best;
}

// ---------- sniffers ----------
export const EGG_HATCH = 60;                     // seconds for a Sniffer Egg to hatch
export const SNIFF_MIN = 45, SNIFF_MAX = 100;    // seconds between digs
export const nextSniff = rnd => SNIFF_MIN + rnd() * (SNIFF_MAX - SNIFF_MIN);
const SNIFF_LOOT = [[CI.TORCHFLOWER_SEEDS, 0.55], [CI.PITCHER_POD, 0.45]];
// What a sniffer digs up (r is a roll from 0 to 1).
export function sniffLoot(r) {
  let a = 0;
  for (const [id, p] of SNIFF_LOOT) { a += p; if (r < a) return id; }
  return SNIFF_LOOT[SNIFF_LOOT.length - 1][0];
}
// Sniffers can only dig where it is soft.
export const SOFT = [BASE.GRASS, BASE.DIRT, BASE.FARMLAND, BASE.MOSS, BASE.MYCELIUM];
export const canSniffOn = id => SOFT.includes(id);
// Ancient seeds grow into flowers: the block a seed item makes (0 if it is not a seed).
export const SEED_BLOCK = { [CI.TORCHFLOWER_SEEDS]: CB.TORCHFLOWER, [CI.PITCHER_POD]: CB.PITCHER_PLANT };
export const seedBlock = id => SEED_BLOCK[id] || 0;

// ---------- bees and hives ----------
export const HIVE_MAX = 5;                       // honey a hive holds before it is full
export const isHome = id => id === CB.BEEHIVE || id === CB.BEE_NEST;
export const FLOWER_BLOCKS = [83, 84, CB.TORCHFLOWER, CB.PITCHER_PLANT];       // Pink and Yellow Flowers (places), ancient flowers
// A bee brings home pollen: honey +1 (up to full). Returns the new level.
export const addHoney = level => Math.min(HIVE_MAX, (level || 0) + 1);
// Take honey from a hive. With a Glass Bottle you get a Honey Bottle, with an empty hand some Honeycomb.
// Returns { ok, give: [ids], bottle (a bottle was used), msg }.
export function harvestHive(level, heldId) {
  if ((level || 0) < HIVE_MAX) return { ok: false, give: [], bottle: false, msg: `The hive is not full yet (${level || 0} of ${HIVE_MAX}). Bees are still bringing honey.` };
  if (heldId === CI.GLASS_BOTTLE) return { ok: true, give: [CI.HONEY_BOTTLE], bottle: true, msg: 'A Honey Bottle! Eat it for 6 food points.' };
  return { ok: true, give: [CI.HONEYCOMB, CI.HONEYCOMB, CI.HONEYCOMB], bottle: false, msg: 'Honeycomb! Use a Glass Bottle to get honey to drink.' };
}
export const BEES_ON_BREAK = 4;                  // breaking a hive makes this many angry bees
export const BEE_STING = 2;                      // one heart

// ---------- mermaids ----------
export const QUEEN_PEARLS = 10;
// Gifts the mermaids like: item id -> pearls. Fish are the common gift.
export const MERMAID_GIFTS = { 1051: 1, 1052: 1, 1073: 5 };         // Raw Fish, Cooked Fish, Kraken Tooth
export const mermaidGift = id => MERMAID_GIFTS[id] || 0;
// The queen's answer. queen: { given }. pearls: how many Sea Pearls you carry.
export function queenAsk(queen, pearls) {
  if (queen.given) return { action: 'done', msg: 'The Queen smiles. "Look after the trident, friend of the sea."' };
  if (pearls < QUEEN_PEARLS) return { action: 'need', msg: `"Bring me ${QUEEN_PEARLS} Sea Pearls and I will give you my Trident." (You have ${pearls}.)` };
  return { action: 'give', take: QUEEN_PEARLS, give: CI.TRIDENT, msg: 'The Queen gives you the Trident! Throw it with right click: it flies back to you.' };
}
export const MERMAID_TALK = [
  'Fish for pearls? Give me a fish and I will give you a Sea Pearl.',
  'Our palace is lit by Sea Lanterns. Pretty, yes?',
  'The Queen has a Trident. Ten Sea Pearls and it is yours!',
  'Careful in the kelp. The fish hide there.',
  'Breathe easy here: the palace has air bubbles.',
];

// ---------- the Trident ----------
export const TRIDENT_RANGE = 14, TRIDENT_SPEED = 26, TRIDENT_DMG = 9, TRIDENT_COOLDOWN = 1.5;
// How far along its path the thrown trident is at age t: it flies out, stops, and comes back. Returns { d, back }.
export function tridentAt(t, range = TRIDENT_RANGE, speed = TRIDENT_SPEED) {
  const out = range / speed, ret = range / (speed * 0.8);
  if (t < out) return { d: t * speed, back: false, done: false };
  if (t < out + ret) return { d: range * (1 - (t - out) / ret), back: true, done: false };
  return { d: 0, back: true, done: true };
}

// ---------- the Mermaid Kingdom ----------
// A sunken city in deep ocean: a round bowl of coral blocks, a palace with a throne, four towers, four houses,
// lit paths and a ring of kelp. Everything is under water (the sea is at height 20). world.js chooses where it goes.
export const KINGDOM = { REGION: 192, CHANCE: 0.55, R: 16, FLOOR: 12, EDGE: 20 };
const CORALS = [CB.CORAL_PINK, CB.CORAL_BLUE, CB.CORAL_ORANGE, CB.CORAL_PURPLE];
const TOWERS = [[8, 8], [-8, 8], [8, -8], [-8, -8]];
const HOUSES = [[10, 0], [-10, 0], [0, 10], [0, -10]];
const PATH_LAMPS = [[6, 2], [6, -2], [-6, 2], [-6, -2], [2, 6], [-2, 6], [2, -6], [-2, -6]];

// The block at (u, v) in the kingdom (u, v: blocks from its middle) at height h above the floor (h = 0 is the floor).
// `roll(salt)` is a deterministic number from 0 to 1 for this spot. Returns a block id, or -1 to leave the water.
export function kingdomBlock(u, v, h, roll) {
  const d = Math.hypot(u, v), au = Math.abs(u), av = Math.abs(v), m = Math.max(au, av);
  if (d > KINGDOM.R - 0.5) return -1;
  const onPath = au <= 1 || av <= 1;
  // the floor
  if (h === 0) {
    if (m <= 4) return CB.CORAL_PINK;
    if (d <= 7) return (u + v) & 1 ? CB.CORAL_BLUE : CB.CORAL_PURPLE;
    if (onPath && d <= 13) return CB.CORAL_ORANGE;
    return roll(1) < 0.08 ? BASE.PRISMARINE : BASE.SAND;
  }
  // the palace: walls 5 high, a roof, a door facing south and lantern windows
  if (m <= 4) {
    if (h > 7) return -1;
    if (h === 6) return CB.CORAL_PURPLE;
    if (h === 7) return m <= 1 ? (m === 0 ? CB.SEA_LANTERN : CB.CORAL_PINK) : -1;
    if (m === 4) {
      if (v === -4 && au <= 1 && h <= 3) return -1;                      // the door
      if (h === 3 && (u + v) % 2 === 0) return CB.SEA_LANTERN;
      return au === 4 && av === 4 ? CB.CORAL_ORANGE : CORALS[(au + av + h) % 2 ? 0 : 1];
    }
    if (h === 1 && v === 2 && au <= 1) return CB.CORAL_ORANGE;             // the throne dais
    if (h === 1 && u === -3 && v === 3) return BASE.MYTHIC_CHEST;
    if (h === 5 && au === 3 && av === 3) return CB.SEA_LANTERN;
    return -1;
  }
  for (let i = 0; i < 4; i++) {                                           // towers at the corners
    const [tu, tv] = TOWERS[i];
    if (Math.abs(u - tu) <= 1 && Math.abs(v - tv) <= 1) {
      if (h <= 4) return CORALS[i];
      return h === 5 && u === tu && v === tv ? CB.SEA_LANTERN : -1;
    }
  }
  for (let i = 0; i < 4; i++) {                                           // houses on the paths
    const [hu, hv] = HOUSES[i];
    const du = u - hu, dv = v - hv;
    if (Math.abs(du) > 1 || Math.abs(dv) > 1) continue;
    if (h === 3) return CORALS[(i + 1) % 4];
    if (h > 3) return -1;
    if (du === 0 && dv === 0) return -1;                                  // inside
    const gap = hu !== 0 ? du === -Math.sign(hu) && dv === 0 : dv === -Math.sign(hv) && du === 0;
    return gap ? -1 : CORALS[i];
  }
  for (const [lu, lv] of PATH_LAMPS) {                                    // lamp posts
    if (u === lu && v === lv) return h <= 2 ? CB.CORAL_PINK : h === 3 ? CB.SEA_LANTERN : -1;
  }
  if (d >= 9 && !onPath && h <= 5 && roll(2) < 0.2 && h <= 1 + Math.floor(roll(3) * 5)) return CB.KELP;   // kelp
  return -1;
}

// Where the mermaids float: 6 around the palace, and the queen on her dais. Positions are world coordinates.
export function kingdomPeople(cx, cz) {
  const out = [{ kind: 'mermaid_queen', x: cx + 0.5, y: KINGDOM.FLOOR + 2, z: cz + 2.5 }];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.4, r = i % 2 ? 6.5 : 11.5;
    out.push({ kind: 'mermaid', x: cx + 0.5 + Math.cos(a) * r, y: KINGDOM.FLOOR + 1.5 + (i % 3) * 1.2, z: cz + 0.5 + Math.sin(a) * r });
  }
  return out;
}

// Is a point inside the kingdom's water (so you can breathe)? (cx, cz) is its middle.
export function inKingdom(cx, cz, x, y, z) {
  return Math.hypot(x - cx, z - cz) <= KINGDOM.R && y >= KINGDOM.FLOOR && y <= KINGDOM.EDGE;
}

// ---------- saving ----------
const r2 = n => Math.round(n * 100) / 100;
export const saveWorthy = rec => !!rec.keep;
export function packCreature(rec, pos, yaw = 0) {
  return { k: rec.kind, x: r2(pos.x), y: r2(pos.y), z: r2(pos.z), yw: r2(yaw), v: rec.variant, hp: r2(rec.hp), a: Math.round(rec.age), it: rec.item, c: rec.carry };
}
// Back from a save. Returns { rec, pos, yaw } or null for bad data.
export function unpackCreature(o) {
  if (!o || typeof o !== 'object' || !isCreatureKind(o.k)) return null;
  if (![o.x, o.y, o.z].every(Number.isFinite)) return null;
  const rec = newCreature(o.k, { variant: Math.max(0, Math.min(3, Number(o.v) || 0)), age: Number(o.a) || 0, item: Number(o.it) || 0, keep: true });
  if (Number.isFinite(o.hp)) rec.hp = Math.max(1, Math.min(KINDS[o.k].hp, o.hp));
  rec.carry = Math.max(0, Number(o.c) || 0);
  return { rec, pos: { x: o.x, y: o.y, z: o.z }, yaw: Number(o.yw) || 0 };
}
export const newState = () => ({ queenGiven: false, hives: {}, eggs: [] });
