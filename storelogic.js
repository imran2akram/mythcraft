// The coin store for mods, Mythcraft Gold, the daily rare item and surprise chests. No Three.js and no screen code
// here (storeui.js draws the shop; modes.js owns the coins), so tests run it in Node. NO real money anywhere:
// everything is bought with coins you earn by playing, or with Mythcraft Gold from boss kills and trophies.
import { I } from './items.js';
import { B } from './blocks.js';
import { MODS } from './mods.js';
import { PACK } from './modlist.js';
import { FI } from './fightitems.js';
import { END_I } from './endblocks.js';
import { CI } from './creatureitems.js';
import { SI } from './structblocks.js';
import { PET_I } from './petitems.js';

export const UNLOCK_KEY = 'blockRealms.unlockedMods';
export const GOLD_KEY = 'blockRealms.gold';
export const DAILY_KEY = 'blockRealms.dailyRare';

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

// ---------- which mods are yours ----------
export const modById = id => MODS.find(m => m.id === id) || null;
export const priceOf = id => { const m = modById(id); return m ? m.price || 0 : 0; };
export const isFreeMod = id => priceOf(id) === 0;

// The set of store mods you bought (the 34 free ones are always yours). Unknown ids in a save are dropped.
export function loadUnlocked() {
  const list = readJson(UNLOCK_KEY, []);
  return new Set(Array.isArray(list) ? list.filter(id => typeof id === 'string' && modById(id)) : []);
}
export const saveUnlocked = set => writeJson(UNLOCK_KEY, [...set]);

// Can this mod be used? Free mods, bought mods, and everything in Creative or with cheats on.
export const isUnlocked = (id, unlocked, freeAll = false) => freeAll || isFreeMod(id) || unlocked.has(id);

// Of the mods you switched on, the ones that really work (the others stay switched on but do nothing).
export function usableMods(active, unlocked, freeAll = false) {
  return new Set([...active].filter(id => !modById(id) || isUnlocked(id, unlocked, freeAll)));
}

// Buy a mod with coins. Returns { ok, coins, reason }. `unlocked` is changed (and saved) when it works.
// In Creative or with cheats (freeAll) it costs nothing.
export function buyMod(coins, unlocked, id, freeAll = false) {
  const m = modById(id);
  if (!m) return { ok: false, coins, reason: 'No such mod.' };
  if (isUnlocked(id, unlocked, false)) return { ok: false, coins, reason: 'You already have it.' };
  const price = freeAll ? 0 : m.price;
  if (!(coins >= price)) return { ok: false, coins, reason: `You need ${price - Math.max(0, coins)} more coins.` };
  unlocked.add(id);
  saveUnlocked(unlocked);
  return { ok: true, coins: coins - price, reason: '' };
}

// Every mod that costs something, in the order the shop shows them: content packs first, then by category and price.
export function storeMods() {
  const order = ['Packs', 'Player', 'Monsters', 'World', 'Cheats', 'Silly'];
  return MODS.filter(m => m.price > 0).sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat) || a.price - b.price);
}

// ---------- Mythcraft Gold ----------
// A premium coin shared by all your worlds. You only get it from boss kills and trophies.
export function loadGold() {
  const g = readJson(GOLD_KEY, 0);
  return Number.isFinite(g) && g > 0 ? Math.floor(g) : 0;
}
export function addGold(n) {
  const g = loadGold() + Math.max(0, Math.floor(n));
  writeJson(GOLD_KEY, g);
  return g;
}
export function spendGold(n) {
  const g = loadGold();
  if (!(g >= n)) return false;
  writeJson(GOLD_KEY, g - n);
  return true;
}
// Gold for a trophy: a boss gives 1 each time and 3 the first time; a mode win gives 2 the first time only.
export function goldForTrophy(kind, count) {
  if (kind === 'boss') return count === 1 ? 3 : 1;
  return count === 1 ? 2 : 0;
}

// ---------- the daily rare item ----------
// One rare thing each day (the same for everybody that day), bought with Gold. [item id, gold price]
export const RARE_ITEMS = [
  [FI.TOTEM, 3], [END_I.ELYTRA, 5], [CI.TRIDENT, 4], [FI.NETHERITE_INGOT, 3], [SI.EMERALD, 1], [PET_I.PHOENIX_FEATHER, 2],
  [PET_I.GOLDEN_APPLE, 1], [I.ENDER_PEARL, 1], [I.DIAMOND, 1], [END_I.SHULKER_SHELL, 2],
];
export const dayNumber = (ms = Date.now()) => Math.floor(ms / 86400000);
function hash(n) {
  let h = Math.imul(n ^ 0x9e3779b9, 2654435761);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
export const dailyRare = day => {
  const [id, gold] = RARE_ITEMS[Math.floor(hash(day) * RARE_ITEMS.length)];
  return { id, gold, day };
};
export const dailyBoughtDay = () => readJson(DAILY_KEY, -1);
// Buy today's rare item. Returns { ok, reason, id }. The caller puts the item in the bag.
export function buyDaily(day) {
  const d = dailyRare(day);
  if (dailyBoughtDay() === day) return { ok: false, reason: 'You already bought today\'s rare item. Come back tomorrow!', id: d.id };
  if (!spendGold(d.gold)) return { ok: false, reason: `You need ${d.gold} Mythcraft Gold.`, id: d.id };
  writeJson(DAILY_KEY, day);
  return { ok: true, reason: '', id: d.id };
}

// ---------- surprise chests ----------
// Bought with coins (Wooden) or Gold (Golden). Each opening gives 3 to 4 things: [item or block id, how many].
export const CHESTS = {
  wooden: { name: 'Surprise Chest', coins: 25, gold: 0, rolls: 3, loot: [
    [B.PLANKS, 16, 10], [B.COBBLE, 24, 10], [I.COAL, 8, 8], [I.IRON_INGOT, 4, 8], [I.APPLE, 3, 8], [I.BREAD, 4, 6],
    [I.GOLD_INGOT, 3, 5], [I.REDSTONE, 6, 5], [I.ARROW, 12, 5], [I.DIAMOND, 1, 2], [I.CRYSTAL, 1, 2], [PET_I.SADDLE, 1, 1], [CI.PEARL, 1, 1],
  ] },
  golden: { name: 'Golden Chest', coins: 0, gold: 3, rolls: 4, loot: [
    [I.DIAMOND, 3, 8], [I.IRON_INGOT, 16, 8], [I.GOLD_INGOT, 8, 8], [SI.EMERALD, 3, 6], [I.CRYSTAL, 3, 6], [PET_I.GOLDEN_APPLE, 2, 5],
    [FI.NETHERITE_INGOT, 1, 3], [FI.TOTEM, 1, 2], [END_I.ELYTRA, 1, 1], [CI.TRIDENT, 1, 1], [PET_I.PHOENIX_FEATHER, 1, 2],
  ] },
};
// Roll a chest's loot. `rnd` returns 0..1. Returns a list of [id, count] (the same id twice is fine).
export function rollChest(kind, rnd = Math.random) {
  const c = CHESTS[kind];
  const total = c.loot.reduce((s, l) => s + l[2], 0);
  const out = [];
  for (let k = 0; k < c.rolls; k++) {
    let r = rnd() * total;
    for (const [id, n, w] of c.loot) { r -= w; if (r <= 0) { out.push([id, n]); break; } }
  }
  return out;
}

export { PACK };
