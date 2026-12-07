// Food and cooking rules (ideas 401-420): dishes and their recipes, the kitchen appliances, the Fridge, the Shop Counter
// (villagers buy your food), the Picnic Blanket and the scoring of the Cooking Competition. Plain data and small functions,
// no Three.js, so test/k6.test.mjs can load it. k6game.js does the clicking and the screens.
import { B } from './blocks.js';
import { I, isValidId } from './items.js';
import { K6_I } from './k6items.js';
import { K6_B } from './k6blocks.js';

export const STACK = 64;
export const FRIDGE_SLOTS = 27;
const MEAT = [I.COOKED_BEEF, I.COOKED_PORK, I.COOKED_CHICKEN, I.COOKED_MUTTON];

// Which appliance cooks what: the block key, a name for the screen and the Recipe Book label.
export const APPLIANCES = {
  PIZZA_OVEN: { name: 'Pizza Oven', icon: '🍕' }, ICE_CREAM_MACHINE: { name: 'Ice Cream Machine', icon: '🍦' },
  BBQ_GRILL: { name: 'BBQ Grill', icon: '🍔' }, TOASTER: { name: 'Toaster', icon: '🍞' },
  MICROWAVE: { name: 'Microwave', icon: '☕' }, POPCORN_MAKER: { name: 'Popcorn Maker', icon: '🍿' },
};
export const applianceKeyOf = blockId => Object.keys(APPLIANCES).find(k => K6_B[k] === blockId) || null;

// [key, appliance, ingredients, how many you get, hunger points]. An ingredient is { ids: [any of these], n }.
const need = (ids, n = 1) => ({ ids: Array.isArray(ids) ? ids : [ids], n });
const RAW = [
  ['PIZZA_PIE', 'PIZZA_OVEN', [need(K6_I.FLOUR, 2), need(I.CARROT), need(MEAT)], 1, 12],
  ['VEGGIE_PIZZA', 'PIZZA_OVEN', [need(K6_I.FLOUR, 2), need(I.CARROT), need(I.POTATO)], 1, 10],
  ['CUPCAKE', 'PIZZA_OVEN', [need(K6_I.FLOUR), need(K6_I.SUGAR), need(I.APPLE)], 2, 6],
  ['ICE_CREAM', 'ICE_CREAM_MACHINE', [need(I.SNOWBALL, 2), need(K6_I.SUGAR)], 1, 8],
  ['CHOC_ICE_CREAM', 'ICE_CREAM_MACHINE', [need(I.SNOWBALL, 2), need(K6_I.SUGAR), need(K6_I.COCOA)], 1, 10],
  ['APPLE_SMOOTHIE', 'ICE_CREAM_MACHINE', [need(I.APPLE, 2), need(I.SNOWBALL)], 1, 8],
  ['CARROT_SMOOTHIE', 'ICE_CREAM_MACHINE', [need(I.CARROT, 2), need(I.SNOWBALL)], 1, 7],
  ['LEMONADE', 'ICE_CREAM_MACHINE', [need(K6_I.LEMON, 2), need(K6_I.SUGAR), need(I.SNOWBALL)], 1, 6],
  ['BURGER', 'BBQ_GRILL', [need(I.BREAD), need(I.COOKED_BEEF)], 1, 12],
  ['HOT_DOG', 'BBQ_GRILL', [need(I.BREAD), need(I.COOKED_PORK)], 1, 9],
  ['GRILLED_CORN', 'BBQ_GRILL', [need(K6_I.CORN)], 1, 6],
  ['TOAST', 'TOASTER', [need(I.BREAD)], 1, 6],
  ['HONEY_TOAST', 'TOASTER', [need(I.BREAD), need(I.HONEY_BOTTLE)], 1, 9],
  ['HOT_CHOCOLATE', 'MICROWAVE', [need(K6_I.COCOA), need(K6_I.SUGAR)], 1, 7],
  ['PANCAKES', 'MICROWAVE', [need(K6_I.FLOUR, 2), need(K6_I.SUGAR)], 1, 9],
  ['FRIES', 'MICROWAVE', [need(I.POTATO, 2)], 1, 7],
  ['CHOCOLATE_BAR', 'MICROWAVE', [need(K6_I.COCOA, 2), need(K6_I.SUGAR)], 2, 4],
  ['POPCORN', 'POPCORN_MAKER', [need(K6_I.CORN)], 2, 4],
  ['CANDY_FLOSS', 'POPCORN_MAKER', [need(K6_I.SUGAR, 2)], 1, 4],
  ['SUSHI', 'hand', [need(I.RAW_FISH), need(K6_I.RICE)], 2, 8],     // made by hand (2x2 grid), see k6recipes.js
];
export const DISHES = RAW.map(([key, at, needs, out, hunger]) => ({ key, id: K6_I[key], card: K6_I[`CARD_${key}`], at, needs, out, hunger }));
export const dishById = id => DISHES.find(d => d.id === id) || null;
export const dishOfCard = id => DISHES.find(d => d.card === id) || null;
export const dishesAt = applianceKey => DISHES.filter(d => d.at === applianceKey);
export const foods = () => Object.fromEntries(DISHES.map(d => [d.id, d.hunger]));

const nameOf = ids => (ids === MEAT ? 'cooked meat' : null);
export const needText = (n, itemName) => `${n.n > 1 ? n.n + ' ' : ''}${nameOf(n.ids) || itemName(n.ids[0])}`;
export const recipeText = (d, itemName) => d.needs.map(n => needText(n, itemName)).join(' + ');
// What a Recipe Card says when you read it.
export function cardText(d, itemName) {
  const where = d.at === 'hand' ? 'your 2x2 crafting grid' : `the ${APPLIANCES[d.at].name}`;
  return `${itemName(d.id)} (${d.hunger} hunger): ${recipeText(d, itemName)}${d.out > 1 ? ` makes ${d.out}` : ''}. Cook it in ${where}.`;
}

// ---------- cooking ----------
export function countInv(inv) {
  const c = {};
  for (const s of inv) if (s) c[s.id] = (c[s.id] || 0) + s.count;
  return c;
}
// The { id: count } to take for one portion, or null when something is missing. Group needs take whatever you have most of.
export function planCook(d, have) {
  const take = {};
  for (const nd of d.needs) {
    let left = nd.n;
    const ids = nd.ids.slice().sort((a, b) => (have[b] || 0) - (have[a] || 0));
    for (const id of ids) {
      const k = Math.min(left, (have[id] || 0) - (take[id] || 0));
      if (k > 0) { take[id] = (take[id] || 0) + k; left -= k; }
    }
    if (left > 0) return null;
  }
  return take;
}
export const canCook = (d, inv) => !!planCook(d, countInv(inv));

// Cook one portion in the bag `inv` (a list of { id, count } or null). Nothing changes when there is no room for the result.
// Returns the dish or null.
export function cookOnce(inv, d, extra = []) {
  const take = planCook(d, countInv(inv));
  if (!take) return null;
  const copy = inv.map(s => (s ? { ...s } : null));
  for (const [id, n] of Object.entries(take)) {
    let left = n;
    for (let i = 0; i < copy.length && left > 0; i++) {
      const s = copy[i];
      if (!s || s.id !== Number(id)) continue;
      const k = Math.min(left, s.count);
      s.count -= k; left -= k;
      if (s.count <= 0) copy[i] = null;
    }
  }
  for (const [id, n] of [[d.id, d.out], ...extra]) {
    let left = n;
    for (let i = 0; i < copy.length && left > 0; i++) {
      const s = copy[i];
      if (s && s.id === id && !s.mid && !s.ench && s.count < STACK) { const k = Math.min(left, STACK - s.count); s.count += k; left -= k; }
    }
    for (let i = 0; i < copy.length && left > 0; i++) {
      if (!copy[i]) { const k = Math.min(left, STACK); copy[i] = { id, count: k }; left -= k; }
    }
    if (left > 0) return null;
  }
  for (let i = 0; i < inv.length; i++) inv[i] = copy[i];
  return d;
}
// Right-click with an ingredient in hand: the dish at this appliance that uses it and that you can cook right now.
export function dishForHeld(applianceKey, heldId, inv) {
  return dishesAt(applianceKey).find(d => d.needs.some(n => n.ids.includes(heldId)) && canCook(d, inv)) || null;
}

// ---------- the Shop Counter ----------
export const COUNTER_SLOTS = 6;
export const priceOf = id => { const d = dishById(id); return d ? Math.max(1, Math.round(d.hunger / 2)) : 0; };
export const sellable = id => !!dishById(id);
export const newCounter = () => ({ stock: [], till: 0 });
// Put a whole stack on the counter. Returns how many went on.
export function addStock(c, id, count) {
  if (!sellable(id) || !(count > 0)) return 0;
  let s = c.stock.find(e => e.id === id);
  if (!s) { if (c.stock.length >= COUNTER_SLOTS) return 0; s = { id, n: 0 }; c.stock.push(s); }
  const k = Math.min(count, STACK - s.n);
  s.n += k;
  return k;
}
export function takeStock(c, id, count = Infinity) {
  const i = c.stock.findIndex(e => e.id === id);
  if (i < 0) return 0;
  const k = Math.min(count, c.stock[i].n);
  c.stock[i].n -= k;
  if (c.stock[i].n <= 0) c.stock.splice(i, 1);
  return k;
}
// What the stand is called, from what it sells.
export function shopKind(c) {
  const ids = c.stock.map(e => e.id);
  if (!ids.length) return 'Shop Counter (empty)';
  const keys = ids.map(id => dishById(id).key);
  if (keys.every(k => k === 'LEMONADE')) return 'Lemonade Stand';
  const baked = new Set(['CUPCAKE', 'TOAST', 'HONEY_TOAST', 'PANCAKES', 'PIZZA_PIE', 'VEGGIE_PIZZA']);
  if (keys.length >= 5) return 'Restaurant';
  if (keys.every(k => baked.has(k))) return 'Bakery';
  return 'Food Stall';
}
export const VISIT_MIN = 40, VISIT_MAX = 90;       // seconds between villagers
export const nextVisit = rnd => VISIT_MIN + rnd() * (VISIT_MAX - VISIT_MIN);
// A villager buys one portion of something on the counter: { id, price } or null. `tip` is the coin bonus for nice furniture nearby.
export function villagerBuys(c, rnd, tip = 0) {
  if (!c.stock.length) return null;
  const s = c.stock[Math.floor(rnd() * c.stock.length)];
  const price = priceOf(s.id) + Math.max(0, Math.min(3, tip));
  takeStock(c, s.id, 1);
  c.till += price;
  return { id: s.id, price };
}

// ---------- saving ----------
export const posKey = (dim, x, y, z) => `${dim}:${x},${y},${z}`;
const cleanStack = s => (Array.isArray(s) && Number.isInteger(s[0]) && isValidId(s[0]) && Number.isInteger(s[1]) && s[1] > 0 && s[1] <= STACK ? { id: s[0], count: s[1] } : null);
const cleanPos = e => Array.isArray(e) && typeof e[0] === 'string' && e.slice(1, 4).every(Number.isInteger);
export const newState = () => ({ fridges: new Map(), counters: new Map(), cooked: new Set() });
export function exportState(st) {
  return {
    fr: [...st.fridges].map(([k, slots]) => { const [dim, p] = k.split(':'); return [dim, ...p.split(',').map(Number), slots.map(s => (s ? [s.id, s.count] : 0))]; }),
    sh: [...st.counters].map(([k, c]) => { const [dim, p] = k.split(':'); return [dim, ...p.split(',').map(Number), c.stock.map(e => [e.id, e.n]), c.till]; }),
    cooked: [...st.cooked],
  };
}
export function importState(raw) {
  const st = newState();
  if (!raw || typeof raw !== 'object') return st;
  for (const e of Array.isArray(raw.fr) ? raw.fr.slice(0, 200) : []) {
    if (!cleanPos(e) || !Array.isArray(e[4])) continue;
    const slots = Array(FRIDGE_SLOTS).fill(null);
    e[4].slice(0, FRIDGE_SLOTS).forEach((s, i) => { slots[i] = cleanStack(s); });
    st.fridges.set(posKey(e[0], e[1], e[2], e[3]), slots);
  }
  for (const e of Array.isArray(raw.sh) ? raw.sh.slice(0, 200) : []) {
    if (!cleanPos(e) || !Array.isArray(e[4])) continue;
    const c = newCounter();
    for (const s of e[4].slice(0, COUNTER_SLOTS)) { const k = cleanStack(s); if (k && sellable(k.id) && !c.stock.some(x => x.id === k.id)) c.stock.push({ id: k.id, n: k.count }); }
    c.till = Number.isInteger(e[5]) && e[5] > 0 ? Math.min(e[5], 100000) : 0;
    st.counters.set(posKey(e[0], e[1], e[2], e[3]), c);
  }
  for (const k of Array.isArray(raw.cooked) ? raw.cooked : []) if (DISHES.some(d => d.key === k)) st.cooked.add(k);
  return st;
}

// ---------- ingredients from the world ----------
// Extra drops when a block is broken: rice and corn from grass, lemons and cocoa beans from leaves (lemons are a tree fruit).
export function extraDrops(blockId, rnd = Math.random) {
  const out = [];
  if (blockId === B.GRASS) { const r = rnd(); if (r < 0.04) out.push(K6_I.RICE); else if (r < 0.07) out.push(K6_I.CORN); }
  else if (blockId === B.LEAVES) { const r = rnd(); if (r < 0.04) out.push(K6_I.LEMON); else if (r < 0.06) out.push(K6_I.COCOA); }
  return out;
}

// ---------- the Picnic Blanket ----------
export const PICNIC_HEAL = 2;                  // one extra heart per bite
// Is a Picnic Blanket under or right next to these feet? `get(x, y, z)` reads a block.
export function onBlanket(get, px, py, pz) {
  const x = Math.floor(px), y = Math.floor(py), z = Math.floor(pz);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 0; dy++) {
    if (get(x + dx, y + dy, z + dz) === K6_B.PICNIC_BLANKET && Math.hypot(px - (x + dx + 0.5), pz - (z + dz + 0.5)) < 1.6) return true;
  }
  return false;
}

// ---------- the coin shop and the Recipe Book ----------
export const SHOP = [
  { id: K6_I.FLOUR, n: 8, price: 4 }, { id: K6_I.SUGAR, n: 8, price: 5 }, { id: K6_I.LEMON, n: 4, price: 5 },
  { id: K6_I.CORN, n: 4, price: 5 }, { id: K6_I.COCOA, n: 4, price: 6 }, { id: K6_I.RICE, n: 4, price: 5 },
  { id: K6_B.PIZZA_OVEN, n: 1, price: 15 }, { id: K6_B.SHOP_COUNTER, n: 1, price: 10 }, { id: K6_B.PICNIC_BLANKET, n: 2, price: 6 },
];
// Recipe Book cards for the dishes made at appliances (info only: you cook them at the appliance).
export const STATION_BLOCKS = Object.fromEntries(Object.keys(APPLIANCES).map(k => [`k6_${k}`, [K6_B[k]]]));
export const STATION_LABEL = Object.fromEntries(Object.keys(APPLIANCES).map(k => [`k6_${k}`, APPLIANCES[k].name]));
export const bookEntries = () => DISHES.filter(d => d.at !== 'hand').map(d => ({
  station: `k6_${d.at}`, out: [d.id, d.out], info: true, list: d.needs.map(n => n.ids[0]),
  rows: [d.needs.map(n => n.ids[0])], needs: d.needs.map(n => ({ ids: n.ids.slice(), n: n.n })),
}));

// ---------- the Cooking Competition (a mode: minigames.js) ----------
export const COOK_MINUTES = 5;
// Points for a dish: its hunger value, plus 3 for the first time you make each different dish.
export const dishPoints = (key, firstTime) => (DISHES.find(d => d.key === key) || { hunger: 0 }).hunger + (firstTime ? 3 : 0);
// The judge's stars (1 to 5) for a score when you cook on your own.
export const judgeStars = points => Math.max(1, Math.min(5, 1 + Math.floor(points / 25)));
// The starter basket every cook gets: [item id, count].
export const PANTRY = [
  [K6_I.FLOUR, 8], [K6_I.SUGAR, 8], [K6_I.CORN, 3], [K6_I.COCOA, 3], [K6_I.LEMON, 3], [K6_I.RICE, 2],
  [I.SNOWBALL, 6], [I.CARROT, 4], [I.POTATO, 4], [I.APPLE, 4], [I.BREAD, 4], [I.COOKED_BEEF, 2], [I.COOKED_PORK, 2], [I.RAW_FISH, 2],
];

// ---------- the bag ----------
// Put `n` of an item in the bag (a list of { id, count } or null): fill stacks first, then empty slots. Returns how many fit.
export function bagAdd(inv, id, n) {
  let left = n;
  for (const s of inv) if (s && s.id === id && !s.mid && !s.ench && s.count < STACK && left > 0) { const k = Math.min(left, STACK - s.count); s.count += k; left -= k; }
  for (let i = 0; i < inv.length && left > 0; i++) if (!inv[i]) { const k = Math.min(left, STACK); inv[i] = { id, count: k }; left -= k; }
  return n - left;
}
// Take up to `n` of an item out of the bag. Returns how many came out.
export function bagRemove(inv, id, n) {
  let left = n;
  for (let i = 0; i < inv.length && left > 0; i++) {
    const s = inv[i];
    if (!s || s.id !== id) continue;
    const k = Math.min(left, s.count);
    s.count -= k; left -= k;
    if (s.count <= 0) inv[i] = null;
  }
  return n - left;
}
