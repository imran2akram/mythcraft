// The Hunter Loadout for Team Battle: during peace time every hunter picks one option for each slot; the gear is
// handed out when peace time ends (and again at the start of round 2 for the new hunters).
// Pure data and rules, no Three.js (tests load it as it is). The Mace and Crossbow come from the tools feature.
import { FI } from './fightitems.js';
import { CI } from './creatureitems.js';
import { HI, SPECIALS } from './hunteritems.js';
import { TI } from './toolitems.js';
import * as BAL from './balance.js';
const { BAL_I } = BAL;
import { GI } from './gadgetitems.js';

export const SLOTS = [
  { id: 'armor', name: 'Armour', options: [
    { id: 'netherite', name: 'Netherite', desc: 'Protection IV, 20 armour points, resists knockback a bit.' },
    { id: 'void', name: 'Void', desc: 'The best: 22 points and knockback resistance. Blocks up to 85%.' },
    { id: 'dragon', name: 'Dragon Scale', desc: 'A bit less armour (diamond, Protection III) but you can not burn.' },
    { id: 'shadow', name: 'Shadow', desc: 'Your name tag is hidden and you are half as easy to see.' },
    { id: 'storm', name: 'Storm', desc: '15% faster, and knocked back only half as far.' },
    { id: 'frost', name: 'Frost', desc: 'Players who hit you are slowed for 2 seconds.' },
  ] },
  { id: 'weapon', name: 'Weapon', options: [
    { id: 'sword', name: 'Netherite Sword', desc: '8 damage, fast and sharp.' },
    { id: 'battleaxe', name: 'Netherite Battle Axe', desc: '9 damage, but a slow swing.' },
    { id: 'mace', name: 'Mace', desc: '6 damage, and 2 more after a fall.' },
    { id: 'trident', name: 'Trident', desc: '9 damage. The sea creature\'s spear.' },
    { id: 'spear', name: 'Spear', desc: '8 damage and 1 block more reach.' },
    { id: 'scythe', name: 'Scythe', desc: '6 damage to every enemy in a wide swing in front of you.' },
    { id: 'hammer', name: 'War Hammer', desc: '8 damage, a huge push, but a slow swing.' },
    { id: 'daggers', name: 'Twin Daggers', desc: 'Only 4 damage, but a very fast swing.' },
  ] },
  { id: 'ranged', name: 'Ranged', options: [
    { id: 'bow', name: 'Bow + 64 arrows', desc: 'Draw and shoot.' },
    { id: 'crossbow', name: 'Crossbow + 64 arrows', desc: 'Hold right-click to load, then shoot. Hits hard.' },
    { id: 'light', name: 'Light-Speed Bow', desc: 'Right-click: the arrow hits at once, up to 64 blocks. 1.5 seconds between shots.' },
    { id: 'triple', name: 'Triple-shot Bow', desc: 'Right-click: three arrows at once in a little fan.' },
    { id: 'explosive', name: 'Explosive Crossbow', desc: 'Right-click: a blast that hurts players nearby but never breaks blocks.' },
    { id: 'ice', name: 'Ice Bow', desc: 'Right-click: the arrow hits at once and slows who it hits for 3 seconds.' },
  ] },
  { id: 'toy', name: 'Gadget', options: [
    { id: 'pearls', name: 'Ender Pearls x16', desc: 'Throw to teleport.' },
    { id: 'apples', name: 'Golden Apples x8', desc: 'Heal when hurt.' },
    { id: 'totem', name: 'Totem of Undying', desc: 'Saves you once.' },
    { id: 'hook', name: 'Grappling Hook', desc: 'Swing to places.' },
    { id: 'boots', name: 'Rocket Boots', desc: 'Whoosh! Boost yourself along.' },
    { id: 'cloak', name: 'Invisibility Cloak', desc: 'Monsters do not see you while it is in your hotbar.' },
    { id: 'radar', name: 'Radar Compass', desc: 'Hold it: it points to the nearest player.' },
    { id: 'trap', name: 'Trap Kit', desc: '5 TNT and 5 pressure plates for a trap.' },
    { id: 'speed', name: 'Speed Potions x3', desc: 'Drink one to run faster for a while.' },
    { id: 'portal', name: 'Portal Gun', desc: 'Shoot two portals and walk through.' },
  ] },
];
export const defaultChoice = () => ({ armor: 'netherite', weapon: 'sword', ranged: 'bow', toy: 'apples' });
export const optionOf = (slot, id) => SLOTS.find(s => s.id === slot).options.find(o => o.id === id);
// Check a choice from a saved or sent object: anything unknown becomes the default.
export function cleanChoice(c) {
  const out = defaultChoice();
  if (c && typeof c === 'object') {
    for (const s of SLOTS) if (s.options.some(o => o.id === c[s.id])) out[s.id] = c[s.id];
    if (c.weapon === 'axe') out.weapon = 'battleaxe';       // the old Netherite Axe option
  }
  return out;
}

// Team Battle numbers for the main weapons, by item id: damage a hit, extra reach in blocks, seconds between swings,
// `arc` (a sweep hits everyone in this many degrees in front, up to `sweep` blocks) and `knock` (push; normal is 8).
// Minecraft style: sword 8, battle axe 9. Sword, Battle Axe, Mace and Trident numbers come from balance.js. The cap on one hit is HIT_CAP (18).
export const WEAPON_STATS = {
  [FI.NETHERITE_SWORD]: { dmg: 8, reach: 0, cd: 0.4 },
  [BAL_I.BATTLE_AXE_NETHERITE]: { dmg: BAL.BATTLE_DMG.netherite, reach: 0, cd: BAL.SWING_COOLDOWN.battle },
  [TI.MACE]: { dmg: BAL.MACE_BASE, reach: 0, cd: BAL.SWING_COOLDOWN.mace, smash: 2 },
  [CI.TRIDENT]: { dmg: BAL.TRIDENT_MELEE, reach: 0, cd: 0.5 },
  [HI.SPEAR]: { dmg: 8, reach: 1, cd: 0.5 },
  [HI.SCYTHE]: { dmg: 6, reach: 0, cd: 0.6, arc: 90, sweep: 3.5 },
  [HI.WAR_HAMMER]: { dmg: 8, reach: 0, cd: 1.1, knock: 20 },
  [HI.TWIN_DAGGERS]: { dmg: 4, reach: 0, cd: 0.15 },
};
export const DEFAULT_SWING = { dmg: 8, reach: 0, cd: 0.4 };       // anything else a hunter holds
export const weaponStats = id => WEAPON_STATS[id] || DEFAULT_SWING;
// Is (dx, dz) from you inside a sweep? `look` is your flat look direction, `arc` the whole angle in degrees.
export function inSweep(look, dx, dz, range, arc = 90) {
  const d = Math.hypot(dx, dz), l = Math.hypot(look.x, look.z);
  if (d > range || l < 1e-6) return false;
  if (d < 0.01) return true;
  return (dx * look.x + dz * look.z) / (d * l) >= Math.cos(arc / 2 * Math.PI / 180) - 1e-9;
}
// An arrow for the direction of (dx, dz) as seen from `look` (the flat look direction): ⬆ ahead, ➡ right, ⬇ behind, ⬅ left...
export function arrowFor(look, dx, dz) {
  const ang = Math.atan2(dz * look.x - dx * look.z, dx * look.x + dz * look.z);       // clockwise from straight ahead, seen from above
  const arrows = ['⬆', '↗', '➡', '↘', '⬇', '↙', '⬅', '↖'];
  return arrows[(Math.round(ang / (Math.PI / 4)) + 8) % 8];
}
// The special of a worn armour set ('shadow', 'storm', 'frost' or none).
export const specialOf = armor => SPECIALS[armor] || {};

// What the loadout gives. `ids` holds the ids by name (main.js passes `I` plus TNT and PLATE, the two blocks). Returns
// { armor: [helmet, chestplate, leggings, boots] stacks, items: [[id, count, extra?]], fireImmune }.
const ARMOR_SETS = {
  void: [HI.VOID_HELMET, HI.VOID_CHESTPLATE, HI.VOID_LEGGINGS, HI.VOID_BOOTS],
  shadow: [0, 1, 2, 3].map(i => HI.SHADOW_HELMET + i), storm: [0, 1, 2, 3].map(i => HI.STORM_HELMET + i), frost: [0, 1, 2, 3].map(i => HI.FROST_HELMET + i),
};
const WEAPONS = { sword: FI.NETHERITE_SWORD, battleaxe: BAL_I.BATTLE_AXE_NETHERITE, mace: TI.MACE, trident: CI.TRIDENT, spear: HI.SPEAR, scythe: HI.SCYTHE, hammer: HI.WAR_HAMMER, daggers: HI.TWIN_DAGGERS };
const BOWS = { light: HI.LIGHT_BOW, triple: HI.TRIPLE_BOW, explosive: HI.EXPLOSIVE_CROSSBOW, ice: HI.ICE_BOW };
export function kitFor(choice, ids) {
  const c = cleanChoice(choice);
  const set = ARMOR_SETS[c.armor]
    || (c.armor === 'dragon' ? [ids.DIAMOND_HELMET, ids.DIAMOND_CHESTPLATE, ids.DIAMOND_LEGGINGS, ids.DIAMOND_BOOTS]
      : [ids.NETHERITE_HELMET, ids.NETHERITE_CHESTPLATE, ids.NETHERITE_LEGGINGS, ids.NETHERITE_BOOTS]);
  const prot = c.armor === 'dragon' ? 3 : 4;
  const armor = set.map(id => ({ id, count: 1, ench: { protection: prot } }));
  const items = [[WEAPONS[c.weapon], 1]];
  if (BOWS[c.ranged]) items.push([BOWS[c.ranged], 1]);
  else { items.push([c.ranged === 'crossbow' ? TI.CROSSBOW : FI.BOW, 1]); items.push([ids.ARROW, 64]); }
  items.push([FI.NETHERITE_PICKAXE, 1], [FI.NETHERITE_AXE, 1], [FI.NETHERITE_SHOVEL, 1]);       // the tools are always included
  items.push(...toyItems(c.toy, ids));
  items.push([ids.COOKED_BEEF, 16]);
  return { armor, items, fireImmune: c.armor === 'dragon' };
}
function toyItems(toy, ids) {
  switch (toy) {
    case 'pearls': return [[ids.ENDER_PEARL, 16]];
    case 'apples': return [[ids.GOLDEN_APPLE, 8]];
    case 'totem': return [[FI.TOTEM, 1]];
    case 'boots': return [[GI.ROCKET_BOOTS, 1]];
    case 'cloak': return [[GI.INVIS_CLOAK, 1]];
    case 'radar': return [[HI.RADAR_COMPASS, 1]];
    case 'trap': return [[ids.TNT, 5], [ids.PLATE, 5]];
    case 'speed': return [[FI.POTION_SWIFTNESS, 3]];
    case 'portal': return [[GI.PORTAL_GUN, 1]];
    default: return [[ids.GRAPPLING_HOOK, 1]];
  }
}
