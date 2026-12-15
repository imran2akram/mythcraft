// Recipes for Mythic Companions (added to the list in recipes.js).
//   Myth Treat: a Golden Apple (apple + diamond) and a Magic Crystal make 2.
//   Golden Offering: a Gold Block, a Diamond and a Magic Crystal.
//   Hero's Banner: a stick, a piece of leather and a gold ingot.
import { B } from './blocks.js';
import { I } from './items.js';

export const COMPANION_RECIPES = [
  { station: 'hand', shapeless: [I.GOLDEN_APPLE, I.CRYSTAL], out: [I.MYTH_TREAT, 2] },
  { station: 'crafting', shapeless: [B.GOLD_BLOCK, I.DIAMOND, I.CRYSTAL], out: [I.GOLDEN_OFFERING, 1] },
  { station: 'hand', shapeless: [I.STICK, I.LEATHER, I.GOLD_INGOT], out: [I.HERO_BANNER, 1] },
];
