// Coins, the shop, daily challenges and trophies. No Three.js here, so it also runs in Node tests.
// Per-world numbers (coins, day, daily progress, treasure hunt, best race) live in localStorage under
// `blockRealms.modes.<world id>`. Trophies are for every world: `blockRealms.trophies`.
import { B } from './blocks.js';
import { I } from './items.js';
import { SHOP as K6_SHOP } from './k6logic.js';
import { addGold, goldForTrophy } from './storelogic.js';
import { K9_TROPHIES } from './k9modes.js';

const WORLD_KEY = id => `blockRealms.modes.${id}`;
export const TROPHY_KEY = 'blockRealms.trophies';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked: lasts for this visit only */ }
}

// ---------- per-world state ----------
export const newState = () => ({ coins: 0, day: 1, dc: { day: 1, n: 0, done: false }, bestRace: null, treasure: null, wins: 0 });

export function loadState(worldId) {
  const s = { ...newState(), ...readJson(WORLD_KEY(worldId), {}) };
  if (!Number.isFinite(s.coins) || s.coins < 0) s.coins = 0;
  if (!Number.isInteger(s.day) || s.day < 1) s.day = 1;
  if (!s.dc || typeof s.dc !== 'object') s.dc = { day: s.day, n: 0, done: false };
  return s;
}
export const saveState = (worldId, st) => { if (worldId !== 'blocklab-test') writeJson(WORLD_KEY(worldId), st); };      // the Block Lab test world is never saved (modrun.js)

// ---------- coins ----------
// Coins for defeating a monster: 1 to 5.
const COIN_FOR = {
  zombie: 1, skeleton: 1, spider: 1, slime: 1, creeper: 2, enderman: 3, blaze: 2, piglin: 2, magma_cube: 2, ghast: 3,
  basilisk: 4, dragon: 5, griffin: 5, phoenix: 5, hydra: 5, kraken: 5, wendigo: 5, robot_hunter: 5, warden: 5,
  wither: 5, ender_dragon: 5, end_crystal: 0,
  ice_dragon: 5, pirate_captain: 5, pirate_zombie: 2, pirate_skeleton: 2, giant_slime: 5, slime_medium: 1, slime_small: 1, alien: 2,   // Legends
};
export const coinsForKill = key => Math.max(0, Math.min(5, COIN_FOR[key] ?? 1));

// ---------- the shop ----------
// What you can buy: [item or block id, how many, price in coins].
export const SHOP_ITEMS = [
  { id: I.APPLE, n: 1, price: 3 },
  { id: I.SNOWBALL, n: 8, price: 4 },
  { id: B.PLANKS, n: 16, price: 6 },
  { id: I.WOOD_PICKAXE, n: 1, price: 5 },
  { id: I.STONE_SWORD, n: 1, price: 8 },
  { id: B.STONE_BRICKS, n: 16, price: 10 },
  { id: I.FLINT_STEEL, n: 1, price: 10 },
  { id: B.GLOWSTONE, n: 8, price: 12 },
  { id: B.BOOKSHELF, n: 4, price: 12 },
  { id: B.BED, n: 1, price: 15 },
  { id: I.IRON_PICKAXE, n: 1, price: 20 },
  { id: B.OBSIDIAN, n: 4, price: 25 },
  { id: I.ENDER_PEARL, n: 1, price: 30 },
  { id: I.DIAMOND, n: 1, price: 40 },
  { id: I.DIAMOND_SWORD, n: 1, price: 60 },
];

SHOP_ITEMS.push(...K6_SHOP);      // Food and cooking: ingredients, Pizza Oven, Shop Counter, Picnic Blanket

// Try to buy shop item `index` with `coins`. Returns { ok, coins, reason }: `coins` is what is left.
export function buy(coins, index) {
  const it = SHOP_ITEMS[index];
  if (!it) return { ok: false, coins, reason: 'No such item.' };
  if (!(coins >= it.price)) return { ok: false, coins, reason: `You need ${it.price - Math.max(0, coins)} more coins.` };
  return { ok: true, coins: coins - it.price, reason: '' };
}

// ---------- daily challenges ----------
// stat names are the ones the game counts (see record() in main.js).
export const DAILY = [
  { id: 'stone20', text: 'Mine 20 stone', stat: `mine:${B.STONE}`, goal: 20, coins: 8 },
  { id: 'zombie5', text: 'Defeat 5 zombies', stat: 'kill:zombie', goal: 5, coins: 12 },
  { id: 'walk500', text: 'Walk 500 blocks', stat: 'walk', goal: 500, coins: 8 },
  { id: 'place50', text: 'Place 50 blocks', stat: 'place', goal: 50, coins: 8 },
  { id: 'wood10', text: 'Chop 10 wood', stat: `mine:${B.WOOD}`, goal: 10, coins: 6 },
  { id: 'dirt20', text: 'Dig 20 dirt', stat: `mine:${B.DIRT}`, goal: 20, coins: 5 },
  { id: 'coal5', text: 'Mine 5 coal', stat: `mine:${B.COAL}`, goal: 5, coins: 8 },
  { id: 'iron3', text: 'Mine 3 iron ore', stat: `mine:${B.IRON}`, goal: 3, coins: 12 },
  { id: 'skel3', text: 'Defeat 3 skeletons', stat: 'kill:skeleton', goal: 3, coins: 10 },
  { id: 'spider3', text: 'Defeat 3 spiders', stat: 'kill:spider', goal: 3, coins: 10 },
  { id: 'monsters8', text: 'Defeat 8 monsters', stat: 'kill:*', goal: 8, coins: 14 },
  { id: 'walk1000', text: 'Walk 1000 blocks', stat: 'walk', goal: 1000, coins: 15 },
  { id: 'place100', text: 'Place 100 blocks', stat: 'place', goal: 100, coins: 15 },
  { id: 'sand15', text: 'Dig 15 sand', stat: `mine:${B.SAND}`, goal: 15, coins: 5 },
];

// A number from 0 to 1 that depends on the numbers given (the same every time).
export function hash01(...nums) {
  let h = 2166136261;
  for (const n of nums) {
    h = Math.imul(h ^ (n | 0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h ^= h >>> 13;
  }
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// The challenge for one day of one world. The same seed and day always give the same challenge.
export const dailyChallenge = (seed, day) => DAILY[Math.floor(hash01(seed, day, 77) * DAILY.length)];

// Count something that happened. Returns the challenge if this just completed it, else null.
// `st` is the world's state; `seed` picks the challenge.
export function dailyProgress(st, seed, stat, amount) {
  const ch = dailyChallenge(seed, st.dc.day);
  if (st.dc.done || ch.stat !== stat) return null;
  st.dc.n += amount;
  if (st.dc.n >= ch.goal) { st.dc.done = true; st.dc.n = ch.goal; return ch; }
  return null;
}

// A new day dawns: count it and start a fresh challenge.
export function nextDay(st) {
  st.day++;
  st.dc = { day: st.day, n: 0, done: false };
  return st.day;
}

// ---------- trophies ----------
// Bosses shown in the trophy room, [mob key, name]. Anything not defeated yet shows locked.
export const TROPHY_BOSSES = [
  ['ender_dragon', 'Ender Dragon'], ['wither', 'Wither'], ['warden', 'Warden'], ['kraken', 'Kraken'],
  ['hydra', 'Hydra'], ['dragon', 'Dragon'], ['griffin', 'Griffin'], ['phoenix', 'Phoenix'],
  ['basilisk', 'Basilisk'], ['wendigo', 'Wendigo'], ['robot_hunter', 'AI Hunter'],
  ['ice_dragon', 'Ice Dragon'], ['pirate_captain', 'Pirate Captain'], ['giant_slime', 'Giant Slime'],
];
// Mode wins: [key, name].
export const TROPHY_WINS = [
  ['treasure', 'Treasure Hunt: found all 5'], ['race', 'Race: finished 3 laps'], ['contest', 'Building Contest'],
  ['seek', 'Hide and Seek: survived a round'], ['snow', 'Snowball Fight: team win'], ['team', 'Team Battle: won'],
  ['parkour', 'Parkour: finished'], ['tntrun', 'TNT Run: 1 minute'], ['spleef', 'Spleef: last one standing'], ['koth', 'King of the Hill: won'],
  ['waves', 'Zombie Waves: 5 waves'], ['bossrush', 'Boss Rush: all five'], ['scavenger', 'Scavenger Hunt: found all'], ['story', 'Story Mode: finished'],
  ['easter', 'Easter Egg Hunt: found all 10 golden eggs'],
  ['cook', 'Cooking Competition'],
  ['carpetrace', 'Magic Carpet Race: finished'], ['wizardduel', 'Wizard Duel: won'],
];
TROPHY_WINS.push(...K9_TROPHIES);       // K9 games (k9modes.js)

export const loadTrophies = () => {
  const t = readJson(TROPHY_KEY, {});
  return { boss: t.boss || {}, wins: t.wins || {}, bestRace: Number.isFinite(t.bestRace) ? t.bestRace : null };
};
export const saveTrophies = t => writeJson(TROPHY_KEY, t);

// Remember a boss defeat or a mode win (both count how many times). Trophies also earn Mythcraft Gold (storelogic.js):
// the Gold that came with the last one is in lastGold().
let goldNow = 0;
export const lastGold = () => goldNow;
export const trophyHooks = [];                // K10 newspaper: functions called with (kind, key) after a trophy
export function awardTrophy(kind, key) {
  const t = loadTrophies();
  const bag = kind === 'boss' ? t.boss : t.wins;
  bag[key] = (bag[key] || 0) + 1;
  saveTrophies(t);
  goldNow = goldForTrophy(kind, bag[key]);
  if (goldNow) addGold(goldNow);
  for (const h of trophyHooks) { try { h(kind, key); } catch (e) { /* a hook must never break trophies */ } }
  return bag[key];
}
export function recordRaceTime(ms) {
  const t = loadTrophies();
  if (t.bestRace === null || ms < t.bestRace) { t.bestRace = ms; saveTrophies(t); return true; }
  return false;
}

// ---------- small helpers ----------
// 83456 -> "1:23.4"
export function fmtTime(ms) {
  const t = Math.max(0, Math.round(ms / 100));
  const m = Math.floor(t / 600), s = (t % 600) / 10;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
