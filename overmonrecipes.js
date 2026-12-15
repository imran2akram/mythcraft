// Recipes for Overmon (added to the list in recipes.js): Catch Orbs from iron and a Magic Crystal or an Amethyst Shard.
import { I } from './items.js';

export const OVERMON_RECIPES = [
  { station: 'crafting', pattern: ['I.I', '.C.', 'I.I'], key: { I: I.IRON_INGOT, C: I.CRYSTAL }, out: [I.CATCH_ORB, 2] },
  { station: 'crafting', pattern: ['I.I', '.A.', 'I.I'], key: { I: I.IRON_INGOT, A: I.AMETHYST_SHARD }, out: [I.CATCH_ORB, 2] },
];
