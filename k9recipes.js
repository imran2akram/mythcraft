// Recipes for K9 Games and fun (added to the list in recipes.js; the Recipe Book shows them too).
// L leather, S stick, I iron ingot, P planks, W wool, T string, B book, R redstone, G glass, C coal, D dye.
import { B } from './blocks.js';
import { I } from './items.js';
import { K9_B, K9_I } from './k9blocks.js';

const out = [];
const add = r => out.push({ station: 'crafting', ...r });

add({ pattern: ['LLL', 'SIS'], key: { L: I.LEATHER, S: I.STICK, I: I.IRON_INGOT }, out: [K9_I.SPORTS_KIT, 1] });
add({ pattern: ['LL', 'LL'], key: { L: I.LEATHER }, out: [K9_I.SPORTS_BALL, 1] });
add({ pattern: ['..I', '.S.', 'S..'], key: { I: I.IRON_INGOT, S: I.STICK }, out: [K9_I.GOLF_CLUB, 1] });
add({ pattern: ['SSS', 'PPP', 'I.I'], key: { S: I.STICK, P: B.PLANKS, I: I.IRON_INGOT }, out: [K9_I.SLED, 1] });
add({ pattern: ['I.I', 'I.I', 'S.S'], key: { I: I.IRON_INGOT, S: I.STICK }, out: [K9_I.SKIS, 1] });
add({ pattern: ['.W.', 'WSW', '.T.'], key: { W: B.WOOL, S: I.STICK, T: I.STRING }, out: [K9_I.KITE, 1] });
add({ shapeless: [I.BOOK], out: [K9_I.PAPER_PLANE, 4] });
add({ shapeless: [B.GLASS, I.REDSTONE, I.DYE_RED], out: [K9_B.DANCE_RED, 4] });
add({ shapeless: [B.GLASS, I.REDSTONE, I.DYE_BLUE], out: [K9_B.DANCE_BLUE, 4] });
add({ shapeless: [B.GLASS, I.REDSTONE, I.DYE_LIME], out: [K9_B.DANCE_GREEN, 4] });
add({ shapeless: [B.GLASS, I.REDSTONE, I.DYE_YELLOW], out: [K9_B.DANCE_YELLOW, 4] });
add({ pattern: ['RBR', 'PPP'], key: { R: I.REDSTONE, B: I.BOOK, P: B.PLANKS }, out: [K9_B.KARAOKE_STAGE, 1] });
add({ pattern: ['GBG', 'PPP'], key: { G: I.GOLD_INGOT, B: I.BOOK, P: B.PLANKS }, out: [K9_B.TALENT_STAGE, 1] });
add({ pattern: ['CS', 'SC'], key: { C: I.COAL, S: B.STONE }, out: [K9_B.TRACK_TILE, 4] });
add({ shapeless: [K9_B.TRACK_TILE, I.REDSTONE, I.GOLD_INGOT], out: [K9_B.BOOST_PAD, 2] });
add({ pattern: ['T.T', '.T.', 'T.T'], key: { T: I.STRING }, out: [K9_B.GOAL_NET, 4] });
add({ shapeless: [B.GRASS, I.DYE_LIME], out: [K9_B.TURF, 2] });
add({ shapeless: [B.PLANKS, I.DYE_YELLOW], out: [K9_B.COURT_WOOD, 2] });
add({ shapeless: [B.PLANKS, I.DYE_BLUE], out: [K9_B.COURT_BLUE, 2] });
add({ shapeless: [B.PLANKS, B.WOOL], out: [K9_B.LANE, 2] });
add({ pattern: ['III', 'I.I', 'S.S'], key: { I: I.IRON_INGOT, S: I.STICK }, out: [K9_B.HOOP, 2] });

export const K9_RECIPES = out;
