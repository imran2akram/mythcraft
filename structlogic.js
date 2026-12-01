// Rules for the Minecraft-style structures that need no graphics: villager trades, restocking, Hero of the Village,
// raid waves, the wandering trader, treasure map hints, loot tables and the Mining Fatigue time.
// Imports only ids (items.js, blocks.js), so test/structures.test.mjs can run it with Three.js available.
import { B } from './blocks.js';
import { I } from './items.js';

// ---------- small seeded random ----------
export function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}
export function rng(seed) {                 // 0 to 1, same every time for the same seed
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rnd, list, n) => {            // n different items from list, in a seeded order
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
};

// ---------- villagers and their jobs ----------
export const JOBS = ['farmer', 'librarian', 'smith', 'fisher', 'cartographer'];
export const JOB_NAMES = { farmer: 'Farmer', librarian: 'Librarian', smith: 'Smith', fisher: 'Fisher', cartographer: 'Cartographer' };
export const JOB_COLORS = { farmer: 0x8a6a2a, librarian: 0xf2f2f2, smith: 0x3a3a3a, fisher: 0x3a6fa8, cartographer: 0x7a4a9a };
export const MAX_USES = [4, 6, 8];

const E = I.EMERALD;
// An offer: pay `give` ([id, n]), get `get` ([id, n]). `map: true` on a treasure map: the game fills in where it leads.
const o = (give, get, extra) => ({ give, get, ...extra });
const OFFERS = {
  farmer: {
    fixed: [o([I.WHEAT, 20], [E, 1]), o([E, 1], [I.BREAD, 6])],
    pool: [o([I.CARROT, 22], [E, 1]), o([I.POTATO, 26], [E, 1]), o([E, 1], [I.BAKED_POTATO, 4]), o([E, 3], [I.GOLDEN_CARROT, 2]), o([E, 1], [I.APPLE, 4])],
  },
  librarian: {
    fixed: [o([B.BOOKSHELF, 3], [E, 1]), o([E, 2], [I.JOKE_BOOK, 1])],
    pool: [o([E, 5], [I.BOOK_LEVITATE, 1]), o([E, 5], [I.BOOK_NIGHT, 1]), o([E, 5], [I.BOOK_SPEED, 1]), o([I.STICK, 16], [E, 1])],
  },
  smith: {
    fixed: [o([I.COAL, 15], [E, 1]), o([E, 6], [I.IRON_PICKAXE, 1])],
    pool: [o([I.IRON_INGOT, 4], [E, 1]), o([E, 8], [I.IRON_SWORD, 1]), o([E, 7], [I.IRON_AXE, 1]), o([E, 14], [I.DIAMOND_PICKAXE, 1]),
      o([E, 20], [I.DIAMOND_SWORD, 1]), o([E, 4], [I.IRON_SHOVEL, 1])],
  },
  fisher: {
    fixed: [o([I.RAW_FISH, 6], [E, 1]), o([E, 1], [I.COOKED_FISH, 5])],
    pool: [o([I.STRING, 15], [E, 1]), o([E, 3], [I.FISHING_ROD, 1]), o([I.FEATHER, 12], [E, 1]), o([E, 2], [I.BONE, 4])],
  },
  cartographer: {
    fixed: [o([E, 7], [I.MAP, 1]), o([E, 12], [I.TREASURE_MAP, 1], { map: true })],
    pool: [o([I.STICK, 16], [E, 1]), o([E, 4], [B.SIGN, 2]), o([E, 3], [B.ITEM_FRAME, 2]), o([E, 6], [B.PAINTING, 2])],
  },
};

// The trades of villager `id` (any string, like "x,z,3") with the given job: 3 to 5 offers, the same every time.
export function offersFor(job, id) {
  const def = OFFERS[job];
  if (!def) return [];
  const rnd = rng(hashStr(`${job}|${id}`));
  const extra = pick(rnd, def.pool, 1 + Math.floor(rnd() * 3));            // 1 to 3 more, so 3 to 5 in all
  const list = [...def.fixed, ...extra];
  return list.map(t => ({ ...t, max: MAX_USES[Math.floor(rnd() * MAX_USES.length)] }));
}

// A villager's shop: offers plus how many times each was used today.
export function newShop(job, id, day = 0) {
  const offers = offersFor(job, id);
  return { job, id, day, offers, uses: offers.map(() => 0) };
}
// Restock when a new day has begun (every offer gets its uses back).
export function restock(shop, day) {
  if (day > shop.day) { shop.day = day; shop.uses = shop.offers.map(() => 0); return true; }
  return false;
}

// Hero of the Village: the price of one offer is cut (never below 1).
export const heroPrice = n => (n <= 1 ? 1 : Math.max(1, Math.round(n * 0.6)));
export const priceOf = (offer, hero) => (hero ? heroPrice(offer.give[1]) : offer.give[1]);

// Can the player make trade `i`? `have(id)` says how many of an item they carry. Returns { ok, reason, cost }.
export function canTrade(shop, i, have, hero) {
  const t = shop.offers[i];
  if (!t) return { ok: false, reason: 'No such trade.', cost: 0 };
  if (shop.uses[i] >= t.max) return { ok: false, reason: 'Sold out until tomorrow.', cost: 0 };
  const cost = priceOf(t, hero);
  if (have(t.give[0]) < cost) return { ok: false, reason: 'Not enough to pay.', cost };
  return { ok: true, reason: '', cost };
}
// Make trade `i`: `take(id, n)` removes payment and `give(id, n)` hands over the goods. Returns the result of canTrade.
export function doTrade(shop, i, have, take, give, hero) {
  const c = canTrade(shop, i, have, hero);
  if (!c.ok) return c;
  take(shop.offers[i].give[0], c.cost);
  give(shop.offers[i].get[0], shop.offers[i].get[1], shop.offers[i]);
  shop.uses[i]++;
  return c;
}

// ---------- the wandering trader ----------
const TRADER_POOL = [
  o([E, 1], [B.SNOW, 8]), o([E, 2], [B.FLOWER_PINK, 4]), o([E, 3], [B.GLOWSTONE, 4]), o([E, 3], [B.PACKED_ICE, 4]),
  o([E, 2], [B.BAMBOO, 8]), o([E, 4], [B.MUSH_RED, 3]), o([E, 5], [B.CANDY_STRIPE, 6]), o([E, 6], [I.SADDLE, 1]),
  o([E, 2], [I.SLIMEBALL, 3]), o([E, 8], [I.GOLDEN_APPLE, 1]), o([E, 4], [B.MOSS, 6]), o([E, 5], [I.CRYSTAL, 1]),
  o([E, 3], [B.LOLLIPOP_PINK, 4]), o([E, 6], [I.ENDER_PEARL, 1]),
];
export function traderShop(seed) {
  const rnd = rng(seed);
  const offers = pick(rnd, TRADER_POOL, 5).map(t => ({ ...t, max: 2 + Math.floor(rnd() * 3) }));
  return { job: 'trader', id: `trader${seed}`, day: 0, offers, uses: offers.map(() => 0) };
}
export const TRADER_STAY = 240;          // seconds the trader stays near you
export const TRADER_CHANCE = 0.012;      // chance each check (every 10 s) in the daytime, when none is around
export const TRADER_COOLDOWN = 600;      // seconds before another may come

// ---------- raids ----------
export const RAID_WAVES = 3;
export const RAID_RADIUS = 48;                     // how close to the village's middle the player must be
// Who attacks in each wave, as [mob key, how many]. Easier on Easy, harder on Hard.
export function waveComposition(wave, difficulty = 'Normal') {
  const base = [
    [['pillager', 3], ['vindicator', 1]],
    [['pillager', 4], ['vindicator', 2]],
    [['pillager', 4], ['vindicator', 3], ['evoker', 1]],
  ][Math.max(0, Math.min(RAID_WAVES - 1, wave - 1))];
  const mul = difficulty === 'Easy' ? 0.6 : difficulty === 'Hard' ? 1.4 : 1;
  return base.map(([k, n]) => [k, k === 'evoker' && difficulty === 'Easy' ? 0 : Math.max(1, Math.round(n * mul))]).filter(([, n]) => n > 0);
}
export const waveSize = (wave, difficulty) => waveComposition(wave, difficulty).reduce((s, [, n]) => s + n, 0);

export const newRaid = (villageKey, difficulty = 'Normal') => ({ village: villageKey, difficulty, wave: 0, phase: 'prep', timer: 6, total: 0, outsideT: 0 });
// Move a raid on by dt seconds. `alive` = raiders still alive. Returns { spawn, won, lost } (spawn: a wave's composition).
export function raidStep(raid, alive, dt, opts = {}) {
  const out = { spawn: null, won: false, lost: false };
  if (raid.phase === 'won' || raid.phase === 'lost') return out;
  if (opts.lost) { raid.phase = 'lost'; out.lost = true; return out; }
  if (raid.phase === 'prep' || raid.phase === 'between') {
    raid.timer -= dt;
    if (raid.timer <= 0) {
      raid.wave++;
      raid.phase = 'fight';
      out.spawn = waveComposition(raid.wave, raid.difficulty);
      raid.total = out.spawn.reduce((s, [, n]) => s + n, 0);
    }
    return out;
  }
  if (alive <= 0) {                                 // wave beaten
    if (raid.wave >= RAID_WAVES) { raid.phase = 'won'; out.won = true; }
    else { raid.phase = 'between'; raid.timer = 5; }
  }
  return out;
}
// The raid bar: name and how full (raiders left in this wave).
export function raidBar(raid, alive) {
  const wave = Math.max(1, raid.wave);
  const frac = raid.phase === 'fight' && raid.total > 0 ? Math.max(0, Math.min(1, alive / raid.total)) : raid.phase === 'between' ? 0 : 1;
  return { text: raid.phase === 'prep' ? 'Raid: the raiders are coming...' : `Raid - Wave ${wave} of ${RAID_WAVES}`, frac };
}
export const HERO_DAYS = 1;               // Hero of the Village lasts one in-game day
export const heroActive = (until, now) => Number.isFinite(until) && now < until;

// ---------- Mining Fatigue (the Elder Guardian's curse) ----------
export const FATIGUE_SECONDS = 60;
export const FATIGUE_MINE_MUL = 3;        // mining takes this many times longer
export const fatigueMul = secondsLeft => (secondsLeft > 0 ? FATIGUE_MINE_MUL : 1);

// ---------- treasure maps ----------
const DIR_NAMES = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
// Where is the X? Facing: z going down is south (like Minecraft), x going up is east.
export function treasureHint(px, pz, tx, tz) {
  const dx = tx - px, dz = tz - pz;
  const dist = Math.round(Math.hypot(dx, dz));
  const a = (Math.atan2(dz, dx) + Math.PI * 2) % (Math.PI * 2);
  const dir = DIR_NAMES[Math.round(a / (Math.PI / 4)) % 8];
  if (dist <= 3) return { dist, dir, here: true, text: 'The X is right here! Dig down!' };
  return { dist, dir, here: false, text: `Treasure X: ${dist} blocks ${dir}` };
}

// ---------- loot ----------
const GEAR = [I.IRON_PICKAXE, I.IRON_SWORD, I.IRON_AXE, I.IRON_SHOVEL];
// What a chest of this kind holds. r(n) is a number from 0 to 1 that is the same every time for the same chest.
// Each entry: [item or block id, how many] (a treasure map has { map: true } as a third entry).
export function lootFor(kind, r) {
  const k = (n, lo, span) => lo + Math.floor(r(n) * span);
  switch (kind) {
    case 'village': return [[I.BREAD, k(1, 2, 4)], [I.IRON_INGOT, k(2, 1, 3)], [E, k(3, 1, 3)], [I.WHEAT_SEEDS, 4], [GEAR[k(4, 0, 4)], 1]];
    case 'ship': {
      const l = [[I.IRON_INGOT, k(1, 2, 4)], [I.GOLD_INGOT, k(2, 1, 3)], [E, k(3, 1, 4)], [B.PLANKS, 8], [I.COAL, k(4, 2, 5)]];
      if (r(5) < 0.7) l.push([I.TREASURE_MAP, 1, { map: true }]);
      return l;
    }
    case 'temple': return [[I.DIAMOND, k(1, 1, 3)], [I.GOLD_INGOT, k(2, 2, 4)], [E, k(3, 2, 4)], [I.IRON_INGOT, k(4, 2, 4)], [I.BONE, 3]];
    case 'mansion': return [[I.DIAMOND, k(1, 1, 3)], [I.GOLDEN_APPLE, 1], [E, k(2, 2, 5)], [I.IRON_INGOT, k(3, 3, 5)], [GEAR[k(4, 0, 4)], 1]];
    case 'mine': return [[I.IRON_INGOT, k(1, 1, 4)], [I.COAL, k(2, 3, 6)], [I.GOLD_INGOT, k(3, 1, 3)], [I.REDSTONE, k(4, 2, 5)], [B.RAIL_NS, 6]];
    case 'outpost': return [[I.ARROW, k(1, 6, 10)], [I.IRON_INGOT, k(2, 1, 4)], [I.WHEAT, 4], [E, k(3, 1, 3)], [I.GOLDEN_APPLE, 1]];
    case 'buried': return [[I.HEART_OF_THE_SEA, 1], [I.DIAMOND, k(1, 2, 3)], [I.GOLD_INGOT, k(2, 4, 5)], [I.IRON_INGOT, k(3, 4, 6)], [E, k(4, 2, 4)]];
    case 'monument': return [[B.GOLD_BLOCK, k(1, 2, 3)], [I.PRISMARINE_SHARD, k(2, 4, 6)], [I.DIAMOND, k(3, 1, 3)], [B.SEA_LANTERN, 4]];
    case 'vault': return [[I.DIAMOND, k(1, 2, 3)], [E, k(2, 3, 5)], [I.IRON_INGOT, k(3, 4, 6)], [I.GOLDEN_APPLE, 1], [I.ENDER_PEARL, k(4, 0, 2)]].filter(([, n]) => n > 0);
    default: return [[E, 1]];
  }
}
// Which kind of loot a chest block holds (null for blocks that are not loot chests).
export function chestKind(id) {
  const map = {
    [B.CHEST_VILLAGE]: 'village', [B.CHEST_SHIP]: 'ship', [B.CHEST_TEMPLE]: 'temple', [B.CHEST_MANSION]: 'mansion',
    [B.CHEST_MINE]: 'mine', [B.CHEST_OUTPOST]: 'outpost', [B.CHEST_BURIED]: 'buried', [B.CHEST_MONUMENT]: 'monument',
  };
  return map[id] || null;
}

// ---------- trial keys and vaults ----------
// A vault opens once for each player: `opened` is a list of "x,y,z" strings kept in the save.
export const vaultKey = (x, y, z) => `${x},${y},${z}`;
export function tryVault(opened, x, y, z, haveKey) {
  const k = vaultKey(x, y, z);
  if (opened.includes(k)) return { ok: false, reason: 'You already opened this vault.' };
  if (!haveKey) return { ok: false, reason: 'The vault needs a Trial Key. Win a Trial to get one.' };
  return { ok: true, key: k };
}

// ---------- villagers' day ----------
// Villagers go home at night and to work in the day.
export const villagerShouldBeHome = (dayTime, raidOn) => raidOn || dayTime > 0.55 || dayTime < 0.05;
