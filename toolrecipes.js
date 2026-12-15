// Recipes for the tools and workstations feature (added to the list in recipes.js).
import { B } from './blocks.js';
import { I } from './items.js';
import { TI } from './toolitems.js';

const c = (pattern, key, out, n = 1) => ({ station: 'crafting', pattern, key, out: [out, n] });

export const TOOL_RECIPES2 = [
  c(['.I.', 'IRI', '.I.'], { I: I.IRON_INGOT, R: I.REDSTONE }, TI.COMPASS),
  c(['.G.', 'GRG', '.G.'], { G: I.GOLD_INGOT, R: I.REDSTONE }, TI.CLOCK),
  c(['A', 'C', 'C'], { A: I.AMETHYST_SHARD, C: I.COPPER_INGOT }, TI.SPYGLASS),
  c(['SS.', 'SL.', '..S'], { S: I.STRING, L: I.SLIMEBALL }, TI.LEAD, 2),
  { station: 'crafting', shapeless: [I.IRON_INGOT, I.STRING, I.STICK], out: [TI.NAME_TAG, 1] },
  { station: 'hand', pattern: ['.I', 'I.'], key: { I: I.IRON_INGOT }, out: [TI.SHEARS, 1] },
  c(['SIS', 'TFT', '.S.'], { S: I.STICK, I: I.IRON_INGOT, T: I.STRING, F: I.FLINT }, TI.CROSSBOW),
  c(['.H.', '.R.', '.R.'], { H: B.IRON_BLOCK, R: I.BLAZE_ROD }, TI.MACE),
  c(['F', 'C', 'S'], { F: I.FEATHER, C: I.COPPER_INGOT, S: I.STICK }, TI.BRUSH),
  c(['III', 'I.I'], { I: I.IRON_INGOT }, TI.GOAT_HORN),
  c(['AAA', 'ACA', 'AAA'], { A: I.AMETHYST_SHARD, C: TI.COMPASS }, TI.RECOVERY_COMPASS),
  { station: 'hand', pattern: ['S', 'L'], key: { S: I.STRING, L: I.LEATHER }, out: [TI.BUNDLE, 1] },
  // Music discs: a ring of coal around something shiny
  c(['.C.', 'CXC', '.C.'], { C: I.COAL, X: I.REDSTONE }, TI.DISC_MEADOW),
  c(['.C.', 'CXC', '.C.'], { C: I.COAL, X: I.QUARTZ }, TI.DISC_CAVE),
  c(['.C.', 'CXC', '.C.'], { C: I.COAL, X: I.AMETHYST_SHARD }, TI.DISC_STARS),
  c(['.C.', 'CXC', '.C.'], { C: I.COAL, X: I.GOLD_INGOT }, TI.DISC_DANCE),
  // Workstations
  c(['PPP', 'PDP', 'PPP'], { P: B.PLANKS, D: I.DIAMOND }, B.JUKEBOX),
  c(['III', '.I.', 'III'], { I: I.IRON_INGOT }, B.ANVIL),
  c(['SCS', 'P.P'], { S: I.STICK, C: B.COBBLE, P: B.PLANKS }, B.GRINDSTONE),
  c(['.W.', 'WFW', '.W.'], { W: B.WOOD, F: B.FURNACE }, B.SMOKER),
  c(['III', 'IFI', 'SSS'], { I: I.IRON_INGOT, F: B.FURNACE, S: B.STONE }, B.BLAST_FURNACE),
  c(['.I.', 'SSS'], { I: I.IRON_INGOT, S: B.STONE }, B.STONECUTTER),
  c(['SS', 'PP'], { S: I.STRING, P: B.PLANKS }, B.LOOM),
  c(['PPP', '.B.', '.P.'], { P: B.PLANKS, B: B.BOOKSHELF }, B.LECTERN),
  c(['OOO', 'OEO', 'OOO'], { O: B.OBSIDIAN, E: I.EYE_OF_ENDER }, B.ENDER_CHEST),
  // Stonecutter (one block in, one block out)
  { station: 'stonecutter', pattern: ['S'], key: { S: B.STONE }, out: [B.STONE_BRICKS, 1] },
  { station: 'stonecutter', pattern: ['S'], key: { S: B.COBBLE }, out: [B.STONE_BRICKS, 1] },
  { station: 'stonecutter', pattern: ['S'], key: { S: B.DEEPSLATE }, out: [B.DEEPSLATE_BRICKS, 1] },
  { station: 'stonecutter', pattern: ['S'], key: { S: B.COBBLED_DEEPSLATE }, out: [B.DEEPSLATE_TILES, 1] },
  { station: 'stonecutter', pattern: ['S'], key: { S: B.SANDSTONE }, out: [B.HIEROGLYPH, 1] },
  { station: 'stonecutter', pattern: ['S'], key: { S: B.END_STONE }, out: [B.END_STONE_BRICKS, 1] },
  { station: 'stonecutter', pattern: ['S'], key: { S: B.MARBLE }, out: [B.STONE_BRICKS, 1] },
  // Loom: banners from wool (two wool give a banner; the banner's colour and pattern are changed with dyes later)
  { station: 'loom', pattern: ['W', 'W'], key: { W: B.WOOL }, out: [B.BANNER, 1] },
  { station: 'loom', pattern: ['WW', 'WW'], key: { W: B.WOOL }, out: [B.BANNER, 3] },
];
