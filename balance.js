// Damage and balance: one place for the weapon numbers, the armour formula and the power caps. Minecraft (Java) numbers.
// No Three.js, so tests can load it alone. New items: Gold Sword, Gold Axe and six Battle Axes (ids follow on from the Coin Store).
import { TI } from './toolitems.js';
import { CI } from './creatureitems.js';
import { K3_DMG, K3_CD } from './k3items.js';          // the K3 weapons have their own numbers

export const FIRST_ITEM = 1269;
const N = FIRST_ITEM;
export const BAL_I = {
  GOLD_SWORD: N, GOLD_AXE: N + 1,
  BATTLE_AXE_WOOD: N + 2, BATTLE_AXE_STONE: N + 3, BATTLE_AXE_IRON: N + 4, BATTLE_AXE_GOLD: N + 5,
  BATTLE_AXE_DIAMOND: N + 6, BATTLE_AXE_NETHERITE: N + 7,
};
export const LAST_ITEM = BAL_I.BATTLE_AXE_NETHERITE;

// ---------- weapons ----------
export const FIST = 1;
export const MATS = ['wood', 'gold', 'stone', 'iron', 'diamond', 'netherite'];
export const SWORD_DMG =  { wood: 4, gold: 4, stone: 5, iron: 6, diamond: 7, netherite: 8 };
export const AXE_DMG =    { wood: 3, gold: 3, stone: 4, iron: 5, diamond: 6, netherite: 7 };         // less than the sword of the same material
export const BATTLE_DMG = { wood: 5, gold: 5, stone: 6, iron: 7, diamond: 8, netherite: 9 };         // slower, but hits harder than the sword
export const TRIDENT_MELEE = 9, TRIDENT_THROWN = 8, MACE_BASE = 6;
export const CROSS_MIN = 6, CROSS_MAX = 9;
export const BOW_MIN = 1, BOW_MAX = 9;
export const CRIT_MUL = 1.5;                                  // a hit while falling
export const SWING_COOLDOWN = { fist: 0.4, sword: 0.4, axe: 0.5, battle: 1.0, mace: 0.8 };   // seconds between hits

// Items with their own number whatever their tier says.
const FIXED = { [TI.MACE]: MACE_BASE, [CI.TRIDENT]: TRIDENT_MELEE };

// The material of a tool entry from items.js: { kind, tier, mat? } (tier 1 wood, 2 stone, 3 iron, 4 diamond, 5 netherite).
export const matOf = t => (t ? t.mat || MATS.filter(m => m !== 'gold')[t.tier - 1] : null);

// Damage of a held thing: `id` and its tool entry `t` (or null for a fist). No enchantments, no crit.
export function weaponDamage(id, t) {
  if (FIXED[id] !== undefined) return FIXED[id];
  if (K3_DMG[id] !== undefined) return K3_DMG[id];
  if (!t) return FIST;
  const m = matOf(t);
  if (t.kind === 'sword') return SWORD_DMG[m] ?? FIST;
  if (t.kind === 'axe') return (t.battle ? BATTLE_DMG : AXE_DMG)[m] ?? FIST;
  return Math.min(6, 1 + (t.tier || 0));                        // pickaxe, shovel, hoe: a little better than a fist
}
export function swingCooldown(id, t) {
  if (id === TI.MACE) return SWING_COOLDOWN.mace;
  if (K3_CD[id] !== undefined) return K3_CD[id];
  if (!t) return SWING_COOLDOWN.fist;
  return t.battle ? SWING_COOLDOWN.battle : t.kind === 'axe' ? SWING_COOLDOWN.axe : SWING_COOLDOWN.sword;
}
// Falling (not on the ground, moving down, not in water or flying) makes a hit critical.
export const critMul = (onGround, velY, free = true) => (!onGround && velY < -0.5 && free ? CRIT_MUL : 1);

// Bow: 1 to 9 by how far you drew it (power 0..1). Crossbow: 6 to 9 (r is a random number 0..1).
export const bowDamage = power => BOW_MIN + (BOW_MAX - BOW_MIN) * Math.max(0, Math.min(1, power)) ** 2;
export const crossbowDamage = (r = 0.5) => CROSS_MIN + (CROSS_MAX - CROSS_MIN) * Math.max(0, Math.min(1, r));

// ---------- armour ----------
// Minecraft: damage * (1 - min(20, max(def/5, def - dmg / (2 + toughness/4))) / 25). `toughness` is the sum of the worn pieces.
export function armourFactor(dmg, def, toughness = 0) {
  if (!(def > 0)) return 1;
  const eff = Math.min(20, Math.max(def / 5, def - dmg / (2 + toughness / 4)));
  return 1 - eff / 25;
}
export const TOUGHNESS = { leather: 0, iron: 0, diamond: 2, netherite: 3, void: 3, nightmare: 3, shadow: 3, storm: 3, frost: 3 };    // each piece (the Loadout sets are netherite-like)
export const PROTECTION_PER_LEVEL = 0.04;     // 4% a level
export const TOTAL_CAP = 0.8;                 // armour and Protection together never block more than 80%
export const VOID_CAP = 0.85;                 // Void Armour (Team Battle hunters) is the exception

// ---------- powers ----------
// No single power hit does more than 10 damage; damaging powers need 3 seconds; areas are small; freezes are short.
export const POWER_CAPS = { dmg: 10, cd: 3, radius: 6, freeze: 4, buff: 1.5, pdmg: 8, shieldMin: 0.5 };
// Take a power's list of effects and return the capped version (used by powerfx.js, and by the tests on the data).
export function capFx(fx) {
  const out = { ...fx };
  if (out.dmg) out.dmg = Math.min(POWER_CAPS.dmg, out.dmg);
  if (out.pdmg) out.pdmg = Math.min(POWER_CAPS.pdmg, out.pdmg);
  if (out.r) out.r = Math.min(POWER_CAPS.radius, out.r);
  if (out.slow) out.slow = [Math.min(POWER_CAPS.freeze, out.slow[0]), out.slow[1]];
  if (out.fear) out.fear = Math.min(POWER_CAPS.freeze, out.fear);
  if (out.kind === 'buff') for (const k of ['speed', 'str']) if (out[k]) out[k] = Math.min(POWER_CAPS.buff, out[k]);
  if (out.shield) out.shield = Math.max(POWER_CAPS.shieldMin, out.shield);        // damage taken is at least half
  return out;
}
export const dealsDamage = fx => fx.some(p => p.dmg > 0 || p.pdmg > 0);
