// Recipes for the K10 social blocks (added to the list in recipes.js).
// I iron ingot, G gold ingot, P planks, C chest, W wool, S stone bricks, B bookshelf / banner, K stick, M marble, A coal.
import { B } from './blocks.js';
import { I } from './items.js';
import { K10_B, K10_I } from './k10blocks.js';

const out = [];
const add = r => out.push({ station: 'crafting', ...r });

add({ pattern: ['III', 'PCP'], key: { I: I.IRON_INGOT, P: B.PLANKS, C: B.CHEST }, out: [K10_B.MAILBOX, 1] });
add({ pattern: ['WWW', 'PPP', 'P.P'], key: { W: B.WOOL, P: B.PLANKS }, out: [K10_B.SHOP_COUNTER, 1] });
add({ pattern: ['III', 'IGI', 'III'], key: { I: I.IRON_INGOT, G: I.GOLD_INGOT }, out: [K10_B.BANK, 1] });
add({ pattern: ['SSS', 'BGB', 'SSS'], key: { S: B.STONE_BRICKS, B: B.BOOKSHELF, G: B.GOLD_BLOCK }, out: [K10_B.TOWN_HALL, 1] });
add({ shapeless: [B.SIGN, I.GOLD_INGOT, B.DIRT], out: [K10_B.LAND_CLAIM, 1] });
add({ pattern: ['SBS', 'SGS', 'SSS'], key: { S: B.STONE_BRICKS, B: B.BANNER, G: B.GOLD_BLOCK }, out: [K10_B.GUILD_HALL, 1] });
add({ pattern: ['MMM', '.M.', 'MMM'], key: { M: B.MARBLE }, out: [K10_B.MUSEUM_PLINTH, 1] });
add({ pattern: ['.K.', 'WAW', '.K.'], key: { K: I.STICK, W: B.WOOL, A: I.COAL }, out: [K10_B.PAPER_LANTERN, 2] });
add({ shapeless: [I.WHEAT, I.WHEAT, I.COAL], out: [K10_I.NEWSPAPER, 1] });
add({ shapeless: [B.WOOL, B.WOOL, I.GOLD_INGOT], out: [K10_I.PARTY_HAT, 1] });

export const K10_RECIPES = out;
