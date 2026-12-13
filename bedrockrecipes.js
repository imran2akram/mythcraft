// Recipes for the Bedrock Dimension: the Bedrock Portal Frame (obsidian and a Netherite Ingot), Bedrock Armour and the Bedrock Blade (from Bedrock Shards).
// Plain data, same shapes as recipes.js.
import { B } from './blocks.js';
import { I } from './items.js';
import { TI } from './toolitems.js';

const SHAPES = [['SSS', 'S.S'], ['S.S', 'SSS', 'SSS'], ['SSS', 'S.S', 'S.S'], ['S.S', 'S.S']];     // helmet, chestplate, leggings, boots
const PIECES = [I.BEDROCK_HELMET, I.BEDROCK_CHESTPLATE, I.BEDROCK_LEGGINGS, I.BEDROCK_BOOTS];

export const BEDROCK_RECIPES = [
  { station: 'crafting', pattern: ['OOO', 'ONO', 'OOO'], key: { O: B.OBSIDIAN, N: I.NETHERITE_INGOT }, out: [B.BEDROCK_FRAME, 4] },      // 3 crafts make a portal (10 frames)
  { station: 'crafting', pattern: ['SSS', 'SCS', 'SSS'], key: { S: I.TIME_SHARD, C: TI.CLOCK }, out: [I.TIME_MACHINE, 1] },      // 8 Time Shards around a Clock
  { station: 'crafting', pattern: ['S', 'S', 'T'], key: { S: I.BEDROCK_SHARD, T: I.STICK }, out: [I.BEDROCK_SWORD, 1] },
];
PIECES.forEach((out, i) => BEDROCK_RECIPES.push({ station: 'crafting', pattern: SHAPES[i], key: { S: I.BEDROCK_SHARD }, out: [out, 1] }));
