import { STORE_MODS } from './modlist.js';

// Mods change the rules of the game. Turn them on in the menu. Each mod sets one or more modifiers.
// Modifiers are combined: numbers multiply, booleans turn things on.

// Shown on the Mods screen like Minecraft's mod list.
export const MOD_AUTHOR = 'Mythcraft team';
export const MOD_VERSION = '1.0.0';

// Every modifier with its off value. Booleans are switches, numbers are multipliers.
export const DEFAULTS = {
  mobScale: 1, dmgMul: 1, gravityMul: 1, noRegen: false, nightLight: 0,
  walkMul: 1, mineMul: 1, capMul: 1, noFall: false,
  playerScale: 1, reachMul: 1, sprintMul: 1, jumpMul: 1,
  takeMul: 1, hitMul: 1, oneHit: false, friendlyMobs: false,
  alwaysDay: false, alwaysNight: false, dayMul: 1, rainbow: false, itemRain: false,
  oreMul: 1, lootMul: 1, noHunger: false, bouncy: false, slippery: false, fireImmune: false, waterWalker: false,
  // added by the store mods (modlist.js); the Mod Maker has no sliders for these
  mobSpeed: 1, fovMul: 1, hungerMul: 1, xpMul: 1,
  bigHeads: false, upsideDown: false, mirror: false, dizzy: false, chickenRain: false, rainbowTrail: false, floatyItems: false,
  filterGrey: false, filterSepia: false, filterNeon: false, filterInvert: false, filterBlur: false,
  weatherRain: false, weatherSnow: false, weatherStorm: false,
};

export const CATEGORIES = ['Player', 'Monsters', 'World', 'Cheats', 'Packs', 'Silly'];

export const MODS = [
  // Player
  { id: 'speedy_feet',  cat: 'Player', name: 'Speedy Feet',   desc: 'Walk 30% faster.',                            mods: { walkMul: 1.3 } },
  { id: 'turbo_sprint', cat: 'Player', name: 'Turbo Sprint',  desc: 'Sprinting is much faster.',                   mods: { sprintMul: 1.7 } },
  { id: 'super_jump',   cat: 'Player', name: 'Super Jump',    desc: 'Jump almost three blocks high.',              mods: { jumpMul: 1.7 } },
  { id: 'tiny_me',      cat: 'Player', name: 'Tiny Me',       desc: 'You are half size and fit through one-block gaps.', mods: { playerScale: 0.5 } },
  { id: 'giant_me',     cat: 'Player', name: 'Giant Me',      desc: 'You are huge and can reach far.',             mods: { playerScale: 1.6, reachMul: 1.3 } },
  { id: 'long_arms',    cat: 'Player', name: 'Long Arms',     desc: 'Reach twice as far.',                         mods: { reachMul: 2 } },
  { id: 'iron_skin',    cat: 'Player', name: 'Iron Skin',     desc: 'You take half damage.',                       mods: { takeMul: 0.5 } },
  { id: 'glass_cannon', cat: 'Player', name: 'Glass Cannon',  desc: 'You hit twice as hard, but take twice the damage.', mods: { hitMul: 2, takeMul: 2 } },
  { id: 'feather_feet', cat: 'Player', name: 'Feather Feet',  desc: 'No fall damage.',                             mods: { noFall: true } },
  { id: 'bouncy_blocks',cat: 'Player', name: 'Bouncy Blocks', desc: 'Landing makes you bounce. Hold Shift to stop bouncing.', mods: { bouncy: true } },
  { id: 'fire_immunity',cat: 'Player', name: 'Fire Immunity', desc: 'Fire and lava cannot hurt you.',              mods: { fireImmune: true } },
  { id: 'water_walker', cat: 'Player', name: 'Water Walker',  desc: 'Walk on top of water. Hold Shift to sink.',   mods: { waterWalker: true } },
  { id: 'no_hunger',    cat: 'Player', name: 'No Hunger',     desc: 'The hunger bar never goes down. You can still eat.', mods: { noHunger: true } },
  { id: 'no_regen',     cat: 'Player', name: 'No Regeneration', desc: 'Health does not come back by itself.',      mods: { noRegen: true } },
  // Monsters
  { id: 'big_monsters', cat: 'Monsters', name: 'Big Monsters',  desc: 'Monsters are 50% bigger and hit 50% harder.', mods: { mobScale: 1.5, dmgMul: 1.5 } },
  { id: 'giant_monsters', cat: 'Monsters', name: 'Giant Monsters', desc: 'Monsters are twice as big.',             mods: { mobScale: 2 } },
  { id: 'monster_shrink', cat: 'Monsters', name: 'Monster Shrink', desc: 'Monsters are half size.',                mods: { mobScale: 0.5 } },
  { id: 'monster_party',cat: 'Monsters', name: 'Monster Party', desc: 'Twice as many monsters.',                     mods: { capMul: 2 } },
  { id: 'one_hit',      cat: 'Monsters', name: 'One-Hit Monsters', desc: 'Every monster falls in one hit (bosses still take a beating).', mods: { oneHit: true } },
  { id: 'friendly_monsters', cat: 'Monsters', name: 'Friendly Monsters', desc: 'Monsters leave you alone unless you hit them first.', mods: { friendlyMobs: true } },
  // World
  { id: 'low_gravity',  cat: 'World', name: 'Low Gravity',   desc: 'Jump higher and fall more slowly.',           mods: { gravityMul: 0.5 } },
  { id: 'moon_gravity', cat: 'World', name: 'Moon Gravity',  desc: 'Float like on the Moon.',                     mods: { gravityMul: 0.3 } },
  { id: 'bright_nights',cat: 'World', name: 'Bright Nights', desc: 'Nights are not so dark.',                     mods: { nightLight: 0.5 } },
  { id: 'always_day',   cat: 'World', name: 'Always Day',    desc: 'The sun never sets.',                         mods: { alwaysDay: true } },
  { id: 'always_night', cat: 'World', name: 'Always Night',  desc: 'It is night all the time. (Always Day wins if both are on.)', mods: { alwaysNight: true } },
  { id: 'fast_day',     cat: 'World', name: 'Fast Day',      desc: 'Days and nights go three times faster.',      mods: { dayMul: 3 } },
  { id: 'crazy_day',    cat: 'World', name: 'Crazy Day',     desc: 'Days whizz by eight times faster.',           mods: { dayMul: 8 } },
  { id: 'rainbow_world',cat: 'World', name: 'Rainbow World', desc: 'The land slowly changes colour like a rainbow.', mods: { rainbow: true } },
  { id: 'slippery_world', cat: 'World', name: 'Slippery World', desc: 'Everything is icy. You slide when you stop.', mods: { slippery: true } },
  { id: 'item_rain',    cat: 'World', name: 'Item Rain',     desc: 'Every 30 seconds a free item drops into your bag.', mods: { itemRain: true } },
  // Cheats
  { id: 'quick_hands',  cat: 'Cheats', name: 'Quick Hands',   desc: 'Mining takes half the time.',                mods: { mineMul: 2 } },
  { id: 'super_tools',  cat: 'Cheats', name: 'Super Tools',   desc: 'Mining is three times faster.',              mods: { mineMul: 3 } },
  { id: 'double_ores',  cat: 'Cheats', name: 'Double Ores',   desc: 'Ore blocks drop twice as much.',             mods: { oreMul: 2 } },
  { id: 'treasure_luck',cat: 'Cheats', name: 'Treasure Luck', desc: 'Chests hold twice the loot.',                mods: { lootMul: 2 } },
];
// These 34 are free (price 0). The rest are in the coin shop (modlist.js): 100 mods in all.
for (const m of MODS) m.price = 0;
MODS.push(...STORE_MODS);
export const TOTAL_MODS = 100;

// Controls for the Mod Maker: a slider for each number, a switch for each boolean.
export const MOD_CONTROLS = [
  { key: 'playerScale', label: 'Your size', min: 0.5, max: 2, step: 0.1 },
  { key: 'reachMul', label: 'Reach', min: 0.5, max: 3, step: 0.1 },
  { key: 'walkMul', label: 'Walk speed', min: 0.5, max: 3, step: 0.1 },
  { key: 'sprintMul', label: 'Sprint speed', min: 1, max: 3, step: 0.1 },
  { key: 'jumpMul', label: 'Jump power', min: 0.5, max: 2.5, step: 0.1 },
  { key: 'gravityMul', label: 'Gravity', min: 0.2, max: 2, step: 0.1 },
  { key: 'takeMul', label: 'Damage you take', min: 0.25, max: 3, step: 0.25 },
  { key: 'hitMul', label: 'Damage you deal', min: 0.5, max: 5, step: 0.5 },
  { key: 'mineMul', label: 'Mining speed', min: 0.5, max: 5, step: 0.5 },
  { key: 'oreMul', label: 'Ore drops', min: 1, max: 5, step: 1 },
  { key: 'lootMul', label: 'Chest loot', min: 1, max: 5, step: 1 },
  { key: 'mobScale', label: 'Monster size', min: 0.5, max: 2.5, step: 0.1 },
  { key: 'dmgMul', label: 'Monster damage', min: 0.25, max: 3, step: 0.25 },
  { key: 'capMul', label: 'Monster count', min: 0, max: 3, step: 0.25 },
  { key: 'dayMul', label: 'Day speed', min: 0.25, max: 10, step: 0.25 },
  { key: 'nightLight', label: 'Night light', min: 0, max: 1, step: 0.1 },
  { key: 'noRegen', label: 'No regeneration' },
  { key: 'noHunger', label: 'No hunger' },
  { key: 'noFall', label: 'No fall damage' },
  { key: 'oneHit', label: 'One-hit monsters' },
  { key: 'friendlyMobs', label: 'Friendly monsters' },
  { key: 'alwaysDay', label: 'Always day' },
  { key: 'alwaysNight', label: 'Always night' },
  { key: 'rainbow', label: 'Rainbow world' },
  { key: 'itemRain', label: 'Item rain' },
  { key: 'bouncy', label: 'Bouncy landing' },
  { key: 'slippery', label: 'Slippery ground' },
  { key: 'fireImmune', label: 'Fire immunity' },
  { key: 'waterWalker', label: 'Walk on water' },
];

const STORE_KEY = 'blockRealms.mods';
const CUSTOM_KEY = 'blockRealms.customMods';
export const MAX_CUSTOM = 20;

export function loadMods() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch (e) {
    return new Set();
  }
}

export function saveMods(set) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify([...set]));
  } catch (e) {
    // Storage can be blocked. The mods then last for this visit only.
  }
}

// Keep only known modifiers, with numbers inside the slider range. Makes bad saved data harmless.
export function cleanModifiers(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const c of MOD_CONTROLS) {
    const v = raw[c.key];
    if (c.min === undefined) {
      if (v === true) out[c.key] = true;
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      const n = Math.min(c.max, Math.max(c.min, v));
      if (n !== DEFAULTS[c.key]) out[c.key] = n;
    }
  }
  return out;
}

// Make one clean custom mod from anything (name max 24 characters, colour like #aabbcc).
export function cleanCustomMod(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 24);
  if (!name) return null;
  const id = /^custom_[a-z0-9]{1,16}$/.test(raw.id) ? raw.id : newCustomId();
  const color = /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#55aaff';
  return { id, name, color, custom: true, cat: 'My Mods', desc: 'A mod you made.', mods: cleanModifiers(raw.mods) };
}

export function newCustomId() {
  return 'custom_' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
}

export function loadCustomMods() {
  try {
    const list = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]');
    if (!Array.isArray(list)) return [];
    return list.map(cleanCustomMod).filter(Boolean).slice(0, MAX_CUSTOM);
  } catch (e) {
    return [];
  }
}

export function saveCustomMods(list) {
  try {
    const plain = list.map(m => ({ id: m.id, name: m.name, color: m.color, mods: m.mods }));
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(plain));
  } catch (e) {
    // Storage can be blocked. The mods then last for this visit only.
  }
}

// Merge the modifiers of every active mod (built-in and custom) into one object with defaults filled in.
export function combineMods(activeIds, customMods = []) {
  const out = { ...DEFAULTS };
  for (const mod of [...MODS, ...customMods]) {
    if (!activeIds.has(mod.id)) continue;
    for (const [k, v] of Object.entries(mod.mods)) {
      if (!(k in DEFAULTS)) continue;
      if (typeof DEFAULTS[k] === 'boolean') out[k] = out[k] || v === true;
      else if (typeof v !== 'number') continue;
      else if (k === 'nightLight') out[k] = Math.max(out[k], v);
      else out[k] *= v;
    }
  }
  return out;
}
