// Recipes for the Gold Sword and Axe and the Battle Axes (added to the list in recipes.js).
// A Battle Axe is an axe with extra material: 5 of the material and 2 sticks. Netherite comes from the Smithing Table.
import { B } from './blocks.js';
import { I } from './items.js';
import { BAL_I } from './balance.js';

const S = I.STICK, G = I.GOLD_INGOT;
const c = (pattern, key, out) => ({ station: 'crafting', pattern, key, out: [out, 1] });
const battle = (m, out) => c(['MMM', 'MSM', '.S.'], { M: m, S }, out);

export const BALANCE_RECIPES = [
  c(['G', 'G', 'S'], { G, S }, BAL_I.GOLD_SWORD),
  c(['GG', 'GS', '.S'], { G, S }, BAL_I.GOLD_AXE),
  battle(B.PLANKS, BAL_I.BATTLE_AXE_WOOD),
  battle(B.COBBLE, BAL_I.BATTLE_AXE_STONE),
  battle(I.IRON_INGOT, BAL_I.BATTLE_AXE_IRON),
  battle(G, BAL_I.BATTLE_AXE_GOLD),
  battle(I.DIAMOND, BAL_I.BATTLE_AXE_DIAMOND),
  // Smithing Table: a Diamond Battle Axe + a Netherite Ingot (keeps enchantments)
  { station: 'smithing', shapeless: [BAL_I.BATTLE_AXE_DIAMOND, I.NETHERITE_INGOT], out: [BAL_I.BATTLE_AXE_NETHERITE, 1], upgrade: [BAL_I.BATTLE_AXE_DIAMOND, BAL_I.BATTLE_AXE_NETHERITE] },
];
