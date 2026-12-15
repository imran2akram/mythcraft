// Minecraft-style screens, pure logic (the DOM is in mcuiui.js): the Recipe Book panel beside the crafting grid,
// enchanting a Book into an Enchanted Book, and the Anvil screen (combine, repair, rename, XP cost). Loot books too.
import { ITEM_BASE } from './blocks.js';
import { I, itemName } from './items.js';
import { SCREEN_STATIONS, STATION_SIZE } from './recipes.js';
import { collectRecipes, search, countItems, plan, missing } from './recipebook.js';
import { ENCHANTS, enchantsFor, enchantName, maxDurability, durOf, hasDurability, applyEnchant } from './fighting.js';
import { repairMaterial, cleanName } from './tools.js';
import { FOODS } from './survival.js';
import { modOn } from './modgate.js';

export const STACK = 64;

// ---------- Recipe Book panel ----------
export const CATEGORIES = [['all', 'All'], ['building', 'Building'], ['tools', 'Tools & Weapons'], ['redstone', 'Redstone'], ['food', 'Food'], ['misc', 'Misc']];
const REDSTONE_WORDS = /redstone|piston|lever|button|plate|repeater|comparator|hopper|dropper|dispenser|observer|tnt|lamp|cannon|rail|minecart|sensor|pad\b|teleporter|jukebox|note block|target|wireless|remote|detector|sticky/i;
const TOOL_WORDS = /pickaxe|\baxe\b|sword|shovel|\bhoe\b|\bbow\b|shield|shears|helmet|chestplate|leggings|boots|trident|crossbow|arrow|fishing rod|flint and steel|bucket|compass|clock|spyglass|brush|mace|spear|scythe|hammer|dagger|elytra|totem/i;

// Which tab a recipe result belongs to (its id decides; tools and food win over "block").
export function categoryOf(id) {
  const n = itemName(id);
  if (FOODS[id]) return 'food';
  if (REDSTONE_WORDS.test(n) || id === I.REDSTONE) return 'redstone';
  if (TOOL_WORDS.test(n) || enchantsFor(id).some(k => ['tool', 'weapon', 'sword', 'armor', 'bow', 'crossbow', 'trident', 'pickaxe'].some(w => [].concat(ENCHANTS[k].on).includes(w)))) return 'tools';
  if (id < ITEM_BASE) return 'building';
  return 'misc';
}

// The recipes a screen can craft by hand: right station, fits the grid, no info-only cards, no switched-off mods.
export function stationRecipes(screen) {
  const stations = SCREEN_STATIONS[screen] || [];
  const size = STATION_SIZE[screen] || 0;
  if (!size) return [];
  return collectRecipes().filter(e => !e.info && stations.includes(e.station) && fits(e, size) && (!e.mod || modOn(e.mod)));
}
function fits(e, size) {
  if (e.rows) return e.rows.length <= size && e.rows[0].length <= size;
  return e.needs.reduce((n, x) => n + x.n, 0) <= size * size;
}
export const canCraftNow = (e, have) => !!plan(e, have);

// Recipes for the panel: filtered by search, tab and the Craftable toggle. Craftable ones come first (like Minecraft).
export function panelRecipes(screen, { query = '', cat = 'all', craftableOnly = false, inv = [] } = {}) {
  const have = countItems(inv);
  let list = search(stationRecipes(screen), query);
  if (cat !== 'all') list = list.filter(e => categoryOf(e.out[0]) === cat);
  if (craftableOnly) list = list.filter(e => canCraftNow(e, have));
  const ok = list.filter(e => canCraftNow(e, have));
  return [...ok, ...list.filter(e => !ok.includes(e))];
}

// Where each ingredient goes: an array of size*size ids (0 = empty). Shaped recipes sit in the top left corner.
export function layoutOf(e, size) {
  const cells = new Array(size * size).fill(0);
  if (e.rows) e.rows.forEach((row, r) => row.forEach((id, c) => { if (id) cells[r * size + c] = id; }));
  else (e.list || []).forEach((id, i) => { cells[i] = id; });
  return cells;
}

// Put a stack into an inventory array (stacks join the same kind, else an empty slot). False when there is no room.
function addStack(inv, st) {
  let left = st.count;
  if (!UNSTACK(st)) for (const s of inv) {
    if (left > 0 && s && s.id === st.id && sameStack(s, st) && s.count < STACK) { const t = Math.min(STACK - s.count, left); s.count += t; left -= t; }
  }
  while (left > 0) {
    const i = inv.findIndex(s => !s);
    if (i < 0) return false;
    const t = UNSTACK(st) ? 1 : Math.min(STACK, left);
    inv[i] = { ...st, count: t };
    left -= t;
  }
  return true;
}
const UNSTACK = st => !!(st.ench || st.dur !== undefined || st.name || st.mid || st.box || st.bundle || st.mat !== undefined);
const sameStack = (a, b) => !UNSTACK(a) && !UNSTACK(b);

// Take `n` of an id from the inventory, plain stacks first. Returns how many it took.
function takeFrom(inv, id, n) {
  let got = 0;
  const order = inv.map((s, i) => i).filter(i => inv[i] && inv[i].id === id).sort((a, b) => UNSTACK(inv[a]) - UNSTACK(inv[b]));
  for (const i of order) {
    if (got >= n) break;
    const t = Math.min(n - got, inv[i].count);
    inv[i].count -= t; got += t;
    if (inv[i].count <= 0) inv[i] = null;
  }
  return got;
}

// Click a recipe in the panel. Clears the grid back into the inventory, then fills it for one craft (or, with `all`,
// as many as the items and a stack of 64 allow). `craft` and `inv` are arrays of { id, count } or null, changed in place.
// Returns { ok, reps, ghost }: when you lack items, nothing is placed and `ghost` is the layout to show faintly.
export function autoFill(e, size, craft, inv, all = false) {
  const cells = layoutOf(e, size);
  const snap = { craft: craft.map(s => (s ? { ...s } : null)), inv: inv.map(s => (s ? { ...s } : null)) };
  for (let i = 0; i < craft.length; i++) {                         // the old contents go back first
    if (craft[i]) { if (!addStack(inv, craft[i])) { restore(snap, craft, inv); return { ok: false, reps: 0, ghost: null, noRoom: true }; } craft[i] = null; }
  }
  const have = countItems(inv);
  const need = {};
  for (const id of cells) if (id) need[id] = (need[id] || 0) + 1;
  let reps = all ? STACK : 1;
  for (const [id, n] of Object.entries(need)) reps = Math.min(reps, Math.floor((have[id] || 0) / n));
  if (reps < 1) return { ok: false, reps: 0, ghost: cells };
  for (const [id, n] of Object.entries(need)) takeFrom(inv, Number(id), n * reps);
  cells.forEach((id, i) => { if (id) craft[i] = { id, count: reps }; });
  return { ok: true, reps, ghost: null };
}
function restore(snap, craft, inv) { snap.craft.forEach((s, i) => { craft[i] = s; }); snap.inv.forEach((s, i) => { inv[i] = s; }); }

// What the panel tells you about a recipe you cannot make yet: [{ label, need, have }].
export const lacking = (e, inv) => missing(e, countItems(inv));

// ---------- enchanting a Book ----------
// Any enchantment can go in a Book (not the block-only ones, which need a block to mean anything).
export const bookPool = () => Object.keys(ENCHANTS).filter(k => ![].concat(ENCHANTS[k].on).every(o => o === 'block'));
function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Three offers for a Book ([{ key, level, cost }]), the same for the same seed.
export function bookOffers(seed) {
  const r = rng(seed * 2654435761 + I.BOOK);
  const pool = bookPool();
  const bag = pool.slice(), out = [];
  for (let cost = 1; cost <= 3; cost++) {
    if (!bag.length) bag.push(...pool);
    const key = bag.splice(Math.floor(r() * bag.length), 1)[0];
    const max = ENCHANTS[key].max;
    out.push({ key, level: Math.max(1, Math.min(max, Math.round(cost * max / 3 + (r() - 0.5)))), cost });
  }
  return out;
}
export const isBook = st => !!st && st.id === I.BOOK;
export const isEnchBook = st => !!st && st.id === I.ENCHANTED_BOOK;
export const enchantedBook = (key, level) => applyEnchant({ id: I.ENCHANTED_BOOK, count: 1 }, key, level);
// A chest book: a random enchantment at a level up to half its maximum (and at least 1). `r(n)` gives numbers from 0 to 1.
export function lootBook(r) {
  const pool = bookPool();
  const key = pool[Math.floor(r(11) * pool.length)];
  const level = 1 + Math.floor(r(12) * Math.max(1, Math.ceil(ENCHANTS[key].max / 2)));
  return [I.ENCHANTED_BOOK, 1, { ench: { [key]: Math.min(ENCHANTS[key].max, level) } }];
}
export const BOOK_LOOT_CHANCE = 0.3;

// ---------- the Anvil ----------
export const TOO_EXPENSIVE = 40;                      // a cost of 40 levels or more says "Too expensive!"
// Enchantments that cannot share an item (like Minecraft's).
export const EXCLUSIVE = [
  ['protection', 'fire_protection', 'blast_protection', 'projectile_protection'],
  ['fortune', 'silk_touch'], ['infinity', 'mending'], ['multishot', 'piercing'],
  ['depth_strider', 'frost_walker'], ['loyalty', 'riptide'],
];
export const conflicts = (a, b) => a !== b && EXCLUSIVE.some(g => g.includes(a) && g.includes(b));
const RARE = new Set(['mending', 'infinity', 'silk_touch', 'riptide', 'frost_walker', 'soul_speed', 'swift_sneak', 'thorns']);
const UNCOMMON = new Set(['fire_aspect', 'looting', 'fortune', 'knockback', 'flame', 'lifesteal', 'depth_strider', 'aqua_affinity', 'respiration', 'multishot', 'loyalty', 'lure', 'luck_of_the_sea', 'sweeping_edge']);
export const weight = key => (RARE.has(key) ? 4 : UNCOMMON.has(key) ? 2 : 1);
const priorWork = st => (st && st.work > 0 ? 2 ** st.work - 1 : 0);

// Merge the enchantments of `src` into `base` for an item `id` (a book takes everything). Returns
// { ench, applied: [keys], rejected: [keys], cost }.
export function mergeEnchants(id, base, src, fromBook) {
  const ench = { ...(base || {}) };
  const out = { applied: [], rejected: [], cost: 0 };
  const fits = id === I.ENCHANTED_BOOK ? () => true : k => enchantsFor(id).includes(k);
  for (const [k, l] of Object.entries(src || {})) {
    if (!ENCHANTS[k]) continue;
    if (!fits(k) || Object.keys(ench).some(o => conflicts(k, o))) { out.rejected.push(k); out.cost += 1; continue; }
    const cur = ench[k] || 0;
    const lv = cur === l ? Math.min(ENCHANTS[k].max, l + 1) : Math.max(cur, l);
    if (lv === cur) continue;
    ench[k] = lv;
    out.applied.push(k);
    out.cost += lv * (fromBook ? Math.max(1, Math.floor(weight(k) / 2)) : weight(k));
  }
  out.ench = ench;
  return out;
}

// What the Anvil makes from the left and right slots and a new name. Returns
// { out, cost, use, error, note, free, tooExpensive } -- `use` is how many of the right slot get used up.
// `creative` makes everything free (no cost, no "Too expensive!").
export function anvilResult(left, right, name = '', creative = false) {
  const none = error => ({ out: null, cost: 0, use: 0, error: error || '', note: '', free: creative, tooExpensive: false });
  if (!left) return none('');
  const newName = cleanName(name);
  const rename = !!newName && newName !== (left.name || '') && newName !== itemName(left.id);
  const out = { ...left, count: left.count };
  let cost = 0, use = 0, note = '';
  if (right) {
    if (left.count !== 1) return none('Put just one item in the left slot.');
    if (isEnchBook(right) || (right.id === left.id && right.ench && !hasDurability(left.id, left))) {
      const m = mergeEnchants(left.id, left.ench, right.ench, isEnchBook(right));
      if (!m.applied.length) return none(m.rejected.length ? 'These enchantments do not fit or clash.' : 'Nothing to add.');
      out.ench = m.ench; cost += m.cost; use = 1;
      note = m.applied.map(k => enchantName(k, m.ench[k])).join(', ') + (m.rejected.length ? ` (left out: ${m.rejected.map(k => ENCHANTS[k].name).join(', ')})` : '');
    } else if (right.id === left.id && hasDurability(left.id, left) && right.count === 1) {
      const max = maxDurability(left.id, left);
      const m = mergeEnchants(left.id, left.ench, right.ench, false);
      const damaged = durOf(left) < max || durOf(right) < max;
      if (!damaged && !m.applied.length) return none('Nothing to repair or add.');
      out.dur = Math.min(max, durOf(left) + durOf(right) + Math.ceil(max * 0.12));
      if (Object.keys(m.ench).length) out.ench = m.ench;
      cost += 2 + m.cost; use = 1; note = 'Repaired and combined.';
    } else if (hasDurability(left.id, left) && repairMaterial(left.id) === right.id) {
      const max = maxDurability(left.id, left), step = Math.ceil(max * 0.25);
      if (durOf(left) >= max) return none('Already like new.');
      use = Math.min(right.count, Math.ceil((max - durOf(left)) / step));
      out.dur = Math.min(max, durOf(left) + use * step);
      cost += use; note = `Repaired with ${use} ${itemName(right.id)}.`;
    } else return none('These do not go together.');
    cost += priorWork(left) + priorWork(right);
    out.work = Math.max(left.work || 0, right.work || 0) + 1;
  }
  if (rename) { out.name = newName; cost += 1; if (!right) cost += priorWork(left); if (!right) out.work = (left.work || 0) + 1; note = note || `Renamed to ${newName}.`; }
  else if (!right) return none('');
  if (creative) cost = 0;
  return { out, cost, use, error: '', note, free: creative, tooExpensive: !creative && cost >= TOO_EXPENSIVE };
}
// Can this result be taken? `levels` is what the player has.
export const canTake = (r, levels) => !!r.out && !r.tooExpensive && (r.free || levels >= r.cost);
