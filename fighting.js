// Fighting rules (no Three.js, no screen): armour maths, durability, enchanting, bows, shields, potions, the totem
// and the bedrock rule. main.js does the drawing and the clicking; this file keeps the numbers so tests can check them.
import { B, ITEM_BASE } from './blocks.js';
import { I, toolOf, TOOLS } from './items.js';
import { UNSTACKABLE } from './magic.js';
import { BREWS } from './fightrecipes.js';
import { TOOL_DURABILITY, TOOL_UNSTACKABLE } from './toolitems.js';
import { VOID_POINTS, VOID_MAX_REDUCTION } from './hunteritems.js';
import { EXTRA_ENCHANTS, protectionAgainst } from './enchantx.js';
import { FORGE_I } from './forgeblocks.js';
import * as MF from './matforge.js';
import { cleanCarry } from './carrylogic.js';
import { TI } from './toolitems.js';
import { CI } from './creatureitems.js';
import { K3_ARMOUR, K3_DUR, K3_I } from './k3items.js';
import { canMineVoid } from './voidlogic.js';
import { BED_ARMOUR, BED_I } from './bedrockblocks.js';      // Bedrock Armour: the top tier (bedrockblocks.js)
import { armourFactor, TOUGHNESS, PROTECTION_PER_LEVEL, TOTAL_CAP, bowDamage, BOW_MAX } from './balance.js';

// ---------- armour ----------
// Slots: 0 helmet, 1 chestplate, 2 leggings, 3 boots. Points are Minecraft's; maxDur is how many hits it takes.
const TIERS = {
  leather:   { first: I.LEATHER_HELMET,   points: [1, 3, 2, 1], dur: [55, 80, 75, 65],      color: 0xa0643a, knock: 0 },
  iron:      { first: I.IRON_HELMET,      points: [2, 6, 5, 2], dur: [165, 240, 225, 195],  color: 0xd8d8d8, knock: 0 },
  diamond:   { first: I.DIAMOND_HELMET,   points: [3, 8, 6, 3], dur: [363, 528, 495, 429],  color: 0x4fe3e3, knock: 0 },
  netherite: { first: I.NETHERITE_HELMET, points: [3, 8, 6, 3], dur: [407, 592, 555, 481],  color: 0x4a3f4a, knock: 0.1 },
  shadow:    { first: I.SHADOW_HELMET,    points: [3, 8, 6, 3], dur: [407, 592, 555, 481],  color: 0x1a1a26, knock: 0.1 },       // Hunter Loadout sets (specials in hunteritems.js)
  storm:     { first: I.STORM_HELMET,     points: [3, 8, 6, 3], dur: [407, 592, 555, 481],  color: 0x4aa3ff, knock: 0.1 },
  frost:     { first: I.FROST_HELMET,     points: [3, 8, 6, 3], dur: [407, 592, 555, 481],  color: 0xbfe9ff, knock: 0.1 },
  nightmare: { first: I.NIGHTMARE_HELMET, points: [3, 8, 6, 3], dur: [420, 610, 570, 495], color: 0x4a0a14, knock: 0.1 },       // dark red-black (voidblocks.js); with Void Armour it keeps you safe in the void
  void:      { first: I.VOID_HELMET,      points: VOID_POINTS, dur: [450, 650, 610, 530],   color: 0x3b1659, knock: 0.12 },       // Team Battle hunters
};
export const ARMOR = {};
for (const [tier, t] of Object.entries(TIERS)) {
  for (let slot = 0; slot < 4; slot++) ARMOR[t.first + slot] = { tier, slot, points: t.points[slot], maxDur: t.dur[slot], color: t.color, knock: t.knock, tough: TOUGHNESS[tier] };
}
for (const [id, a] of Object.entries(K3_ARMOUR)) ARMOR[id] = { tier: a.set, slot: a.slot, points: a.points, maxDur: a.dur, color: a.color, knock: a.knock, tough: 0 };      // K3 costume and suit sets (k3items.js)
for (const [id, a] of Object.entries(BED_ARMOUR)) ARMOR[id] = { tier: a.set, slot: a.slot, points: a.points, maxDur: 0, color: a.color, knock: a.knock, tough: a.tough };      // Bedrock Armour never wears out (maxDur 0)
for (let slot = 0; slot < 4; slot++) ARMOR[FORGE_I.MAT_HELMET + slot] = MF.armourOfStack({ id: FORGE_I.MAT_HELMET + slot });      // Material Forge pieces: the real numbers come from the stack's material
export const armorOf = id => ARMOR[id] || null;
// The armour entry of a stack: Material Forge pieces take their stats from the material, the rest from their id.
export const armorOfStack = s => (s ? (MF.isMatArmour(s.id) ? MF.armourOfStack(s) : ARMOR[s.id] || null) : null);
export const ARMOR_SLOT_NAMES = ['Helmet', 'Chestplate', 'Leggings', 'Boots'];

export const MAX_REDUCTION = 0.8;            // armour never blocks more than 80% of a hit
export const REDUCTION_PER_POINT = 0.04;     // each armour point blocks about 4%

// Total armour points of the four worn pieces (stacks or null).
export function armorPoints(worn) {
  let n = 0;
  for (const s of worn) { const a = armorOfStack(s); if (a) n += a.points; }
  return n;
}
export const armorReduction = points => Math.min(MAX_REDUCTION, Math.max(0, points) * REDUCTION_PER_POINT);   // the old flat rule (kept for the Legend's armour-piercing maths)
// Toughness of the four worn pieces added up (diamond 2 a piece, netherite and void 3).
export function armorToughness(worn) {
  let n = 0;
  for (const s of worn) { const a = armorOfStack(s); if (a) n += a.tough; }
  return n;
}

// How much knockback you resist from netherite (10% a piece).
export function knockResist(worn) {
  let k = 0;
  for (const s of worn) { const a = armorOfStack(s); if (a) k += a.knock; }
  return Math.min(0.5, k);
}

// ---------- enchantments ----------
// kinds: which items can have it. Levels go from 1 to `max`.
export const ENCHANTS = {
  sharpness:   { name: 'Sharpness',    max: 5, on: 'weapon' },
  fire_aspect: { name: 'Fire Aspect',  max: 2, on: 'sword' },
  efficiency:  { name: 'Efficiency',   max: 5, on: 'tool' },
  fortune:     { name: 'Fortune',      max: 3, on: 'pickaxe' },
  protection:  { name: 'Protection',   max: 4, on: 'armor' },
  feather_falling: { name: 'Feather Falling', max: 4, on: 'boots' },
  unbreaking:  { name: 'Unbreaking',   max: 3, on: 'durable' },
  power:       { name: 'Power',        max: 5, on: 'bow' },
  ...EXTRA_ENCHANTS,                                        // Looting, Thorns, Mending, Bouncy... (enchantx.js)
};
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
export const enchantName = (key, level) => `${ENCHANTS[key].name} ${ROMAN[level] || level}`;

// What kind of thing an item is, for deciding which enchantments fit.
export function itemKinds(id) {
  const kinds = [];
  kinds.push('any');                                  // the fun enchantments fit everything
  if (id < ITEM_BASE) kinds.push('block');
  const t = toolOf(id);
  if (t) {
    if (t.kind === 'sword') kinds.push('weapon', 'sword');
    else kinds.push('tool');                          // pickaxe, axe, shovel, hoe: Efficiency
    if (t.kind === 'axe') kinds.push('weapon');
    if (t.kind === 'pickaxe') kinds.push('pickaxe');
  }
  const a = ARMOR[id];
  if (a) { kinds.push('armor', 'durable'); if (a.slot === 3) kinds.push('boots'); if (a.slot === 0) kinds.push('helmet'); if (a.slot === 2) kinds.push('leggings'); }
  if (id === I.BOW) kinds.push('bow', 'durable');
  if (id === I.BATTLE_SHIELD) kinds.push('durable');
  if (id === TI.CROSSBOW) kinds.push('crossbow', 'durable');
  if (id === CI.TRIDENT) kinds.push('trident', 'sword');
  if (K3_DUR[id]) kinds.push('durable');
  if (id === I.FISHING_ROD) kinds.push('rod');
  if ((id === TI.MACE || id === TI.SHEARS || id === TI.BRUSH) && !kinds.includes('durable')) kinds.push('durable');
  return kinds;
}
export const enchantsFor = id => {
  const kinds = itemKinds(id);
  return Object.keys(ENCHANTS).filter(k => [].concat(ENCHANTS[k].on).some(o => kinds.includes(o)));
};
// The old rule (before everything could be enchanted): is it a tool, weapon, armour, bow or shield?
export const isGear = id => enchantsFor(id).some(k => !['any', 'block'].some(w => [].concat(ENCHANTS[k].on).includes(w)));
export const canEnchant = id => enchantsFor(id).length > 0;

// A small stable random generator from a number.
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

// Three offers for an item: [{ key, level, cost }]. The three offers cost 1, 2 and 3 levels and give higher levels.
// The same item and seed always give the same offers. `seed` changes after each enchanting.
export function enchantOffers(id, seed) {
  const pool = enchantsFor(id);
  if (!pool.length) return [];
  const r = rng(seed * 2654435761 + id);
  const bag = pool.slice();
  const out = [];
  for (let cost = 1; cost <= 3; cost++) {
    if (!bag.length) bag.push(...pool);
    const key = bag.splice(Math.floor(r() * bag.length), 1)[0];
    const max = ENCHANTS[key].max;
    // cost 1 gives level 1 (sometimes 2), cost 3 gives high levels
    const level = Math.max(1, Math.min(max, Math.round(cost * max / 3 + (r() - 0.5))));
    out.push({ key, level, cost });
  }
  return out;
}

// Put an enchantment on a stack (it replaces the same kind if the new level is not lower). Returns the stack.
export function applyEnchant(stack, key, level) {
  if (!stack || !ENCHANTS[key]) return stack;
  const lv = Math.max(1, Math.min(ENCHANTS[key].max, Math.floor(level)));
  stack.ench = { ...(stack.ench || {}) };
  stack.ench[key] = Math.max(stack.ench[key] || 0, lv);
  return stack;
}
export const enchLevel = (stack, key) => (stack && stack.ench && stack.ench[key]) || 0;
export const enchantLines = stack => (stack && stack.ench ? Object.entries(stack.ench).map(([k, l]) => enchantName(k, l)) : []);

// ---- what each enchantment does ----
export const sharpnessBonus = stack => { const l = enchLevel(stack, 'sharpness'); return l > 0 ? 0.5 * l + 0.5 : 0; };      // Minecraft: +1, +1.5, +2 ... damage
export const efficiencyMul = stack => 1 + enchLevel(stack, 'efficiency') * 0.35;          // mining speed
export const fireAspectSeconds = stack => enchLevel(stack, 'fire_aspect') * 4;
export const powerMul = stack => 1 + enchLevel(stack, 'power') * 0.25;                    // arrow damage
// Fortune: how many times the ore drop is given (at least 1). `r` is a random number 0 to 1.
export function fortuneCopies(level, r) {
  if (level <= 0) return 1;
  return Math.max(1, Math.floor(r * (level + 2)));
}
// Fall damage with Feather Falling on the boots: 12% less a level.
export const featherFall = (dmg, level) => Math.max(0, Math.round(dmg * (1 - 0.12 * Math.max(0, level))));

// Damage after armour and Protection. `src` 'fall' and 'drown' ignore armour (Feather Falling handles falls).
// Like Minecraft: armour points and toughness (see balance.js), then Protection (4% a level); together at most 80% off.
export function reduceDamage(n, { points = 0, protection = 0, toughness = 0, src = '' }) {
  if (src === 'fall' || src === 'drown' || src === 'void') return n;       // (the void ignores armour)
  const armor = armourFactor(n, points, toughness);
  const prot = 1 - Math.max(0, protection) * PROTECTION_PER_LEVEL;
  const cap = points > 21 ? VOID_MAX_REDUCTION : TOTAL_CAP;                // 22+ points is Void Armour: 85% at most
  return Math.max(n * armor * prot, n * (1 - cap));
}
export function protectionLevels(worn, src = '') {
  let n = 0;
  for (const s of worn) if (s) n += enchLevel(s, 'protection') + protectionAgainst(s, src);        // Protection, plus Fire, Blast or Projectile Protection against that kind of hit
  return n;
}

// ---------- durability ----------
export function maxDurability(id, stack) {
  if (stack && MF.isMatArmour(id)) return armorOfStack(stack).maxDur;          // 0 for bedrock and other unbreakable materials: they never wear out
  if (ARMOR[id]) return ARMOR[id].maxDur;
  if (id === I.BOW) return 385;
  if (id === I.BATTLE_SHIELD) return 336;
  if (TOOL_DURABILITY[id]) return TOOL_DURABILITY[id];
  if (K3_DUR[id]) return K3_DUR[id];
  return 0;
}
export const hasDurability = (id, stack) => maxDurability(id, stack) > 0;
export const durOf = stack => (stack.dur === undefined ? maxDurability(stack.id, stack) : stack.dur);

// Wear a stack down by `amount` uses. Unbreaking saves some uses. Returns true when it broke.
export function wear(stack, amount = 1, rand = Math.random) {
  if (!stack || !hasDurability(stack.id, stack)) return false;
  const level = enchLevel(stack, 'unbreaking');
  let cost = 0;
  for (let i = 0; i < amount; i++) if (level <= 0 || rand() < 1 / (level + 1)) cost++;
  stack.dur = durOf(stack) - cost;
  return stack.dur <= 0;
}

// Mending: experience points repair worn gear. Spreads `xp` over the stacks that have Mending and wear. Returns the XP left over.
export function mend(stacks, xp) {
  let left = xp;
  for (const s of stacks) {
    if (!s || left <= 0 || !enchLevel(s, 'mending') || !hasDurability(s.id, s) || s.dur === undefined) continue;
    const max = maxDurability(s.id, s), back = Math.min(max - s.dur, Math.floor(left) * 2);
    if (back <= 0) continue;
    s.dur += back;
    left -= back / 2;
  }
  return left;
}

// Smithing: the netherite piece keeps enchantments and the fraction of durability that was left.
export function upgradeExtras(stack, toId) {
  const out = {};
  if (!stack) return out;
  if (stack.ench) out.ench = { ...stack.ench };
  if (stack.dur !== undefined && hasDurability(stack.id) && hasDurability(toId)) {
    out.dur = Math.max(1, Math.round(stack.dur / maxDurability(stack.id) * maxDurability(toId)));
  }
  return out;
}

// ---------- bows and arrows ----------
export const DRAW_TIME = 1;                           // seconds to draw fully
export const MIN_DRAW = 0.15;                         // a quick tap does not shoot
export const drawPower = t => Math.max(0, Math.min(1, t / DRAW_TIME));
export const arrowSpeed = power => 8 + 22 * power;                       // blocks a second
export const arrowDamage = (power, bowStack) => bowDamage(power) * powerMul(bowStack);       // 1 to 9, more with Power
export const ARROW_PVP_CAP = BOW_MAX;                 // between players an arrow does 9 at most

// ---------- shields ----------
// Does a shield facing `facing` ({x, z}, flat) block a hit that comes from the direction of `from` (relative to the player)?
export function shieldBlocks(facing, dx, dz) {
  const l = Math.hypot(dx, dz);
  if (l < 1e-6) return true;
  const fl = Math.hypot(facing.x, facing.z) || 1;
  return (facing.x * dx + facing.z * dz) / (fl * l) > 0.25;               // about 75 degrees either side
}
export const SHIELD_WALK = 0.5;                       // walking speed while blocking
export const SHIELD_KNOCK = 0.35;                     // knockback left while blocking

// ---------- potions ----------
// secs 0 means it works once. `timer` names the game timer (swift and night reuse the spell timers).
export const POTIONS = {
  [I.POTION_HEALING]: { key: 'healing', name: 'Healing', secs: 0, heal: 8 },
  [I.POTION_SWIFTNESS]: { key: 'swift', name: 'Swiftness', secs: 90, timer: 'speed' },
  [I.POTION_STRENGTH]: { key: 'strength', name: 'Strength', secs: 90 },
  [I.POTION_NIGHT_VISION]: { key: 'night', name: 'Night Vision', secs: 180, timer: 'night' },
  [I.POTION_FIRE_RESISTANCE]: { key: 'fire', name: 'Fire Resistance', secs: 180 },
  [I.POTION_WATER_BREATHING]: { key: 'water', name: 'Water Breathing', secs: 180 },
};
export const STRENGTH_MUL = 1.5;
export const DRINK_TIME = 1.2;
export const brewOf = ingredient => { const b = BREWS.find(([i]) => i === ingredient); return b ? b[1] : null; };

// Potion effect timers that are not spells (the game keeps them in one object).
export const EFFECT_KEYS = ['strength', 'fire', 'water', 'regen'];
export const newEffects = () => ({ strength: 0, fire: 0, water: 0, regen: 0 });
export function cleanEffects(e) {
  const out = newEffects();
  if (e && typeof e === 'object') for (const k of EFFECT_KEYS) if (Number.isFinite(e[k])) out[k] = Math.max(0, Math.min(600, e[k]));
  return out;
}
export const EFFECT_NAMES = { strength: 'Strength', fire: 'Fire Resistance', water: 'Water Breathing', regen: 'Regeneration' };

// ---------- the Totem of Undying ----------
export const TOTEM_HEALTH = 2;                         // one heart
export const TOTEM_REGEN_SECONDS = 8;
export const TOTEM_LOOT_CHANCE = 0.15;                 // from Ancient chests
// Use up a Totem held in the selected slot or the off-hand. `inv` is the inventory, `gear` the { armor, off } object.
// Returns true if one was used.
export function useTotem(inv, slot, gear) {
  const taken = s => (s && s.id === I.TOTEM && s.count > 0);
  if (taken(inv[slot])) { if (--inv[slot].count <= 0) inv[slot] = null; return true; }
  if (taken(gear.off)) { if (--gear.off.count <= 0) gear.off = null; return true; }
  return false;
}

// ---------- bedrock ----------
// Survival can't break Bedrock, Reinforced Deepslate, End Portal Frames or Treasure Chests, except one thing:
// a Netherite Pickaxe breaks Bedrock (and nothing else on that list).
export function canBreakUnbreakable(blockId, tool) {
  if (blockId === B.VOID_BLOCK) return canMineVoid(tool);      // only the Bedrock Pickaxe
  return blockId === B.BEDROCK && !!tool && tool.kind === 'pickaxe' && tool.tier >= 5;
}

// ---------- stacks in saves ----------
// Tools, armour, bows and shields never share a stack.
export const FIGHT_UNSTACKABLE = [I.BOW, I.BATTLE_SHIELD, I.TOTEM, ...Object.keys(ARMOR).map(Number)];
for (const id of FIGHT_UNSTACKABLE) UNSTACKABLE.add(id);
for (const id of Object.keys(K3_DUR).concat(K3_I.WATER_GUN)) UNSTACKABLE.add(Number(id));        // K3 weapons: one to a slot (Ninja Stars stack)
for (const id of TOOL_UNSTACKABLE) UNSTACKABLE.add(id);
UNSTACKABLE.add(BED_I.BEDROCK_SWORD); UNSTACKABLE.add(BED_I.TIME_MACHINE);
for (const id of Object.keys(TOOLS)) UNSTACKABLE.add(Number(id));          // tools carry enchantments, so they never stack

// Everything on a stack besides its id and count (Maps, durability, enchantments).
export function stackExtras(s) {
  const { id, count, ...rest } = s || {};
  return rest;
}
export function cleanEnch(e) {
  if (!e || typeof e !== 'object') return undefined;
  const out = {};
  for (const [k, l] of Object.entries(e)) if (ENCHANTS[k] && Number.isInteger(l) && l > 0) out[k] = Math.min(ENCHANTS[k].max, l);
  return Object.keys(out).length ? out : undefined;
}
// A stack as it goes into a save.
export function packStack(it) {
  if (!it) return null;
  const out = { id: it.id, count: it.count, left: it.left };
  if (it.mid) out.mid = it.mid;
  if (it.om) out.om = it.om;                          // an Overmon Orb's Overmon
  if (it.carry) out.carry = it.carry;                 // a Carried Build's blocks (carrylogic.js)
  if (it.box) out.box = it.box;                       // a Shulker Box's contents
  if (it.bundle) out.bundle = it.bundle;              // a Bundle's items
  if (typeof it.name === 'string' && it.name) out.name = it.name.slice(0, 24);      // renamed at an Anvil
  if (Number.isFinite(it.dur)) out.dur = it.dur;
  if (it.work > 0) out.work = Math.min(6, Math.floor(it.work));                // Anvil uses so far (each makes the next dearer)
  if (MF.isMatItem(it.id) && MF.canMake(it.mat)) out.mat = it.mat;           // Material Forge: the block it is made of
  const e = cleanEnch(it.ench);
  if (e) out.ench = e;
  return out;
}
// A stack from a save, or null if it is not valid. `valid(id)` says if the id exists.
export function unpackStack(it, valid) {
  if (!it || typeof it !== 'object' || !valid(it.id) || !(it.count > 0)) return null;
  const out = { ...it };
  const e = cleanEnch(it.ench);
  if (e) out.ench = e; else delete out.ench;
  if (!Number.isFinite(it.dur)) delete out.dur;
  if (!(out.work > 0)) delete out.work;
  if (!(MF.isMatItem(out.id) && MF.canMake(out.mat))) delete out.mat;
  if (out.bundle && !Array.isArray(out.bundle)) delete out.bundle;
  if (typeof out.name !== 'string') delete out.name;
  if (out.om && !(typeof out.om === 'object' && Number.isInteger(out.om.uid) && typeof out.om.sp === 'string')) delete out.om;
  if (out.om) out.count = 1;
  if (out.carry || out.id === I.CARRY_BUILD) { out.carry = cleanCarry(out.carry); if (!out.carry) return null; }       // a Carried Build with no good blocks is dropped
  if (out.box && !Array.isArray(out.box)) delete out.box;      // a Shulker Box's contents must be a list
  return out;
}
