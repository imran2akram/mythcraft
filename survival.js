// Survival basics that don't need a screen: smelting, farming, hunger, beds, fishing and animal drops.
// Everything here is plain data and small functions, so it can be tested in Node (see test/survival.test.mjs).
// main.js does the drawing and the clicking; this file keeps the rules and the saved state.
import { B } from './blocks.js';
import { I, isValidId } from './items.js';

const STACK = 64;

// ---------- game clock ----------
// Crops and furnaces run on this clock, which counts seconds of play (saved with the world).
// It is not the day/night clock, so /time set and sleeping don't mess with growth by accident.
let clockNow = 0;
export const clock = () => clockNow;
export const setClock = t => { clockNow = Number.isFinite(t) && t >= 0 ? t : 0; };
export const advanceClock = dt => { clockNow += dt; };

// ---------- smelting ----------
export const SMELT_TIME = 7;                       // seconds per item
// What each input turns into: [output id, count]. Ore blocks work too, like the raw items.
export const SMELTS = {
  [I.RAW_IRON]: [I.IRON_INGOT, 1], [B.IRON]: [I.IRON_INGOT, 1],
  [I.RAW_GOLD]: [I.GOLD_INGOT, 1], [B.GOLD_ORE]: [I.GOLD_INGOT, 1],
  [B.SAND]: [B.GLASS, 1],
  [B.COBBLE]: [B.STONE, 1],
  [I.RAW_BEEF]: [I.COOKED_BEEF, 1], [I.RAW_PORK]: [I.COOKED_PORK, 1],
  [I.RAW_CHICKEN]: [I.COOKED_CHICKEN, 1], [I.RAW_MUTTON]: [I.COOKED_MUTTON, 1],
  [I.RAW_FISH]: [I.COOKED_FISH, 1],
  [I.POTATO]: [I.BAKED_POTATO, 1],
  [B.WOOD]: [I.CHARCOAL, 1],
  [B.NETHERRACK]: [I.NETHER_BRICK, 1],
  [B.ANCIENT_DEBRIS]: [I.NETHERITE_SCRAP, 1],      // netherite: 4 scrap + 4 gold ingots make an ingot (see fightrecipes.js)
};
// How long each fuel burns, in items smelted (a coal smelts 8 things), turned into seconds.
const FUEL_ITEMS = {
  [I.COAL]: 8, [I.CHARCOAL]: 8, [I.BLAZE_ROD]: 24,
  [B.WOOD]: 2, [B.PLANKS]: 1, [I.STICK]: 0.5,
};
export const FUELS = Object.fromEntries(Object.entries(FUEL_ITEMS).map(([id, n]) => [id, n * SMELT_TIME]));

// kind: 'furnace' (anything), 'smoker' (food only, twice as fast) or 'blast' (ores and metal only, twice as fast).
export const FURNACE_SPEED = { furnace: 1, smoker: 2, blast: 2 };
export const newFurnace = (kind = 'furnace') => ({ slots: [null, null, null], burn: 0, burnMax: 0, cook: 0, lit: false, kind });
const isFood = id => !!FOODS[id];
const isMetal = id => { const o = SMELTS[id] && SMELTS[id][0]; return !!o && !isFood(o) && o !== I.CHARCOAL && o !== B.STONE && o !== I.NETHER_BRICK; };
// Can this kind of furnace smelt this input?
export const kindAccepts = (kind, id) => !!SMELTS[id] && (kind === 'smoker' ? isFood(SMELTS[id][0]) : kind === 'blast' ? isMetal(id) : true);

// Can the furnace smelt what is in its input slot right now (and is there room in the output)?
export function canSmelt(f) {
  const inp = f.slots[0];
  if (!inp || !SMELTS[inp.id] || !kindAccepts(f.kind || 'furnace', inp.id)) return false;
  const [outId, n] = SMELTS[inp.id];
  const out = f.slots[2];
  return !out || (out.id === outId && out.count + n <= STACK);
}

function finishOne(f) {
  const inp = f.slots[0];
  const [outId, n] = SMELTS[inp.id];
  inp.count--;
  if (inp.count <= 0) f.slots[0] = null;
  if (f.slots[2]) f.slots[2].count += n; else f.slots[2] = { id: outId, count: n };
}

// Move a furnace forward by `dt` seconds. Fuel is only used up when there is something to smelt.
export function tickFurnace(f, dt) {
  let t = dt;
  for (let guard = 0; t > 1e-9 && guard < 2000; guard++) {
    const can = canSmelt(f);
    if (f.burn <= 1e-9) {
      const fuel = f.slots[1];
      if (can && fuel && FUELS[fuel.id]) {
        f.burn = f.burnMax = FUELS[fuel.id];
        fuel.count--;
        if (fuel.count <= 0) f.slots[1] = null;
      } else {
        f.burn = 0;
        f.cook = Math.max(0, f.cook - t * 2);            // the progress arrow runs backwards when it goes cold
        break;
      }
    }
    const speed = FURNACE_SPEED[f.kind] || 1;
    const step = Math.min(t, f.burn, can ? (SMELT_TIME - f.cook) / speed : t);
    if (step <= 0) { f.cook = 0; continue; }
    f.burn -= step;
    t -= step;
    if (can) {
      f.cook += step * speed;
      if (f.cook >= SMELT_TIME - 1e-9) { finishOne(f); f.cook = 0; }
    } else {
      f.cook = 0;
    }
  }
  f.lit = f.burn > 1e-9;
}

// ---------- furnaces in the world ----------
// Every furnace that has been opened, by dimension and position. Only these are ticked, never the chunks.
const furnaces = new Map();
const posKey = (dim, x, y, z) => `${dim}:${x},${y},${z}`;
export const furnaceAt = (dim, x, y, z) => furnaces.get(posKey(dim, x, y, z)) || null;
export function furnaceFor(dim, x, y, z, kind = 'furnace') {
  const k = posKey(dim, x, y, z);
  if (!furnaces.has(k)) furnaces.set(k, newFurnace(kind));
  return furnaces.get(k);
}
export const removeFurnace = (dim, x, y, z) => furnaces.delete(posKey(dim, x, y, z));
export const furnaceCount = () => furnaces.size;

// Tick the furnaces of one dimension that are in loaded chunks. `onLight(x, y, z, lit)` is called when one
// lights or goes out, so the block can change.
export function tickFurnaces(dim, dt, loaded, onLight, powered) {
  for (const [k, f] of furnaces) {
    if (!k.startsWith(dim + ':')) continue;
    const [x, y, z] = k.slice(dim.length + 1).split(',').map(Number);
    if (!loaded(x, z)) continue;
    // `powered(x, y, z, dt)`: an Electric Furnace with power burns for free while there is something to smelt (Tech Pack)
    if (powered && canSmelt(f) && powered(x, y, z, dt)) { f.burn = Math.max(f.burn, dt + 0.01); f.burnMax = Math.max(f.burnMax, f.burn); }
    const wasLit = f.lit;
    tickFurnace(f, dt);
    if (f.lit !== wasLit && onLight) onLight(x, y, z, f.lit);
  }
}

const cleanSlot = s => (s && isValidId(s.id) && Number.isInteger(s.count) && s.count > 0 && s.count <= STACK ? { id: s.id, count: s.count } : null);

export function exportFurnaces() {
  const used = f => f.slots.some(Boolean) || f.burn > 0;        // empty furnaces need no saving
  return [...furnaces].filter(([, f]) => used(f)).map(([k, f]) => {
    const [dim, pos] = k.split(':');
    return [dim, ...pos.split(',').map(Number), { slots: f.slots.map(s => (s ? { id: s.id, count: s.count } : null)), burn: f.burn, burnMax: f.burnMax, cook: f.cook, kind: f.kind || 'furnace' }];
  });
}

export function importFurnaces(list) {
  if (!Array.isArray(list)) return;
  for (const e of list) {
    if (!Array.isArray(e) || e.length !== 5 || typeof e[0] !== 'string' || !e.slice(1, 4).every(Number.isInteger) || !e[4]) continue;
    const f = newFurnace(FURNACE_SPEED[e[4].kind] ? e[4].kind : 'furnace');
    const slots = Array.isArray(e[4].slots) ? e[4].slots : [];
    f.slots = [0, 1, 2].map(i => cleanSlot(slots[i]));
    f.burn = Math.max(0, Number(e[4].burn) || 0);
    f.burnMax = Math.max(0, Number(e[4].burnMax) || 0);
    f.cook = Math.max(0, Math.min(SMELT_TIME, Number(e[4].cook) || 0));
    f.lit = f.burn > 0;
    furnaces.set(posKey(e[0], e[1], e[2], e[3]), f);
  }
}

// ---------- farming ----------
// Each crop is 4 blocks, young (0) to ripe (3). A planted crop remembers when it was planted; its stage comes
// from how much play time has passed, so a crop in a chunk that was not loaded catches up when it loads.
export const CROPS = {
  wheat:  { blocks: [B.WHEAT_0, B.WHEAT_1, B.WHEAT_2, B.WHEAT_3], seed: I.WHEAT_SEEDS },
  carrot: { blocks: [B.CARROT_0, B.CARROT_1, B.CARROT_2, B.CARROT_3], seed: I.CARROT },
  potato: { blocks: [B.POTATO_0, B.POTATO_1, B.POTATO_2, B.POTATO_3], seed: I.POTATO },
};
export const GROW_TIME = 180;                      // seconds from planting to ripe (a little different for every block)
const PLANTS = { [I.WHEAT_SEEDS]: 'wheat', [I.CARROT]: 'carrot', [I.POTATO]: 'potato' };
export const cropForItem = id => PLANTS[id] || null;

const CROP_OF_BLOCK = {};
for (const [kind, c] of Object.entries(CROPS)) c.blocks.forEach((id, stage) => { CROP_OF_BLOCK[id] = { kind, stage }; });
export const cropOfBlock = id => CROP_OF_BLOCK[id] || null;

// 0..1, the same every time for the same spot
function spotRandom(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const growTime = (x, y, z) => GROW_TIME * (0.85 + 0.3 * spotRandom(x, y, z));
export function stageAt(entry, x, y, z, now) {
  const elapsed = Math.max(0, now - entry.t0);
  return Math.min(3, Math.floor(elapsed / (growTime(x, y, z) / 3)));
}

const crops = new Map();                           // "dim:x,y,z" -> { kind, t0 }
export const cropAt = (dim, x, y, z) => crops.get(posKey(dim, x, y, z)) || null;
export const cropCount = () => crops.size;
export function plantCrop(dim, x, y, z, kind, now = clockNow) {
  crops.set(posKey(dim, x, y, z), { kind, t0: now });
  return CROPS[kind].blocks[0];
}
export const removeCrop = (dim, x, y, z) => crops.delete(posKey(dim, x, y, z));

// Grow the crops of one dimension. `io`: { loaded(x, z), get(x, y, z), set(x, y, z, id) }. Crops in chunks that are
// not loaded wait, and catch up (in one step) the next time this runs after the chunk loads. Returns how many changed.
export function tickCrops(dim, now, io) {
  let changed = 0;
  for (const [k, c] of crops) {
    if (!k.startsWith(dim + ':')) continue;
    const [x, y, z] = k.slice(dim.length + 1).split(',').map(Number);
    if (!io.loaded(x, z)) continue;
    const here = cropOfBlock(io.get(x, y, z));
    if (!here || here.kind !== c.kind) { crops.delete(k); continue; }      // it was dug up or replaced
    if (io.get(x, y - 1, z) !== B.FARMLAND) { io.set(x, y, z, 0); crops.delete(k); changed++; continue; }   // the soil is gone
    const stage = stageAt(c, x, y, z, now);
    if (stage !== here.stage) { io.set(x, y, z, CROPS[c.kind].blocks[stage]); changed++; }
  }
  return changed;
}

// What harvesting a crop block gives: a list of [item id, count]. Young plants just give the seed back.
export function cropDrops(blockId, rand = Math.random) {
  const c = cropOfBlock(blockId);
  if (!c) return [];
  const seed = CROPS[c.kind].seed;
  if (c.stage < 3) return [[seed, 1]];
  if (c.kind === 'wheat') return [[I.WHEAT, 1], [I.WHEAT_SEEDS, 1 + Math.floor(rand() * 3)]];
  return [[seed, 1 + Math.floor(rand() * 3)]];
}

export function exportCrops() {
  return [...crops].map(([k, c]) => {
    const [dim, pos] = k.split(':');
    return [dim, ...pos.split(',').map(Number), c.kind, Math.round(c.t0 * 100) / 100];
  });
}
export function importCrops(list) {
  if (!Array.isArray(list)) return;
  for (const e of list) {
    if (!Array.isArray(e) || e.length !== 6 || typeof e[0] !== 'string' || !e.slice(1, 4).every(Number.isInteger)) continue;
    if (!CROPS[e[4]] || !Number.isFinite(e[5])) continue;
    crops.set(posKey(e[0], e[1], e[2], e[3]), { kind: e[4], t0: e[5] });
  }
}

// A new world, or leaving one: forget every furnace and crop and start the clock again.
export function resetSurvival() {
  furnaces.clear();
  crops.clear();
  clockNow = 0;
}

// ---------- food and hunger ----------
export const MAX_FOOD = 20;                        // 10 drumsticks, 2 points each
export const EAT_TIME = 1.6;                       // seconds of holding right click
// Food points each item gives. Raw food is fine to eat (it just fills you up less).
export const FOODS = {
  [I.BREAD]: 5, [I.CARROT]: 3, [I.POTATO]: 1, [I.BAKED_POTATO]: 5,
  [I.RAW_BEEF]: 3, [I.COOKED_BEEF]: 8, [I.RAW_PORK]: 3, [I.COOKED_PORK]: 8,
  [I.RAW_CHICKEN]: 2, [I.COOKED_CHICKEN]: 6, [I.RAW_MUTTON]: 2, [I.COOKED_MUTTON]: 6,
  [I.RAW_FISH]: 2, [I.COOKED_FISH]: 5, [I.HONEY_BOTTLE]: 6,
};
const STARVE_FLOOR = 2;                            // hunger never takes you below one heart

export const newHunger = () => ({ food: MAX_FOOD, regenT: 0, starveT: 0 });

// Hunger goes down slowly: a little over time, a little for each block walked, more when sprinting, and for jumps.
export function hungerCost({ dt = 0, walked = 0, sprinting = false, jumps = 0 }) {
  return dt * 0.008 + walked * (0.005 + (sprinting ? 0.015 : 0)) + jumps * 0.03;
}

export function eat(h, itemId) {
  const pts = FOODS[itemId];
  if (!pts) return 0;
  const before = h.food;
  h.food = Math.min(MAX_FOOD, h.food + pts);
  return h.food - before;
}

// One step of hunger. Returns { heal, hurt } in health points for the caller to apply:
// with a nearly full bar you heal 1 every 4 seconds, with an empty bar you lose 1 every 4 seconds
// (never below one heart, and not at all on Peaceful).
export function stepHunger(h, { dt, health, walked = 0, sprinting = false, jumps = 0, peaceful = false, noDrain = false, drainMul = 1 }) {
  if (!noDrain) h.food = Math.max(0, h.food - hungerCost({ dt, walked, sprinting, jumps }) * drainMul);      // drainMul: Slow Stomach      // the No Hunger mod skips this
  const out = { heal: 0, hurt: 0 };
  if (h.food >= 18 && health < 20) {
    h.regenT += dt;
    if (h.regenT >= 4) { h.regenT = 0; out.heal = 1; }
  } else {
    h.regenT = 0;
  }
  if (h.food <= 0 && !peaceful && health > STARVE_FLOOR) {
    h.starveT += dt;
    if (h.starveT >= 4) { h.starveT = 0; out.hurt = Math.min(1, health - STARVE_FLOOR); }
  } else {
    h.starveT = 0;
  }
  return out;
}

// Drumsticks for the bar: how many full ones, whether there is a half, and how many are empty.
export function drumsticks(food) {
  const pts = Math.max(0, Math.min(MAX_FOOD, Math.ceil(food - 1e-6)));
  return { full: Math.floor(pts / 2), half: pts % 2, empty: 10 - Math.floor(pts / 2) - (pts % 2) };
}

// ---------- animals ----------
// Drops: [item id, least, most]. They go straight into your inventory.
export const ANIMAL_DROPS = {
  cow: [[I.RAW_BEEF, 1, 3], [I.LEATHER, 0, 2]],
  pig: [[I.RAW_PORK, 1, 3]],
  sheep: [[I.RAW_MUTTON, 1, 2], [B.WOOL, 1, 2]],
  chicken: [[I.RAW_CHICKEN, 1, 1], [I.FEATHER, 0, 2]],
};
export function rollDrops(key, rand = Math.random) {
  const out = [];
  for (const [id, lo, hi] of ANIMAL_DROPS[key] || []) {
    const n = lo + Math.floor(rand() * (hi - lo + 1));
    if (n > 0) out.push([id, n]);
  }
  return out;
}

// ---------- fishing ----------
export const BITE_MIN = 3, BITE_MAX = 10;          // seconds before a fish bites
export const BITE_WINDOW = 2;                      // seconds you have to reel it in
export const fishWait = (rand = Math.random) => BITE_MIN + rand() * (BITE_MAX - BITE_MIN);
const TREASURE = [I.GOLD_INGOT, I.LEATHER, I.STRING, I.FLINT, I.FEATHER];
// What you reel in: usually a raw fish, now and then a little treasure.
export function rollCatch(rand = Math.random) {
  return rand() < 0.12 ? TREASURE[Math.floor(rand() * TREASURE.length)] : I.RAW_FISH;
}

// ---------- beds and sleeping ----------
// Night is when the sun is down: the same rule the lighting uses.
export const isNight = dayTime => Math.sin(dayTime * Math.PI * 2) < 0.01;
export const MORNING = 0.03;                       // the time of day you wake up at
export const DAY_SECONDS = 240;
// How many seconds of play the night skipped, going from `dayTime` to the morning.
export const secondsToMorning = dayTime => ((MORNING - dayTime + 1) % 1) * DAY_SECONDS;
export const MONSTER_RANGE = 8;
// In multiplayer the night only skips when everyone in the world is in bed.
export const allSleeping = players => players.length > 0 && players.every(p => p.sleeping);

// Where to stand when waking at or respawning at a bed: next to it (same height), else on top. Returns
// { x, y, z } (feet position) or null if every spot is blocked. `get(x, y, z)` is the block id there.
export function bedSpawnSpot(bed, get, solid) {
  const [bx, by, bz] = bed;
  const fluid = id => id === B.WATER || id === B.LAVA;
  const free = (x, y, z) => !solid(x, y, z) && !solid(x, y + 1, z) && solid(x, y - 1, z)
    && !fluid(get(x, y, z)) && !fluid(get(x, y + 1, z));
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (free(bx + dx, by, bz + dz)) return { x: bx + dx + 0.5, y: by, z: bz + dz + 0.5 };
  }
  if (free(bx, by + 1, bz)) return { x: bx + 0.5, y: by + 1, z: bz + 0.5 };
  return null;
}
