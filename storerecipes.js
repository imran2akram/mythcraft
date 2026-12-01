// Recipes of the Coin Store update (added to the list in recipes.js).
// Furniture and vehicles are part of the normal game. Recipes with a `mod` only work while that store mod is on.
import { B } from './blocks.js';
import { I } from './items.js';
import { PACK } from './modlist.js';

const P = B.PLANKS, S = I.STICK, G = B.GLASS, IR = I.IRON_INGOT, R = I.REDSTONE;
const c = (pattern, key, out, n = 1, mod) => ({ station: 'crafting', pattern, key, out: [out, n], ...(mod ? { mod } : {}) });
const h = (shapeless, out, n = 1, mod) => ({ station: 'hand', shapeless, out: [out, n], ...(mod ? { mod } : {}) });

// A car: the paint is in the top middle (redstone red, diamond blue, emerald green, gold yellow).
const car = (paint, out) => c(['.C.', 'GIG', 'IRI'], { C: paint, G, I: IR, R }, out);

export const STORE_RECIPES = [
  // ---- furniture (normal game) ----
  c(['P.', 'PP', 'S.'], { P, S }, B.CHAIR, 2),
  c(['PPP', 'S.S', 'S.S'], { P, S }, B.TABLE),
  c(['W..', 'WWW', 'PPP'], { W: B.WOOL, P }, B.SOFA),
  h([B.SOFA, I.AMETHYST_SHARD], B.SOFA_BLUE),
  c(['G', 'C', 'S'], { G, C: I.COAL, S }, B.LAMP),
  c(['PPP', '...', 'PPP'], { P }, B.SHELF, 2),
  c(['PPP', 'PCP', 'PIP'], { P, C: B.CHEST, I: IR }, B.WARDROBE),
  c(['III', 'GRG', 'III'], { I: IR, G, R }, B.TV),
  // natural materials
  c(['W.', 'WW', 'W.'], { W: B.WOOD }, B.LOG_CHAIR, 2),
  c(['CCC', '.C.', '.C.'], { C: B.COBBLE }, B.STONE_TABLE),
  c(['MMM', '.S.'], { M: B.MUSH_RED, S }, B.MUSHROOM_STOOL, 2),
  c(['TPT'], { T: I.SCUTE, P: I.PEARL }, B.SHELL_LAMP),
  c(['B.', 'BB', 'B.'], { B: B.BAMBOO }, B.BAMBOO_CHAIR, 2),
  c(['BBB', 'B.B'], { B: B.BAMBOO }, B.BAMBOO_TABLE),
  c(['F.Y', '.G.'], { F: B.FLOWER_PINK, Y: B.FLOWER_YELLOW, G }, B.FLOWER_VASE),
  { station: 'hand', pattern: ['LL', 'LL'], key: { L: B.LEAVES }, out: [B.LEAF_BUSH, 1] },

  // ---- vehicles (normal game) ----
  car(R, I.CAR_RED), car(I.DIAMOND, I.CAR_BLUE), car(I.EMERALD, I.CAR_GREEN), car(I.GOLD_INGOT, I.CAR_YELLOW),
  c(['PPP', 'GGG', 'IRI'], { P, G, I: IR, R }, I.BUS),
  c(['G..', 'PPP', 'IRI'], { P, G, I: IR, R }, I.TRUCK),
  c(['.G.', 'III', 'IRI'], { G, I: IR, R }, I.TRACTOR),
  c(['.I.', 'IRI', 'I.I'], { I: IR, R }, I.MOTORBIKE),
  c(['III', 'IGI', 'IRI'], { G, I: IR, R }, I.TRAIN),
  c(['.I.', 'III', 'GRG'], { G, I: IR, R }, I.PLANE),
  c(['III', '.I.', 'GRG'], { G, I: IR, R }, I.HELICOPTER),

  // ---- Mega Tools ----
  c(['DDD', 'DSD', '.S.'], { D: I.DIAMOND, S }, I.MEGA_HAMMER, 1, PACK.MEGA_TOOLS),
  c(['IDI', '.S.', '.S.'], { D: I.DIAMOND, I: IR, S }, I.EXCAVATOR, 1, PACK.MEGA_TOOLS),
  // ---- More Ores: gem tools ----
  ...[['RUBY', 'RUBY'], ['SAPPHIRE', 'SAPPHIRE'], ['TOPAZ', 'TOPAZ']].flatMap(([name]) => [
    c(['MMM', '.S.', '.S.'], { M: I[name], S }, I[`${name}_PICKAXE`], 1, PACK.MORE_ORES),
    c(['M', 'M', 'S'], { M: I[name], S }, I[`${name}_SWORD`], 1, PACK.MORE_ORES),
  ]),
  // ---- Backpacks ----
  c(['LSL', 'LCL', 'LLL'], { L: I.LEATHER, S: I.STRING, C: B.CHEST }, I.BACKPACK, 1, PACK.BACKPACKS),
  // ---- Teleport Stones ----
  c(['CPC', 'POP', 'CPC'], { C: B.COBBLE, P: I.ENDER_PEARL, O: B.OBSIDIAN }, B.TELEPORT_STONE, 2, PACK.TELEPORT_STONES),
  // ---- Cooking Plus ----
  c(['CPC', 'BBB'], { C: I.CARROT, P: I.COOKED_PORK, B: I.BREAD }, I.PIZZA, 1, PACK.COOKING_PLUS),
  h([I.CARROT, I.POTATO, I.COOKED_BEEF], I.HEARTY_STEW, 1, PACK.COOKING_PLUS),
  h([I.APPLE, I.WHEAT, I.WHEAT], I.APPLE_PIE, 1, PACK.COOKING_PLUS),
  h([I.WHEAT, I.WHEAT, I.HONEYCOMB], I.HONEY_COOKIE, 4, PACK.COOKING_PLUS),
  // ---- Magic Pack ----
  c(['EC', '.S', '.S'], { E: I.GOLD_INGOT, C: I.CRYSTAL, S }, I.LIGHTNING_WAND, 1, PACK.MAGIC_PACK),
  c(['EC', '.S', '.S'], { E: I.FEATHER, C: I.CRYSTAL, S }, I.LEAP_WAND, 1, PACK.MAGIC_PACK),
  c(['EC', '.S', '.S'], { E: I.BLAZE_POWDER, C: I.DIAMOND, S }, I.SUN_WAND, 1, PACK.MAGIC_PACK),
  // ---- Pet Pack ----
  h([I.BONE, I.WHEAT, I.COOKED_BEEF], I.PET_TREAT, 3, PACK.PET_PACK),
  c(['I.', 'IB'], { I: IR, B: I.BONE }, I.PET_WHISTLE, 1, PACK.PET_PACK),
  // ---- Biome Pack ----
  h([I.WHEAT_SEEDS, I.HONEYCOMB], I.CANDY_SEED, 2, PACK.BIOME_PACK),
  h([I.WHEAT_SEEDS, I.AMETHYST_SHARD], I.CRYSTAL_SEED, 2, PACK.BIOME_PACK),
  h([I.WHEAT_SEEDS, I.SNOWBALL], I.FROST_SEED, 2, PACK.BIOME_PACK),
  // ---- Tech Pack ----
  c(['GGG', 'RRR', 'III'], { G, R, I: IR }, B.SOLAR_PANEL, 1, PACK.TECH_PACK),
  c(['.I.', 'IRI', 'IRI'], { R, I: IR }, B.BATTERY, 1, PACK.TECH_PACK),
  c(['III', 'IFI', 'IRI'], { F: B.FURNACE, R, I: IR }, B.ELECTRIC_FURNACE, 1, PACK.TECH_PACK),
];
