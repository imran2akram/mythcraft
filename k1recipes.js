// Recipes for the K1 building blocks (added to the list in recipes.js).
// G glass, I iron ingot, P planks, R redstone, S stone bricks, C cobblestone, W wool, T trapdoor, K stick.
import { B } from './blocks.js';
import { I } from './items.js';
import { K1_B, K1_I, PANE_IDS } from './k1blocks.js';
import { BUILD_SETS } from './buildblocks.js';

const out = [];
const add = r => out.push(r);

add({ station: 'crafting', pattern: ['GG', 'GG', 'GG'], key: { G: B.GLASS }, out: [K1_B.GLASS_DOOR, 2] });
add({ station: 'crafting', pattern: ['II', 'GI', 'II'], key: { I: I.IRON_INGOT, G: B.GLASS }, out: [K1_B.SLIDING_DOOR, 1] });
add({ station: 'crafting', pattern: ['III', 'IPI', 'III'], key: { I: I.IRON_INGOT, P: B.PISTON }, out: [K1_B.ELEVATOR, 2] });
add({ station: 'crafting', pattern: ['..I', '.II', 'III'], key: { I: I.IRON_INGOT }, out: [K1_B.ESCALATOR, 4] });
add({ station: 'crafting', pattern: ['PPP', 'IRI'], key: { P: B.PLANKS, I: I.IRON_INGOT, R: I.REDSTONE }, out: [K1_B.MOVING_PLATFORM, 1] });
add({ station: 'crafting', pattern: ['III', 'RRR'], key: { I: I.IRON_INGOT, R: I.REDSTONE }, out: [K1_B.CONVEYOR, 4] });
add({ station: 'crafting', pattern: ['PPP', 'PRP', 'PPP'], key: { P: B.PLANKS, R: I.REDSTONE }, out: [K1_B.BRIDGE_STARTER, 1] });
add({ station: 'crafting', pattern: ['.B.', 'SSS'], key: { B: I.WATER_BUCKET, S: B.STONE_BRICKS }, out: [K1_B.FOUNTAIN, 1] });
add({ station: 'crafting', pattern: ['I', 'K'], key: { I: I.IRON_INGOT, K: I.STICK }, out: [K1_I.CHISEL, 1] });
add({ station: 'crafting', pattern: ['WW', 'WW'], key: { W: B.WOOL }, out: [K1_I.WALLPAPER_ROLL, 1] });
add({ station: 'crafting', pattern: ['C', 'R'], key: { C: B.COBBLE, R: I.REDSTONE }, out: [K1_B.LIGHT_SWITCH, 2] });
add({ station: 'crafting', pattern: ['.G.', 'GRG', '.G.'], key: { G: B.GLASS, R: I.REDSTONE }, out: [K1_B.ROOM_LAMP, 2] });
add({ station: 'crafting', pattern: ['III', '.R.'], key: { I: I.IRON_INGOT, R: I.REDSTONE }, out: [K1_B.CEILING_FAN, 1] });
add({ station: 'crafting', pattern: ['SSS', 'SCS', 'SSS'], key: { S: B.STONE_BRICKS, C: I.COAL }, out: [K1_B.FIREPLACE, 1] });
add({ station: 'crafting', pattern: ['B', 'P', 'B'], key: { B: B.BED, P: B.PLANKS }, out: [K1_B.BUNK_BED, 1] });
add({ station: 'crafting', pattern: ['SS', 'SD'], key: { S: B.STONE_BRICKS, D: B.GLASS }, out: [K1_B.POOL_TILE, 4] });
add({ station: 'crafting', pattern: ['P.P', 'PWP', 'PPP'], key: { P: B.PLANKS, W: I.WATER_BUCKET }, out: [K1_B.HOT_TUB, 1] });
add({ station: 'crafting', pattern: ['..P', '.PP', 'PPP'], key: { P: B.PLANKS }, out: [K1_B.SLIDE, 4] });
add({ station: 'crafting', shapeless: [B.BOOKSHELF, I.REDSTONE], out: [K1_B.SECRET_SHELF, 1] });
add({ station: 'crafting', shapeless: [B.TRAPDOOR, B.PLANKS, B.PLANKS, B.PLANKS], out: [K1_B.TRAPDOOR_FLOOR, 1] });
BUILD_SETS.stained.forEach((glass, i) => add({ station: 'crafting', pattern: ['GGG', 'GGG'], key: { G: glass }, out: [PANE_IDS[i], 16] }));

export const K1_RECIPES = out;
