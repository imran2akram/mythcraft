// Rules for rides and pets that need no Three.js: what each kind can do, taming, dragon growth,
// drops and the save format. pets.js uses these; test/pets.test.mjs checks them.
import { PET_I as P, MEAT } from './petitems.js';
import { MYTH_PET_KINDS } from './mythpets.js';
import { ANIMAL_PET_KINDS } from './animalpets.js';
import { VEHICLE_KINDS } from './vehicles.js';

// tameItems entry for every kind of meat (the survival meats), all with the same chance
const meat = n => Object.fromEntries(MEAT.map(id => [id, n]));

export const ADULT_AGE = 600;        // seconds as a pet before the baby dragon grows up (10 minutes)
export const MEAT_TO_GROW = 20;      // ...or feed it this much meat
export const HATCH_TIME = 60;        // seconds the Dragon Egg wobbles
export const BUCKS_TO_TAME = 3;      // a wild horse bucks you off this many times, then it is tame

// group: 'ride' (mounts), 'pet' (follows you once tame), 'vehicle' (boat, carpet), 'wild' (just lives there)
// ride: how it moves when ridden. speed is blocks per second, jump is the up speed (gravity is 28).
// tame: 'mount' (ride it until it gives up), 'item' (feed it), 'auto' (yours from the start), 'none'.
// tameItems: item id -> how much of the taming bar one gives (1 = tame).
// biomes: indexes in world.js BIOME_NAMES (0 Plains, 1 Forest, 2 Desert, 3 Snow, 4 Jungle, 5 Mountains).
export const KINDS = {
  horse: { name: 'Horse', w: 0.9, h: 1.6, group: 'ride', ride: 'ground', speed: 9, jump: 11.5, seat: 1.35, saddle: true,
    tame: 'mount', tameItems: { [P.APPLE]: 0.5 }, hp: 20, wild: { biomes: [0], weight: 0.4, cap: 4 } },
  unicorn: { name: 'Unicorn', w: 0.9, h: 1.7, group: 'ride', ride: 'ground', speed: 10, jump: 11.5, seat: 1.4, saddle: false,
    tame: 'item', tameItems: { [P.GOLDEN_APPLE]: 1, [P.APPLE]: 0.34 }, hp: 30, heals: 0.6, trail: true,
    wild: { biomes: [0], weight: 0.04, cap: 1 } },
  camel: { name: 'Camel', w: 1.2, h: 2.2, group: 'ride', ride: 'ground', speed: 4.5, jump: 8.5, seat: 2.2, saddle: true, seats: 2, dash: true,
    tame: 'mount', tameItems: { [P.APPLE]: 0.5 }, hp: 30, wild: { biomes: [2], weight: 0.4, cap: 3 } },
  royal_griffin: { name: 'Royal Griffin', w: 1.6, h: 1.5, group: 'ride', ride: 'fly', speed: 9, vspeed: 7, seat: 1.5, saddle: true,
    tame: 'item', tameItems: { ...meat(0.5) }, hp: 40, wild: { biomes: [5], weight: 0.12, cap: 1, fly: true } },
  trex: { name: 'T-Rex', w: 1.6, h: 2.6, group: 'ride', ride: 'ground', speed: 7, jump: 10, seat: 2.7, saddle: true,
    tame: 'item', tameItems: { ...meat(0.5) }, hp: 60, wild: { biomes: [4], weight: 0.1, cap: 1 } },
  triceratops: { name: 'Triceratops', w: 1.5, h: 1.7, group: 'ride', ride: 'ground', speed: 5.5, jump: 9, seat: 1.8, saddle: true,
    tame: 'item', tameItems: { [P.APPLE]: 0.5 }, hp: 50, wild: { biomes: [4], weight: 0.25, cap: 2 } },
  // The Llama comes with the Wandering Trader (structfx.js): it never spawns wild. Tame it with an apple, saddle it and ride.
  llama: { name: 'Llama', w: 0.9, h: 1.9, group: 'ride', ride: 'ground', speed: 6.5, jump: 8.5, seat: 1.6, saddle: true,
    tame: 'mount', tameItems: { [P.APPLE]: 0.5, [P.GOLDEN_APPLE]: 1 }, hp: 20 },
  wolf: { name: 'Wolf', w: 0.7, h: 0.9, group: 'pet', speed: 5.5, jump: 8, follows: true, attacks: true, dmg: 4,
    tame: 'item', tameItems: { [P.BONE]: 0.4 }, hp: 20, wild: { biomes: [1, 3], weight: 0.4, cap: 4 } },
  cat: { name: 'Cat', w: 0.5, h: 0.7, group: 'pet', speed: 5, jump: 8, follows: true, scaresCreepers: true,
    tame: 'item', tameItems: { ...meat(0.4) }, hp: 10, wild: { biomes: [0], weight: 0.2, cap: 3 } },
  // Minecraft mobs part 2: foxes and ocelots trust you when you feed them (that is taming); the strider walks on lava when ridden.
  fox: { name: 'Fox', w: 0.6, h: 0.7, group: 'pet', speed: 6, jump: 8, follows: true, tame: 'item', tameItems: { ...meat(0.5) }, hp: 10,
    wild: { biomes: [1, 3], weight: 0.3, cap: 3 } },
  ocelot: { name: 'Ocelot', w: 0.5, h: 0.7, group: 'pet', speed: 5.5, jump: 8, follows: true, scaresCreepers: true, tame: 'item', tameItems: { ...meat(0.4), 1051: 0.5, 1052: 0.5 }, hp: 10,
    wild: { biomes: [4, 11], weight: 0.35, cap: 3 } },
  strider: { name: 'Strider', w: 0.9, h: 1.7, group: 'ride', ride: 'ground', speed: 5, jump: 6, seat: 1.7, saddle: true, lava: true,
    tame: 'mount', tameItems: {}, hp: 20 },
  pet_slime: { name: 'Pet Slime', w: 0.7, h: 0.7, group: 'pet', speed: 4, jump: 9, follows: true, hop: true,
    tame: 'item', tameItems: { [P.SLIMEBALL]: 1, [P.APPLE]: 1, ...meat(1) }, hp: 10,
    wild: { biomes: [0, 1, 4], weight: 0.15, cap: 2, low: true } },
  armadillo: { name: 'Armadillo', w: 0.6, h: 0.5, group: 'wild', speed: 2.5, jump: 7, tame: 'none', tameItems: {}, hp: 10,
    wild: { biomes: [2], weight: 0.3, cap: 3 } },
  pet_dragon: { name: 'Pet Dragon', w: 1.6, h: 1.4, group: 'pet', ride: 'fly', speed: 10, vspeed: 8, seat: 1.45, saddle: false,
    follows: true, flies: true, fireball: true, tame: 'auto', tameItems: { ...meat(0) }, hp: 60 },
  boat: { name: 'Boat', w: 1.4, h: 0.6, group: 'vehicle', ride: 'boat', speed: 9, seat: 0.45, saddle: false, tame: 'auto', tameItems: {}, hp: 1, item: P.BOAT },
  magic_carpet: { name: 'Magic Carpet', w: 1.2, h: 0.2, group: 'vehicle', ride: 'fly', speed: 4, vspeed: 3, seat: 0.2, saddle: false,
    tame: 'auto', tameItems: {}, hp: 1, item: P.MAGIC_CARPET, noFall: true },
  robot_miner: { name: 'Robot Miner', w: 0.6, h: 0.9, group: 'pet', speed: 4.5, jump: 8, follows: true, miner: true, tame: 'auto', tameItems: {}, hp: 30,
    item: P.ROBOT_MINER },
};
Object.assign(KINDS, MYTH_PET_KINDS);       // Mythcraft pets: Fire Fox, Cloud Whale, Mini Dragons, Robot Dog, Star Deer, Baby Yeti (mythpets.js)
Object.assign(KINDS, ANIMAL_PET_KINDS);     // real animals: Elephant, Zebra, Ostrich, Lion Cub (animalpets.js)
Object.assign(KINDS, VEHICLE_KINDS);       // cars, bus, truck, tractor, motorbike, train, plane, helicopter (vehicles.js)
export const PET_KEYS = Object.keys(KINDS);
export const COATS = [0x8b5a2b, 0x222222, 0xeeeeee, 0xa0522d, 0xd9b36a, 0x8c8c8c];    // horse colours
const NAMES = ['Biscuit', 'Pip', 'Maple', 'Comet', 'Bean', 'Nova', 'Pebble', 'Sunny', 'Ziggy', 'Mochi', 'Dusty', 'Rocket'];

export const isVehicle = kind => KINDS[kind].group === 'vehicle';

// A fresh record for a pet or mount (plain data, no models).
export function newPet(kind, opts = {}) {
  const def = KINDS[kind];
  const rnd = opts.rnd || Math.random;
  const tamed = opts.tamed ?? def.tame === 'auto';
  return {
    kind, name: opts.name || NAMES[Math.floor(rnd() * NAMES.length)], tamed,
    tameP: tamed ? 1 : 0,            // taming bar, 0 to 1
    bucks: 0,                        // times a wild mount has thrown its rider
    saddled: false, armor: false, sit: false, mine: false,
    age: 0, meat: 0,                 // the dragon: seconds as a pet, and meat eaten
    coat: Math.floor(rnd() * COATS.length),
    hp: def.hp,
  };
}

// Give a wild animal an item it likes. Returns { used, tamed, msg }.
export function feedTame(rec, itemId) {
  const def = KINDS[rec.kind];
  const gain = def.tameItems[itemId];
  if (rec.tamed || !gain) return { used: false, tamed: false, msg: '' };
  rec.tameP = Math.min(1, rec.tameP + gain);
  if (rec.tameP >= 1) { rec.tamed = true; return { used: true, tamed: true, msg: `${def.name} is tame now!` }; }
  return { used: true, tamed: false, msg: `${def.name} likes it. A bit more...` };
}

// A wild mount throws its rider off. Returns true when that was the last time (it is tame now).
export function buckOff(rec) {
  rec.bucks++;
  rec.tameP = Math.min(1, rec.bucks / BUCKS_TO_TAME);
  if (rec.bucks >= BUCKS_TO_TAME) { rec.tamed = true; return true; }
  return false;
}

// Can this one be ridden right now? { ok, why }.
export function canRide(rec) {
  const def = KINDS[rec.kind];
  if (!def.ride) return { ok: false, why: '' };
  if (rec.kind === 'pet_dragon' && !isAdult(rec)) return { ok: false, why: 'The baby dragon is too small to ride. Feed it or wait!' };
  if (!rec.tamed && def.tame !== 'mount') return { ok: false, why: `Tame the ${def.name} first.` };
  if (rec.tamed && def.saddle && !rec.saddled) return { ok: false, why: `The ${def.name} needs a Saddle. Right-click it holding one.` };
  return { ok: true, why: '' };
}

// ---- the pet dragon ----
export const isAdult = rec => rec.age >= ADULT_AGE || rec.meat >= MEAT_TO_GROW;
// Add time as a pet. Returns true on the frame it grows up.
export function growDragon(rec, dt) {
  const was = isAdult(rec);
  if (!was) rec.age += dt;
  return !was && isAdult(rec);
}
export function feedDragon(rec) {
  const was = isAdult(rec);
  rec.meat++;
  return !was && isAdult(rec);
}
export const dragonScale = rec => (isAdult(rec) ? 1 : 0.45 + 0.4 * Math.min(1, Math.max(rec.age / ADULT_AGE, rec.meat / MEAT_TO_GROW)));

// A wolf in Wolf Armor takes half damage.
export const wolfDamage = (rec, dmg) => (rec.armor ? dmg / 2 : dmg);

// ---- drops ----
const FLYERS = ['dragon', 'griffin', 'phoenix', 'ghast', 'blaze', 'ender_dragon', 'wither'];
const FEATHER_CHANCE = { phoenix: 0.4, griffin: 0.3, dragon: 0.3, ender_dragon: 1, wither: 0.5, ghast: 0.15, blaze: 0.12 };
// Items a defeated monster drops, besides what main.js already gives. `rnd` returns 0..1.
export function dropsFor(key, rnd = Math.random) {
  const out = [];
  if (key === 'skeleton' && rnd() < 0.7) out.push(P.BONE);
  if (key === 'zombie') { if (rnd() < 0.25) out.push(P.BONE); if (rnd() < 0.3) out.push(MEAT[2]); }
  if (key === 'spider' && rnd() < 0.3) out.push(MEAT[0]);
  if (key === 'slime' && rnd() < 0.8) out.push(P.SLIMEBALL);
  if (FLYERS.includes(key) && rnd() < (FEATHER_CHANCE[key] || 0.1)) out.push(P.PHOENIX_FEATHER);
  return out;
}

// ---- where wild ones live ----
// Pick a kind for a spot. `low` is true for low, wet-ish ground. Returns a key or null.
export function pickWild(biome, low, night, rnd = Math.random) {
  const options = [];
  for (const [kind, def] of Object.entries(KINDS)) {
    if (!def.wild || !def.wild.biomes.includes(biome)) continue;
    if (def.wild.low && !low && !(night && rnd() < 0.3)) continue;      // pet slimes: low ground, or rarely at night
    if (def.wild.night && !night) continue;                              // the Star Deer only comes out at night
    options.push([kind, def.wild.weight]);
  }
  const total = options.reduce((s, [, w]) => s + w, 0);
  if (!total || rnd() > Math.min(1, total * 1.6)) return null;
  let r = rnd() * total;
  for (const [kind, w] of options) { r -= w; if (r <= 0) return kind; }
  return options[options.length - 1][0];
}

// ---- saving ----
// Only tamed animals, pets and vehicles are saved (wild ones come and go).
export const saveWorthy = rec => rec.tamed || rec.named || KINDS[rec.kind].group === 'vehicle';
const r2 = n => Math.round(n * 100) / 100;
export function packPet(rec, pos, yaw = 0) {
  return { k: rec.kind, x: r2(pos.x), y: r2(pos.y), z: r2(pos.z), yw: r2(yaw), n: rec.name, t: rec.tamed ? 1 : 0,
    s: rec.saddled ? 1 : 0, ar: rec.armor ? 1 : 0, sit: rec.sit ? 1 : 0, m: rec.mine ? 1 : 0,
    nm: rec.named ? 1 : 0, a: Math.round(rec.age), me: rec.meat, c: rec.coat, h: Math.round(rec.hp) };
}
// Read a saved pet back. Returns { rec, pos, yaw } or null when it is not valid.
export function unpackPet(o) {
  if (!o || !KINDS[o.k] || ![o.x, o.y, o.z].every(Number.isFinite)) return null;
  const rec = newPet(o.k, { tamed: !!o.t || KINDS[o.k].tame === 'auto', name: typeof o.n === 'string' ? o.n.slice(0, 16) : undefined });
  rec.named = !!o.nm;
  rec.saddled = !!o.s; rec.armor = !!o.ar; rec.sit = !!o.sit; rec.mine = !!o.m;
  rec.age = Number(o.a) || 0; rec.meat = Number(o.me) || 0;
  rec.coat = Number.isInteger(o.c) && o.c >= 0 && o.c < COATS.length ? o.c : 0;
  rec.hp = Number.isFinite(o.h) ? o.h : KINDS[o.k].hp;
  return { rec, pos: { x: o.x, y: o.y, z: o.z }, yaw: Number(o.yw) || 0 };
}
