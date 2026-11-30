// Recipes for the Legends update (added to the list in recipes.js).
import { B } from './blocks.js';
import { I } from './items.js';

export const LEGEND_RECIPES = [
  // Moon Portal Frame: 6 iron, 2 Amethyst Shards (or Magic Crystals) and 1 redstone make 4. A portal needs 10 (3 crafts).
  { station: 'crafting', pattern: ['III', 'ARA', 'III'], key: { I: I.IRON_INGOT, A: I.AMETHYST_SHARD, R: I.REDSTONE }, out: [B.MOON_PORTAL_FRAME, 4] },
  { station: 'crafting', pattern: ['III', 'CRC', 'III'], key: { I: I.IRON_INGOT, C: I.CRYSTAL, R: I.REDSTONE }, out: [B.MOON_PORTAL_FRAME, 4] },
  // Moon Base Panels from Moon Rock, and a Slime Block from 9 Slimeballs.
  { station: 'hand', pattern: ['MM', 'MM'], key: { M: B.MOON_ROCK }, out: [B.MOON_PANEL, 4] },
  { station: 'crafting', pattern: ['SSS', 'SSS', 'SSS'], key: { S: I.SLIMEBALL }, out: [B.SLIME_BLOCK, 1] },
];
