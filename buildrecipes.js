// Recipes for the building blocks (added to the list in recipes.js). Dyes come from things you can find:
// coal, redstone, flowers, cactus, snow, crystals, and mixing two dyes.
import { B } from './blocks.js';
import { I } from './items.js';
import { COLORS16, MATERIALS, BUILD_SETS, DYE_IDS } from './buildblocks.js';

const idx = key => COLORS16.findIndex(c => c.key === key);
const dye = key => DYE_IDS[idx(key)];
const out = [];
const add = r => out.push(r);

// ---- dyes: one plant or ore each, then mixes (2 dyes make 2) ----
const SOURCES = { BLACK: I.COAL, RED: I.REDSTONE, YELLOW: B.FLOWER_YELLOW, PINK: B.FLOWER_PINK, GREEN: B.CACTUS, BLUE: I.CRYSTAL,
  WHITE: B.SNOW, ORANGE: B.TORCHFLOWER, CYAN: B.PITCHER_PLANT };
for (const [key, src] of Object.entries(SOURCES)) add({ station: 'hand', shapeless: [src], out: [dye(key), 1] });
const MIXES = { PURPLE: ['RED', 'BLUE'], BROWN: ['RED', 'GREEN'], MAGENTA: ['PURPLE', 'PINK'], LIGHT_BLUE: ['BLUE', 'WHITE'],
  LIME: ['GREEN', 'WHITE'], GRAY: ['BLACK', 'WHITE'], LIGHT_GRAY: ['GRAY', 'WHITE'] };
for (const [key, [a, b]] of Object.entries(MIXES)) add({ station: 'hand', shapeless: [dye(a), dye(b)], out: [dye(key), 2] });

// ---- the colours ----
COLORS16.forEach((c, i) => {
  const d = DYE_IDS[i];
  if (i > 0) add({ station: 'hand', shapeless: [B.WOOL, d], out: [BUILD_SETS.wool[i], 1] });
  add({ station: 'crafting', pattern: ['WW'], key: { W: BUILD_SETS.wool[i] }, out: [BUILD_SETS.carpet[i], 3] });
  add({ station: 'crafting', shapeless: [B.SAND, B.SAND, B.SAND, B.SAND, B.GRAVEL, B.GRAVEL, B.GRAVEL, B.GRAVEL, d], out: [BUILD_SETS.powder[i], 8] });
  add({ station: 'crafting', pattern: ['GGG', 'GDG', 'GGG'], key: { G: B.GLASS, D: d }, out: [BUILD_SETS.stained[i], 8] });
  add({ station: 'crafting', pattern: ['SSS', 'SDS', 'SSS'], key: { S: B.SANDSTONE, D: d }, out: [BUILD_SETS.glazed[i], 8] });
  add({ station: 'crafting', shapeless: [B.GLOWSTONE, d], out: [BUILD_SETS.light[i], 1] });
});
// (concrete powder becomes concrete in water: see buildlogic.js)

// ---- stairs and slabs ----
for (const [key] of MATERIALS) {
  add({ station: 'crafting', pattern: ['P..', 'PP.', 'PPP'], key: { P: B[key] }, out: [B[`STAIRS_${key}`], 4] });
  add({ station: 'crafting', pattern: ['PPP'], key: { P: B[key] }, out: [B[`SLAB_${key}`], 6] });
}

// ---- stone-like blocks ----
add({ station: 'crafting', pattern: ['QQ', 'QQ'], key: { Q: I.QUARTZ }, out: [B.QUARTZ_BLOCK, 1] });
add({ station: 'crafting', pattern: ['Q', 'Q'], key: { Q: B.QUARTZ_BLOCK }, out: [B.QUARTZ_PILLAR, 2] });
add({ station: 'crafting', pattern: ['DD', 'DD'], key: { D: B.DIRT }, out: [B.MUD_BRICKS, 4] });
add({ station: 'crafting', shapeless: [B.STONE, B.GRAVEL], out: [B.TUFF, 2] });
add({ station: 'crafting', pattern: ['TT', 'TT'], key: { T: B.TUFF }, out: [B.TUFF_BRICKS, 4] });
add({ station: 'crafting', pattern: ['SS', 'SS'], key: { S: B.SAND }, out: [B.SANDSTONE, 1] });

// ---- wood and glass things ----
add({ station: 'crafting', pattern: ['PSP', 'PSP'], key: { P: B.PLANKS, S: I.STICK }, out: [B.FENCE, 3] });
add({ station: 'crafting', pattern: ['SPS', 'SPS'], key: { P: B.PLANKS, S: I.STICK }, out: [B.FENCE_GATE, 1] });
add({ station: 'crafting', pattern: ['PP', 'PP', 'PP'], key: { P: B.PLANKS }, out: [B.DOOR, 3] });
add({ station: 'crafting', pattern: ['PPP', 'PPP'], key: { P: B.PLANKS }, out: [B.TRAPDOOR, 2] });
add({ station: 'crafting', pattern: ['GGG', 'GGG'], key: { G: B.GLASS }, out: [B.GLASS_PANE, 16] });

// ---- light and decorations ----
add({ station: 'crafting', pattern: ['C', 'S'], key: { C: I.COAL, S: I.STICK }, out: [B.TORCH, 4] });
add({ station: 'crafting', pattern: ['III', 'ITI', 'III'], key: { I: I.IRON_INGOT, T: B.TORCH }, out: [B.LANTERN, 1] });
add({ station: 'crafting', pattern: ['.S.', 'SCS', 'WWW'], key: { S: I.STICK, C: I.COAL, W: B.WOOD }, out: [B.CAMPFIRE, 1] });
add({ station: 'crafting', pattern: ['I', 'I', 'I'], key: { I: I.IRON_INGOT }, out: [B.CHAIN, 2] });
add({ station: 'crafting', pattern: ['S', 'H'], key: { S: I.STRING, H: I.HONEYCOMB }, out: [B.CANDLE, 1] });
add({ station: 'crafting', pattern: ['B.B', '.B.'], key: { B: B.COBBLE }, out: [B.FLOWER_POT, 1] });
add({ station: 'crafting', pattern: ['.R.', 'RGR', '.R.'], key: { R: I.REDSTONE, G: B.GLOWSTONE }, out: [B.REDSTONE_LAMP, 1] });
add({ station: 'crafting', pattern: ['.C.', 'CGC', '.R.'], key: { C: I.COPPER_INGOT, G: B.GLOWSTONE, R: I.REDSTONE }, out: [B.COPPER_BULB, 1] });

export const BUILD_RECIPES = out;
