// Mods change the rules of the game. Turn them on in the menu. Each mod sets one or more modifiers.
// Modifiers are combined: numbers multiply, booleans turn things on.

// Shown on the Mods screen like Minecraft's mod list.
export const MOD_AUTHOR = 'Block Realms team';
export const MOD_VERSION = '1.0.0';

export const MODS = [
  { id: 'big_monsters', name: 'Big Monsters',  desc: 'Monsters are 50% bigger and hit 50% harder.', mods: { mobScale: 1.5, dmgMul: 1.5 } },
  { id: 'low_gravity',  name: 'Low Gravity',   desc: 'Jump higher and fall more slowly.',           mods: { gravityMul: 0.5 } },
  { id: 'no_regen',     name: 'No Regeneration', desc: 'Health does not come back by itself.',        mods: { noRegen: true } },
  { id: 'bright_nights',name: 'Bright Nights', desc: 'Nights are not so dark.',                     mods: { nightLight: 0.5 } },
  { id: 'speedy_feet',  name: 'Speedy Feet',   desc: 'Walk 30% faster.',                            mods: { walkMul: 1.3 } },
  { id: 'quick_hands',  name: 'Quick Hands',   desc: 'Mining takes half the time.',                 mods: { mineMul: 2 } },
  { id: 'monster_party',name: 'Monster Party', desc: 'Twice as many monsters.',                     mods: { capMul: 2 } },
  { id: 'feather_feet', name: 'Feather Feet',  desc: 'No fall damage.',                             mods: { noFall: true } },
];

const STORE_KEY = 'blockRealms.mods';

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

// Merge the modifiers of every active mod into one object with defaults filled in.
export function combineMods(activeIds) {
  const out = {
    mobScale: 1, dmgMul: 1, gravityMul: 1, noRegen: false, nightLight: 0,
    walkMul: 1, mineMul: 1, capMul: 1, noFall: false,
  };
  for (const mod of MODS) {
    if (!activeIds.has(mod.id)) continue;
    for (const [k, v] of Object.entries(mod.mods)) {
      if (typeof v === 'boolean') out[k] = out[k] || v;
      else if (k === 'nightLight') out[k] = Math.max(out[k], v);
      else out[k] *= v;
    }
  }
  return out;
}
