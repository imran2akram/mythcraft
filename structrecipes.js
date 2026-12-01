// Recipes for the structures (added to the list in recipes.js): iron and emerald blocks for building golems and
// storing emeralds, a carved pumpkin for a golem's head, prismarine bricks and a golden carrot.
import { B } from './blocks.js';
import { I } from './items.js';

export const STRUCT_RECIPES = [
  { station: 'crafting', pattern: ['III', 'III', 'III'], key: { I: I.IRON_INGOT }, out: [B.IRON_BLOCK, 1] },
  { station: 'crafting', shapeless: [B.IRON_BLOCK], out: [I.IRON_INGOT, 9] },
  { station: 'crafting', pattern: ['EEE', 'EEE', 'EEE'], key: { E: I.EMERALD }, out: [B.EMERALD_BLOCK, 1] },
  { station: 'crafting', shapeless: [B.EMERALD_BLOCK], out: [I.EMERALD, 9] },
  { station: 'hand', shapeless: [B.PUMPKIN], out: [B.CARVED_PUMPKIN, 1] },               // carve a face
  { station: 'hand', pattern: ['SS', 'SS'], key: { S: I.PRISMARINE_SHARD }, out: [B.PRISM_BRICKS, 1] },
  { station: 'hand', shapeless: [I.GOLD_INGOT, I.CARROT], out: [I.GOLDEN_CARROT, 1] },
];
