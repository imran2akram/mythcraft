// Enchant everything: the extra enchantments (data), the "fun" ones any item can take, and enchanted blocks.
// No imports, so fighting.js (which owns ENCHANTS and applyEnchant) can load it. `on` lists the item kinds an
// enchantment fits (see itemKinds in fighting.js); kind 'any' means every item and block can have it.
export const EXTRA_ENCHANTS = {
  looting:       { name: 'Looting',           max: 3, on: ['sword'] },
  knockback:     { name: 'Knockback',         max: 2, on: ['sword'] },
  sweeping_edge: { name: 'Sweeping Edge',     max: 3, on: ['sword'] },
  lifesteal:     { name: 'Lifesteal',         max: 3, on: ['sword'] },
  thorns:        { name: 'Thorns',            max: 3, on: ['armor'] },
  fire_protection:       { name: 'Fire Protection',       max: 4, on: ['armor'] },
  blast_protection:      { name: 'Blast Protection',      max: 4, on: ['armor'] },
  projectile_protection: { name: 'Projectile Protection', max: 4, on: ['armor'] },
  respiration:   { name: 'Respiration',       max: 3, on: ['helmet'] },
  aqua_affinity: { name: 'Aqua Affinity',     max: 1, on: ['helmet'] },
  swift_sneak:   { name: 'Swift Sneak',       max: 3, on: ['leggings'] },
  depth_strider: { name: 'Depth Strider',     max: 3, on: ['boots'] },
  frost_walker:  { name: 'Frost Walker',      max: 2, on: ['boots'] },
  soul_speed:    { name: 'Soul Speed',        max: 3, on: ['boots'] },
  infinity:      { name: 'Infinity',          max: 1, on: ['bow'] },
  flame:         { name: 'Flame',             max: 1, on: ['bow'] },
  multishot:     { name: 'Multishot',         max: 1, on: ['bow', 'crossbow'] },
  quick_charge:  { name: 'Quick Charge',      max: 3, on: ['crossbow'] },
  piercing:      { name: 'Piercing',          max: 4, on: ['crossbow'] },
  loyalty:       { name: 'Loyalty',           max: 3, on: ['trident'] },
  riptide:       { name: 'Riptide',           max: 3, on: ['trident'] },
  mending:       { name: 'Mending',           max: 1, on: ['durable'] },
  silk_touch:    { name: 'Silk Touch',        max: 1, on: ['tool'] },
  luck_of_the_sea: { name: 'Luck of the Sea', max: 3, on: ['rod'] },
  lure:          { name: 'Lure',              max: 3, on: ['rod'] },
  // Mythcraft's own: anything can have these (a block keeps them when placed)
  bouncy:        { name: 'Bouncy',            max: 1, on: ['any'] },
  glowing:       { name: 'Glowing',           max: 1, on: ['any'] },
  featherweight: { name: 'Featherweight',     max: 1, on: ['any'] },
  // block-only effects
  sturdy:        { name: 'Sturdy',            max: 1, on: ['block'] },
  healing:       { name: 'Healing',           max: 1, on: ['block'] },
  speedy:        { name: 'Speedy',            max: 1, on: ['block'] },
};

// Which enchantments each block effect belongs to (a block placed from an enchanted stack keeps these in its details `ench`).
export const BLOCK_EFFECT_KEYS = ['bouncy', 'glowing', 'featherweight', 'sturdy', 'healing', 'speedy'];
export const ENCH_TINT = [0.82, 0.62, 1.0];            // enchanted blocks look a little purple

// What the block effects do (all small, and capped).
export const BOUNCE_SPEED = 11;                         // upward speed of a bounce (a Slime Block bounce)
export const HEAL_EVERY = 3, HEAL_AMOUNT = 1, HEAL_MAX_HEALTH = 14;     // 1 hit point every 3 seconds, and only up to 7 hearts
export const SPEEDY_MUL = 1.3;                          // walking speed on a Speedy block
export const STURDY_MINE_MUL = 3;                       // 3 times longer to mine; explosions leave it alone

export const blockEnchants = data => (data && data.ench && typeof data.ench === 'object' ? data.ench : null);
export const hasBlockEnch = (data, key) => !!(blockEnchants(data) && blockEnchants(data)[key] > 0);
// Details for a block placed from a stack: the enchantments (and the glow flag, which the chunk mesh already knows).
export function placedData(stack, existing) {
  if (!stack || !stack.ench) return existing || undefined;
  const ench = {};
  for (const k of BLOCK_EFFECT_KEYS) if (stack.ench[k] > 0) ench[k] = stack.ench[k];
  const rest = {};
  for (const [k, l] of Object.entries(stack.ench)) if (!(k in ench) && l > 0) rest[k] = l;
  const all = { ...ench, ...rest };                    // every enchantment is kept, so breaking gives the same block back
  if (!Object.keys(all).length) return existing || undefined;
  const out = { ...(existing || {}), ench: all };
  if (all.glowing) out.g = 1;
  return out;
}
// The stack a broken enchanted block gives back (or null for a plain block).
export function brokenStack(id, data) {
  const e = blockEnchants(data);
  return e && Object.keys(e).length ? { id, count: 1, ench: { ...e } } : null;
}
// Stacks that may share a slot: same id, map and material, and exactly the same enchantments.
export function sameKind(a, b) {
  if (!a || !b || a.id !== b.id || a.mid !== b.mid || a.mat !== b.mat || a.om || b.om) return false;      // (an Overmon Orb never stacks)
  const ea = a.ench || {}, eb = b.ench || {};
  const ka = Object.keys(ea), kb = Object.keys(eb);
  return ka.length === kb.length && ka.every(k => ea[k] === eb[k]) && !!a.box === !!b.box && !a.box;
}

// ---------- item effects (small and capped) ----------
export const knockbackMul = level => 1 + 0.6 * Math.max(0, level);
export const lootingCopies = (level, r) => (level > 0 ? Math.floor(r * (level + 1)) : 0);               // extra copies of a mob drop
export const LIFESTEAL_CAP = 2;                                                                       // at most a heart a hit
export const lifestealHeal = (level, dmg) => Math.min(LIFESTEAL_CAP, Math.max(0, level) * 0.05 * Math.max(0, dmg));
export const thornsDamage = (level, r) => (level > 0 && r < 0.15 * level ? 1 + Math.floor(level / 2) : 0);
export const mendingRepair = xp => Math.max(0, Math.floor(xp)) * 2;                                   // 2 uses back for every XP point
export const TYPED_PROTECTION = { fire_protection: ['fire', 'lava'], blast_protection: ['explosion', 'blast'], projectile_protection: ['arrow', 'projectile'] };
export const protectionAgainst = (stack, src) => {
  let n = 0;
  if (!stack || !stack.ench) return 0;
  for (const [k, srcs] of Object.entries(TYPED_PROTECTION)) if (srcs.includes(src)) n += stack.ench[k] || 0;
  return n;
};
