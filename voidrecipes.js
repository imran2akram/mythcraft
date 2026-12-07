// Recipes for the Void: 1 Void Block makes 64 (on purpose: it is the only way to get more), Void and Nightmare Armour,
// the Echo Shard and the Void Compass. Plain data, same shapes as recipes.js.
import { B } from './blocks.js';
import { I } from './items.js';
import { TI } from './toolitems.js';

const SETS = [
  [B.VOID_BLOCK, [I.VOID_HELMET, I.VOID_CHESTPLATE, I.VOID_LEGGINGS, I.VOID_BOOTS]],
  [B.MAGMA_BLOCK, [I.NIGHTMARE_HELMET, I.NIGHTMARE_CHESTPLATE, I.NIGHTMARE_LEGGINGS, I.NIGHTMARE_BOOTS]],
];
const SHAPES = [['MMM', 'M.M'], ['M.M', 'MMM', 'MMM'], ['MMM', 'M.M', 'M.M'], ['M.M', 'M.M']];     // helmet, chestplate, leggings, boots

export const VOID_RECIPES = [
  { station: 'hand', shapeless: [B.VOID_BLOCK], out: [B.VOID_BLOCK, 64] },        // 1 -> 64: the stack limit is 64, and a craft that does not fit is refused (main.js takeOutput, recipebook.js craftOnce)
  { station: 'hand', shapeless: [B.SCULK, I.AMETHYST_SHARD], out: [I.ECHO_SHARD, 1] },
  { station: 'hand', shapeless: [I.ECHO_SHARD, TI.RECOVERY_COMPASS, TI.COMPASS], out: [I.VOID_COMPASS, 1] },
];
for (const [mat, pieces] of SETS) {
  pieces.forEach((out, i) => VOID_RECIPES.push({ station: 'crafting', pattern: SHAPES[i], key: { M: mat }, out: [out, 1] }));
}
