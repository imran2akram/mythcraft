// The Hunter Loadout for Team Battle: during peace time every hunter picks one option for each slot; the gear is
// handed out when peace time ends (and again at the start of round 2 for the new hunters).
// Pure data and rules, no Three.js (tests load it as it is). The Mace and Crossbow come from the tools feature.
import { FI } from './fightitems.js';
import { CI } from './creatureitems.js';
import { HI } from './hunteritems.js';
import { TI } from './toolitems.js';
import { BAL_I } from './balance.js';

export const SLOTS = [
  { id: 'armor', name: 'Armour set', options: [
    { id: 'netherite', name: 'Netherite (Protection IV)', desc: '20 armour points, resists knockback a bit.' },
    { id: 'void', name: 'Void Armour', desc: 'The best: 22 points and knockback resistance. Blocks up to 85%.' },
    { id: 'dragon', name: 'Dragon Scale', desc: 'A bit less armour (diamond, Protection III) but you can not burn.' },
  ] },
  { id: 'weapon', name: 'Main weapon', options: [
    { id: 'sword', name: 'Netherite Sword', desc: 'Fast and sharp.' },
    { id: 'axe', name: 'Netherite Battle Axe', desc: 'Hits harder than a sword (9) but swings slowly.' },
    { id: 'trident', name: 'Trident', desc: 'The sea creature\'s spear.' },
    { id: 'mace', name: 'Mace', desc: 'Hits for 6, and smashes much harder after a fall.' },
  ] },
  { id: 'ranged', name: 'Ranged', options: [
    { id: 'bow', name: 'Bow + 64 arrows', desc: 'Draw and shoot.' },
    { id: 'crossbow', name: 'Crossbow + 64 arrows', desc: 'Hold right-click to load, then shoot. Hits hard.' },
    { id: 'light', name: 'Light-Speed Bow', desc: 'Right-click: the arrow hits at once, up to 64 blocks. 1.5 seconds between shots.' },
  ] },
  { id: 'toy', name: 'Gadget', options: [
    { id: 'pearls', name: 'Ender Pearls x16', desc: 'Throw to teleport.' },
    { id: 'apples', name: 'Golden Apples x8', desc: 'Heal when hurt.' },
    { id: 'totem', name: 'Totem of Undying', desc: 'Saves you once.' },
    { id: 'hook', name: 'Grappling Hook', desc: 'Swing to places.' },
  ] },
];
export const defaultChoice = () => ({ armor: 'netherite', weapon: 'sword', ranged: 'bow', toy: 'apples' });
export const optionOf = (slot, id) => SLOTS.find(s => s.id === slot).options.find(o => o.id === id);
// Check a choice from a saved or sent object: anything unknown becomes the default.
export function cleanChoice(c) {
  const out = defaultChoice();
  if (c && typeof c === 'object') for (const s of SLOTS) if (s.options.some(o => o.id === c[s.id])) out[s.id] = c[s.id];
  return out;
}

// What the loadout gives. `ids` holds the item ids by name (main.js passes `I`). Returns
// { armor: [helmet, chestplate, leggings, boots] stacks, items: [[id, count, extra?]], fireImmune }.
export function kitFor(choice, ids) {
  const c = cleanChoice(choice);
  const set = c.armor === 'void' ? [HI.VOID_HELMET, HI.VOID_CHESTPLATE, HI.VOID_LEGGINGS, HI.VOID_BOOTS]
    : c.armor === 'dragon' ? [ids.DIAMOND_HELMET, ids.DIAMOND_CHESTPLATE, ids.DIAMOND_LEGGINGS, ids.DIAMOND_BOOTS]
      : [ids.NETHERITE_HELMET, ids.NETHERITE_CHESTPLATE, ids.NETHERITE_LEGGINGS, ids.NETHERITE_BOOTS];
  const prot = c.armor === 'dragon' ? 3 : 4;
  const armor = set.map(id => ({ id, count: 1, ench: { protection: prot } }));
  const items = [];
  items.push([c.weapon === 'axe' ? BAL_I.BATTLE_AXE_NETHERITE : c.weapon === 'trident' ? CI.TRIDENT : c.weapon === 'mace' ? TI.MACE : FI.NETHERITE_SWORD, 1]);
  if (c.ranged === 'light') items.push([HI.LIGHT_BOW, 1]);
  else { items.push([c.ranged === 'crossbow' ? TI.CROSSBOW : FI.BOW, 1]); items.push([ids.ARROW, 64]); }
  items.push([FI.NETHERITE_PICKAXE, 1], [FI.NETHERITE_AXE, 1], [FI.NETHERITE_SHOVEL, 1]);       // the tools are always included
  items.push([c.toy === 'pearls' ? ids.ENDER_PEARL : c.toy === 'apples' ? ids.GOLDEN_APPLE : c.toy === 'totem' ? FI.TOTEM : ids.GRAPPLING_HOOK, c.toy === 'pearls' ? 16 : c.toy === 'apples' ? 8 : 1]);
  items.push([ids.COOKED_BEEF, 16]);
  return { armor, items, fireImmune: c.armor === 'dragon' };
}
