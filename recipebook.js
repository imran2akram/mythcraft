// The Recipe Book (F key). Part 1 is plain logic: collect every recipe from every table, search, check what you
// can craft and craft it. Part 2 is the screen. Nothing here changes the recipes themselves.
import { B } from './blocks.js';
import { I, itemName } from './items.js';
import { RECIPES, STATION_NAME } from './recipes.js';
import { SMELTS, kindAccepts } from './survival.js';
import { COOK_RECIPES } from './gadgets.js';
import { GI } from './gadgetitems.js';
import { TOOL_B } from './toolblocks.js';
import { TI } from './toolitems.js';
import { repairMaterial } from './tools.js';
import { ARMOR_IDS } from './fightrecipes.js';
import { modOn } from './modgate.js';
import { FORGE_B } from './forgeblocks.js';
import { STATION_BLOCKS as K6_SB, STATION_LABEL as K6_SL, bookEntries as k6Book } from './k6logic.js';
import { PIECES, PIECE_IDS, PIECE_NAMES, FORGE_COST } from './matforge.js';
import { BOOK_INFO } from './k8logic.js';      // magic: scrolls, potions, the Time Travel portal (k8logic.js)

export const REACH = 5;                       // a table, furnace... counts when it is this close (blocks)
export const MAX_CRAFT = 999;

// Which block each station needs (null = the 2x2 hand grid, nothing needed).
const STATION_BLOCKS = {
  hand: null, crafting: [B.CRAFTING], cartography: [B.CARTOGRAPHY], fletching: [B.FLETCHING], smithing: [B.SMITHING],
  brewing: [B.BREWING_STAND], stonecutter: [B.STONECUTTER], loom: [B.LOOM],
  furnace: [B.FURNACE, B.FURNACE_LIT], smoker: [TOOL_B.SMOKER], blast: [TOOL_B.BLAST_FURNACE],
  campfire: [B.CAMPFIRE], anvil: [TOOL_B.ANVIL], forge: [FORGE_B.MATERIAL_FORGE],
};
const STATION_LABEL = {
  ...STATION_NAME, hand: 'Inventory (2x2)', furnace: 'Furnace', smoker: 'Smoker', blast: 'Blast Furnace',
  campfire: 'Campfire', anvil: 'Anvil', cooking: 'Cooking Pot', forge: 'Material Forge', k8: 'Magic',
};
Object.assign(STATION_BLOCKS, K6_SB);      // kitchen appliances (Food and cooking, k6logic.js)
Object.assign(STATION_LABEL, K6_SL);
export const stationLabel = s => STATION_LABEL[s] || s;

// Group ingredient ids into needs: [{ ids: [id, ...], n }]. Plain ingredients have one id.
function needsFromIds(list) {
  const count = new Map();
  for (const id of list) count.set(id, (count.get(id) || 0) + 1);
  return [...count].map(([id, n]) => ({ ids: [id], n }));
}

// Turn a pattern + key into rows of ids (0 = empty), trimmed to the filled area.
function rowsOf(r) {
  const rows = r.pattern.map(s => s.split('').map(ch => (ch === '.' ? 0 : r.key[ch] || 0)));
  const used = rows.map((row, i) => (row.some(Boolean) ? i : -1)).filter(i => i >= 0);
  const cols = rows.flatMap(row => row.map((v, c) => (v ? c : -1))).filter(c => c >= 0);
  const [r0, r1, c0, c1] = [Math.min(...used), Math.max(...used), Math.min(...cols), Math.max(...cols)];
  return rows.slice(r0, r1 + 1).map(row => row.slice(c0, c1 + 1));
}

function entry(o) {
  const out = o.out;
  return { mod: null, rows: null, list: null, info: false, stationItem: 0, ...o, name: itemName(out[0]) };
}

// Every recipe in the game, as flat entries (built once).
let cache = null;
export function collectRecipes() {
  if (cache) return cache;
  const all = [];
  // crafting, hand grid, cartography, fletching, smithing (incl. upgrades), brewing, stonecutter, loom...
  for (const r of RECIPES) {
    if (r.shapeless) all.push(entry({ station: r.station, out: r.out, mod: r.mod || null, list: r.shapeless.slice(), needs: needsFromIds(r.shapeless) }));
    else {
      const rows = rowsOf(r);
      all.push(entry({ station: r.station, out: r.out, mod: r.mod || null, rows, needs: needsFromIds(rows.flat().filter(Boolean)) }));
    }
  }
  // furnace (anything), smoker (food) and blast furnace (metal), plus the campfire (food) -- each smelts 1 input
  for (const [inp, [outId, n]] of Object.entries(SMELTS)) {
    const id = Number(inp);
    // INFO ONLY: smelting needs a real furnace, smoker, blast furnace or campfire and fuel, so these cards never craft
    const base = { out: [outId, n], rows: [[id]], needs: [{ ids: [id], n: 1 }], info: true };
    all.push(entry({ ...base, station: 'furnace' }));
    if (kindAccepts('smoker', id)) all.push(entry({ ...base, station: 'smoker' }), entry({ ...base, station: 'campfire' }));
    if (kindAccepts('blast', id)) all.push(entry({ ...base, station: 'blast' }));
  }
  // cooking pot: you carry the pot, and each dish needs some of each food group
  const groups = foodGroups();
  for (const c of COOK_RECIPES) {
    all.push(entry({
      station: 'cooking', stationItem: GI.COOKING_POT, out: [c.out, 1],
      list: c.needs.map(n => n.ids), groupList: c.needs,
      needs: c.needs.map(n => ({ ids: groups[n.ids], n: n.n, label: n.ids })),
    }));
  }
  // anvil: repair a worn item with its material (shown for searching; you repair at the Anvil itself)
  const seen = new Set();
  for (const id of repairables()) {
    const m = repairMaterial(id);
    if (!m || seen.has(id)) continue;
    seen.add(id);
    all.push(entry({ station: 'anvil', info: true, out: [id, 1], list: [id, m], needs: [{ ids: [id], n: 1 }, { ids: [m], n: 1 }] }));
  }
  // Material Forge: any block makes any piece (info cards: you pick the block at the Forge itself)
  PIECES.forEach((key, i) => all.push({ ...entry({ station: 'forge', info: true, out: [PIECE_IDS[i], 1], list: [B.STONE], needs: [{ ids: [B.STONE], n: FORGE_COST[key], label: 'any block' }] }), name: `Any-block ${PIECE_NAMES[i]}` }));
  for (const e of k6Book()) all.push(entry(e));      // Food and cooking: dishes made at the appliances (info cards)
  for (const b of BOOK_INFO) all.push(entry({ station: 'k8', info: true, note: b.note, out: [b.out, 1], list: b.needs.slice(), needs: b.needs.map(id => ({ ids: [id], n: 1 })) }));      // magic: not crafting-table recipes
  cache = all;
  return all;
}

const foodGroups = () => ({
  meat: [I.RAW_BEEF, I.RAW_PORK, I.RAW_CHICKEN, I.RAW_MUTTON, I.COOKED_BEEF, I.COOKED_PORK, I.COOKED_CHICKEN, I.COOKED_MUTTON],
  fish: [I.RAW_FISH, I.COOKED_FISH], potato: [I.POTATO], carrot: [I.CARROT], apple: [I.APPLE], wheat: [I.WHEAT],
});
const repairables = () => [...Object.values(ARMOR_IDS).flatMap(t => (Array.isArray(t) ? t : Object.values(t))), I.BOW, I.BATTLE_SHIELD, TI.CROSSBOW, TI.SHEARS, TI.MACE, TI.BRUSH];

// ---------- search ----------
// Extra words that find an item (kids type what they call things).
const ALIASES = [
  [/planks/i, 'wood plank'], [/cobble/i, 'stone rock'], [/crafting/i, 'workbench table'], [/iron ingot/i, 'metal'],
  [/redstone/i, 'dust wire'], [/tnt/i, 'bomb explosive dynamite'], [/sword/i, 'weapon'], [/pickaxe/i, 'pick mine tool'],
  [/stonecutter/i, 'saw'], [/furnace/i, 'oven smelter'], [/campfire/i, 'fire'], [/bread/i, 'food'], [/chest/i, 'box storage'],
];
export const aliasesOf = name => ALIASES.filter(([re]) => re.test(name)).map(([, w]) => w).join(' ');

// Recipes whose output (or any ingredient) matches every word you typed. Output matches come first.
export function search(list, query, show = e => !e.mod || modOn(e.mod)) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  const visible = list.filter(show);
  if (!words.length) return visible;
  const hay = e => `${e.name.toLowerCase()} ${aliasesOf(e.name)}`;
  const hit = e => words.every(w => hay(e).includes(w));
  const ing = e => words.every(w => e.needs.some(n => n.ids.some(id => itemName(id).toLowerCase().includes(w))));
  return [...visible.filter(hit), ...visible.filter(e => !hit(e) && ing(e))];
}

// ---------- can I craft it ----------
export function countItems(inv) {
  const c = {};
  for (const s of inv) if (s) c[s.id] = (c[s.id] || 0) + s.count;
  return c;
}

// For one craft: the { id: count } to take from `have`, or null. Group needs use whichever ids you have most of.
export function plan(e, have) {
  const take = {};
  for (const need of e.needs) {
    let left = need.n;
    const ids = need.ids.length > 1 ? need.ids.slice().sort((a, b) => (have[b] || 0) - (have[a] || 0)) : need.ids;
    for (const id of ids) {
      const n = Math.min(left, (have[id] || 0) - (take[id] || 0));
      if (n > 0) { take[id] = (take[id] || 0) + n; left -= n; }
      if (left === 0) break;
    }
    if (left > 0) return null;
  }
  return take;
}

// What is missing, for the red text: [{ ids, label, need, have }]. Only needs that are not met are listed.
export function missing(e, have) {
  const out = [];
  const used = {};
  for (const need of e.needs) {
    const got = need.ids.reduce((s, id) => s + Math.max(0, (have[id] || 0) - (used[id] || 0)), 0);
    let left = need.n;
    for (const id of need.ids) { const n = Math.min(left, Math.max(0, (have[id] || 0) - (used[id] || 0))); used[id] = (used[id] || 0) + n; left -= n; }
    if (got < need.n) out.push({ ids: need.ids, label: need.label || itemName(need.ids[0]), need: need.n, have: Math.min(got, need.n) });
  }
  return out;
}

// Is the needed station close? `near(blockIds)` says if one of those blocks is within reach.
export function stationReady(e, near, have) {
  if (e.stationItem && !(have[e.stationItem] > 0)) return false;
  const blocks = STATION_BLOCKS[e.station];
  return !blocks || !!near(blocks);
}
export const canCraft = (e, have, near) => !e.info && !!plan(e, have) && stationReady(e, near, have);

// How many times you could craft it from `have` (ignores the station).
export function craftMax(e, have) {
  if (e.info) return 0;
  const h = { ...have };
  let n = 0;
  for (; n < MAX_CRAFT; n++) {
    const take = plan(e, h);
    if (!take) break;
    for (const [id, c] of Object.entries(take)) h[id] -= c;
  }
  return n;
}

// ---------- crafting ----------
// Take the ingredients out of the inventory slots (it is an array of { id, count } or null).
function removeIngredients(inv, take) {
  for (const [id, c] of Object.entries(take)) {
    let left = c;
    for (let i = 0; i < inv.length && left > 0; i++) {
      const s = inv[i];
      if (!s || s.id !== Number(id)) continue;
      const n = Math.min(left, s.count);
      s.count -= n; left -= n;
      if (s.count <= 0) inv[i] = null;
    }
  }
}

// Craft once. `addItem(id)` puts one item in the inventory and says false when there is no room. If the outputs do
// not fit, nothing changes. Returns true when it crafted.
export function craftOnce(e, inv, addItem) {
  const take = plan(e, countItems(inv));
  if (e.info || !take) return false;
  const snap = inv.map(s => (s ? { ...s } : null));
  removeIngredients(inv, take);
  for (let k = 0; k < e.out[1]; k++) {
    if (!addItem(e.out[0])) {
      inv.forEach((_, i) => { inv[i] = snap[i]; });          // no room: put everything back
      return false;
    }
  }
  return true;
}

// Craft as many as you can (stops when the ingredients run out or the inventory is full). Returns how many crafts.
export function craftAll(e, inv, addItem) {
  let n = 0;
  while (n < MAX_CRAFT && craftOnce(e, inv, addItem)) n++;
  return n;
}

// ---------- the screen ----------
// ctx: { inv, itemIcon, near(blockIds), addItem(id), toast(title, text), close(), changed() }
let root = null, listEl = null, input = null, hoverEntry = null;

function css() {
  if (document.getElementById('rbStyle')) return;
  const st = document.createElement('style');
  st.id = 'rbStyle';
  st.textContent = `
  #recipeBook { position: fixed; inset: 0; z-index: 60; display: none; align-items: center; justify-content: center; background: rgba(0,0,0,.6); font-family: inherit; }
  #recipeBook .rbBox { width: min(720px, 94vw); height: min(640px, 90vh); background: #2b2b33; border: 3px solid #555; border-radius: 10px; display: flex; flex-direction: column; padding: 12px; color: #fff; }
  #recipeBook h2 { margin: 0 0 8px; font-size: 20px; }
  #recipeBook input { font-size: 18px; padding: 8px 10px; border-radius: 6px; border: 2px solid #777; background: #15151a; color: #fff; }
  #recipeBook .rbHint { font-size: 12px; opacity: .75; margin: 6px 0; }
  #rbList { flex: 1; overflow-y: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px; align-content: start; }
  .rbCard { border: 2px solid #555; border-radius: 8px; padding: 6px; background: #1d1d24; opacity: .9; }
  .rbCard.green { border-color: #3fd35a; background: #173b21; cursor: pointer; opacity: 1; }
  .rbCard.green:hover { background: #1f5230; }
  .rbHead { display: flex; align-items: center; gap: 6px; font-weight: bold; font-size: 14px; }
  .rbHead img, .rbCell img { width: 28px; height: 28px; image-rendering: pixelated; }
  .rbStation { font-size: 11px; opacity: .8; margin: 2px 0 4px; }
  .rbGrid { display: grid; gap: 2px; width: max-content; }
  .rbCell { width: 32px; height: 32px; background: #3a3a44; border: 1px solid #555; display: flex; align-items: center; justify-content: center; position: relative; }
  .rbCell.bad { border-color: #ff4a4a; background: #4a2020; }
  .rbCell em { position: absolute; right: 1px; bottom: -1px; font-size: 11px; font-style: normal; text-shadow: 1px 1px #000; }
  .rbMiss { color: #ff6a6a; font-size: 12px; margin-top: 4px; }
  .rbFar { color: #ffb347; font-size: 12px; margin-top: 4px; }
  .rbOk { color: #7dff94; font-size: 12px; margin-top: 4px; }
  `;
  document.head.appendChild(st);
}

function build(ctx) {
  css();
  root = document.createElement('div');
  root.id = 'recipeBook';
  root.innerHTML = `<div class="rbBox"><h2>📖 Recipe Book</h2><input id="rbSearch" type="text" placeholder="Type an item name..." autocomplete="off" spellcheck="false">
    <div class="rbHint">Green = you can craft it: click for one, press Y over it for as many as possible. Smelting cards are info only (use a real furnace and fuel). Esc or F closes.</div><div id="rbList"></div></div>`;
  document.body.appendChild(root);
  listEl = root.querySelector('#rbList');
  input = root.querySelector('#rbSearch');
  input.addEventListener('input', () => render(ctx));
  root.addEventListener('mousedown', e => { if (e.target === root) ctx.close(); });
}

const img = (ctx, id) => { const i = document.createElement('img'); i.alt = ''; i.src = ctx.iconURL(id); i.title = itemName(id); return i; };

function cell(ctx, id, bad, n) {
  const d = document.createElement('div');
  d.className = 'rbCell' + (bad ? ' bad' : '');
  if (id) { d.appendChild(img(ctx, id)); if (n > 1) d.insertAdjacentHTML('beforeend', `<em>${n}</em>`); }
  return d;
}

function card(ctx, e, have) {
  const ready = canCraft(e, have, ctx.near);
  const miss = missing(e, have);
  const lacking = new Set(miss.flatMap(m => m.ids));
  const el = document.createElement('div');
  el.className = 'rbCard' + (ready ? ' green' : '');
  const head = document.createElement('div');
  head.className = 'rbHead';
  head.appendChild(img(ctx, e.out[0]));
  head.append(`${e.name}${e.out[1] > 1 ? ' x' + e.out[1] : ''}`);
  el.appendChild(head);
  const st = document.createElement('div');
  st.className = 'rbStation';
  st.textContent = e.note ? e.note : e.station === 'anvil' ? 'Anvil: repair with the material' : e.station === 'forge' ? 'At: Material Forge (any block)' : e.info ? `At: ${stationLabel(e.station)} (with fuel)` : `At: ${stationLabel(e.station)}${e.stationItem ? ' (carry it)' : ''}`;
  el.appendChild(st);
  const grid = document.createElement('div');
  grid.className = 'rbGrid';
  if (e.rows) {
    grid.style.gridTemplateColumns = `repeat(${e.rows[0].length}, 32px)`;
    for (const row of e.rows) for (const id of row) grid.appendChild(cell(ctx, id, id && lacking.has(id), 1));
  } else {                                                           // shapeless: a list
    const needs = e.needs;
    grid.style.gridTemplateColumns = `repeat(${Math.min(needs.length, 5)}, 32px)`;
    for (const n of needs) grid.appendChild(cell(ctx, n.ids[0], n.ids.some(id => lacking.has(id)) && miss.some(m => m.ids === n.ids), n.n));
  }
  el.appendChild(grid);
  if (!e.rows) { const t = document.createElement('div'); t.className = 'rbStation'; t.textContent = 'In any order'; el.appendChild(t); }
  if (miss.length) {
    const m = document.createElement('div');
    m.className = 'rbMiss';
    m.textContent = miss.map(x => `${x.label} ${x.have}/${x.need}`).join(', ');
    el.appendChild(m);
  } else if (e.info) {
    const m = document.createElement('div'); m.className = 'rbFar'; m.textContent = e.note ? 'Info only: do it with the magic block or item named above' : e.station === 'anvil' ? 'Use an Anvil to repair' : e.station === 'forge' ? 'Info only: put any block in a Material Forge and pick this piece' : `Info only: use a real ${stationLabel(e.station)} and fuel`; el.appendChild(m);
  } else if (!ready) {
    const m = document.createElement('div');
    m.className = 'rbFar';
    m.textContent = e.stationItem && !(have[e.stationItem] > 0) ? `You need a ${itemName(e.stationItem)}` : `Stand within ${REACH} blocks of a ${stationLabel(e.station)}`;
    el.appendChild(m);
  } else {
    const m = document.createElement('div'); m.className = 'rbOk'; m.textContent = `Click: craft 1. Y: craft ${craftMax(e, have)}`; el.appendChild(m);
  }
  if (ready) {
    el.addEventListener('click', () => doCraft(ctx, e, false));
    el.addEventListener('mouseenter', () => { hoverEntry = e; input.blur(); });
    el.addEventListener('mouseleave', () => { if (hoverEntry === e) hoverEntry = null; });
  }
  return el;
}

function doCraft(ctx, e, all) {
  const n = all ? craftAll(e, ctx.inv, ctx.addItem) : (craftOnce(e, ctx.inv, ctx.addItem) ? 1 : 0);
  if (!n) { ctx.toast('📖 Recipe Book', 'No room in your inventory.'); return; }
  ctx.toast('📖 Crafted', `${e.name} x${n * e.out[1]}`);
  ctx.changed();
  render(ctx);
}

// Green recipes first, then the rest; the list shows at most LIMIT cards.
const LIMIT = 80;
export function render(ctx) {
  if (!root) return;
  const have = countItems(ctx.inv);
  const found = search(collectRecipes(), input.value);
  const ready = found.filter(e => canCraft(e, have, ctx.near));
  const rest = found.filter(e => !ready.includes(e));
  listEl.innerHTML = '';
  hoverEntry = null;
  for (const e of [...ready, ...rest].slice(0, LIMIT)) listEl.appendChild(card(ctx, e, have));
  if (!found.length) listEl.textContent = 'No recipes found.';
}

export function open(ctx) {
  if (!root) build(ctx);
  root.style.display = 'flex';
  input.value = '';
  render(ctx);
  input.focus();
}
export function hide() { if (root) root.style.display = 'none'; hoverEntry = null; }

// Keys while the book is open. Typing in the search box is left alone (F and Y are letters too).
export function onKey(ctx, e) {
  if (e.code === 'Escape') { ctx.close(); return; }
  if (document.activeElement === input) return;
  if (e.code === ctx.bookKey) { e.preventDefault(); ctx.close(); }
  else if (e.code === 'KeyY' && hoverEntry) { e.preventDefault(); doCraft(ctx, hoverEntry, true); }
  else if (/^Key[A-Z]$/.test(e.code) || e.code === 'Backspace') input.focus();     // start typing: go to the search box
}
