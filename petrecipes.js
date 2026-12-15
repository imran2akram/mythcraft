// Recipes for rides and pets (added to the list in recipes.js).
import { B } from './blocks.js';
import { I } from './items.js';

export const PET_RECIPES = [
  // Saddle: 3 leather and 2 iron
  { station: 'crafting', pattern: ['LLL', 'I.I'], key: { L: I.LEATHER, I: I.IRON_INGOT }, out: [I.SADDLE, 1] },
  // Boat: 5 planks in a U
  { station: 'crafting', pattern: ['P.P', 'PPP'], key: { P: B.PLANKS }, out: [I.BOAT, 1] },
  // Magic Carpet: planks and a diamond (the "crystal")
  { station: 'crafting', pattern: ['PPP', '.D.'], key: { P: B.PLANKS, D: I.DIAMOND }, out: [I.MAGIC_CARPET, 1] },
  // Robot Miner: iron and redstone
  { station: 'crafting', pattern: ['IRI', 'III'], key: { I: I.IRON_INGOT, R: I.REDSTONE }, out: [I.ROBOT_MINER, 1] },
  // Robot Dog: iron, redstone and a bone
  { station: 'crafting', pattern: ['III', 'IRB'], key: { I: I.IRON_INGOT, R: I.REDSTONE, B: I.BONE }, out: [I.ROBOT_DOG, 1] },
  // 4 scutes make Wolf Armor
  { station: 'hand', pattern: ['SS', 'SS'], key: { S: I.SCUTE }, out: [I.WOLF_ARMOR, 1] },
  // Golden Apple: an apple and a diamond 
  { station: 'hand', shapeless: [I.APPLE, I.DIAMOND], out: [I.GOLDEN_APPLE, 1] },
];
