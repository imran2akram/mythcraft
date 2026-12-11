// Recipe for the Material Forge (added to the list in recipes.js): 3 iron ingots and a Crafting Table.
import { B } from './blocks.js';
import { I } from './items.js';
import { FORGE_B } from './forgeblocks.js';

export const FORGE_RECIPES = [
  { station: 'crafting', pattern: ['III', '.C.'], key: { I: I.IRON_INGOT, C: B.CRAFTING }, out: [FORGE_B.MATERIAL_FORGE, 1] },
];
