// Recipes for the Mythcraft places update (added to the list in recipes.js): the three dimension portal frames.
// Each makes 4 frames; a portal needs about 10 (3 crafts). Light it with Flint and Steel, like the Moon portal.
import { B } from './blocks.js';
import { I } from './items.js';

export const MYTH_RECIPES = [
  // Upside-down Portal Frame: iron, Ender Pearls and redstone.
  { station: 'crafting', pattern: ['III', 'PRP', 'III'], key: { I: I.IRON_INGOT, P: I.ENDER_PEARL, R: I.REDSTONE }, out: [B.UPSIDE_FRAME, 4] },
  // Dream Portal Frame: gold, quartz and a Magic Crystal.
  { station: 'crafting', pattern: ['GGG', 'QCQ', 'GGG'], key: { G: I.GOLD_INGOT, Q: I.QUARTZ, C: I.CRYSTAL }, out: [B.DREAM_FRAME, 4] },
  // Crystal Portal Frame: iron, Magic Crystals and a diamond.
  { station: 'crafting', pattern: ['III', 'CDC', 'III'], key: { I: I.IRON_INGOT, C: I.CRYSTAL, D: I.DIAMOND }, out: [B.CRYSTAL_FRAME, 4] },
];
