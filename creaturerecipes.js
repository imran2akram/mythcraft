// Recipes for the creatures feature (added to the list in recipes.js).
import { B } from './blocks.js';
import { I } from './items.js';

export const CREATURE_RECIPES = [
  // Bucket: 3 iron ingots in a V
  { station: 'crafting', pattern: ['I.I', '.I.'], key: { I: I.IRON_INGOT }, out: [I.BUCKET, 1] },
  // (the Glass Bottle recipe is in fightrecipes.js: one bottle for potions and honey)
  // Beehive: planks around 3 honeycomb
  { station: 'crafting', pattern: ['PPP', 'HHH', 'PPP'], key: { P: B.PLANKS, H: I.HONEYCOMB }, out: [B.BEEHIVE, 1] },
];
