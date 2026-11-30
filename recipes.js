// Crafting recipes. Each recipe belongs to a station:
//   'hand'         the 2x2 grid in your inventory
//   'crafting'     the 3x3 Crafting Table (also takes 'hand' recipes)
//   'cartography'  the Cartography Table
//   'fletching'    the Fletching Table
//   'smithing'     the Smithing Table
// A recipe is either shaped (a pattern, '.' = empty cell) or shapeless (any order).
import { B } from './blocks.js';
import { I } from './items.js';

export const STATION_SIZE = { hand: 2, crafting: 3, cartography: 3, fletching: 3, smithing: 3 };
export const STATION_NAME = {
  hand: 'Inventory', crafting: 'Crafting Table', cartography: 'Cartography Table',
  fletching: 'Fletching Table', smithing: 'Smithing Table',
};
// Which recipe stations each open screen can use.
export const SCREEN_STATIONS = {
  hand: ['hand'],
  crafting: ['hand', 'crafting'],
  cartography: ['cartography'],
  fletching: ['fletching'],
  smithing: ['smithing'],
};
// Which table block opens which screen.
export const TABLE_SCREEN = {
  [B.CRAFTING]: 'crafting',
  [B.CARTOGRAPHY]: 'cartography',
  [B.FLETCHING]: 'fletching',
  [B.SMITHING]: 'smithing',
};
export const FURNITURE = [B.CHEST, B.BED, B.BOOKSHELF, B.BARREL];

const MATERIALS = [B.PLANKS, B.COBBLE, I.IRON_INGOT, I.DIAMOND];        // wood, stone, iron, diamond
const TOOL_SHAPES = {
  pickaxe: ['MMM', '.S.', '.S.'],
  sword: ['M', 'M', 'S'],
  axe: ['MM', 'MS', '.S'],
  shovel: ['M', 'S', 'S'],
};
const TOOL_RECIPES = [];
['pickaxe', 'sword', 'axe', 'shovel'].forEach((kind, k) => {
  MATERIALS.forEach((m, t) => {
    TOOL_RECIPES.push({ station: 'crafting', pattern: TOOL_SHAPES[kind], key: { M: m, S: I.STICK }, out: [110 + k * 4 + t, 1] });
  });
});

export const RECIPES = [
  // 2x2 inventory grid
  { station: 'hand', shapeless: [B.WOOD], out: [B.PLANKS, 4] },
  { station: 'hand', pattern: ['P', 'P'], key: { P: B.PLANKS }, out: [I.STICK, 4] },
  { station: 'hand', pattern: ['PP', 'PP'], key: { P: B.PLANKS }, out: [B.CRAFTING, 1] },
  { station: 'hand', pattern: ['S', 'R'], key: { S: I.STICK, R: I.REDSTONE }, out: [B.LEVER_OFF, 1] },
  { station: 'hand', shapeless: [I.IRON_INGOT, I.FLINT], out: [I.FLINT_STEEL, 1] },
  { station: 'hand', shapeless: [I.BLAZE_ROD], out: [I.BLAZE_POWDER, 2] },
  { station: 'hand', shapeless: [I.ENDER_PEARL, I.BLAZE_POWDER], out: [I.EYE_OF_ENDER, 1] },
  { station: 'hand', pattern: ['CC', 'CC'], key: { C: B.COBBLE }, out: [B.STONE_BRICKS, 4] },

  // 3x3 Crafting Table
  { station: 'crafting', pattern: ['PPP', 'P.P', 'PPP'], key: { P: B.PLANKS }, out: [B.CHEST, 1] },
  { station: 'crafting', pattern: ['PPP', 'SSS'], key: { P: B.PLANKS, S: I.STICK }, out: [B.BED, 1] },
  { station: 'crafting', pattern: ['PPP', 'SSS', 'PPP'], key: { P: B.PLANKS, S: I.STICK }, out: [B.BOOKSHELF, 1] },
  { station: 'crafting', pattern: ['PSP', 'P.P', 'PSP'], key: { P: B.PLANKS, S: I.STICK }, out: [B.BARREL, 1] },
  { station: 'crafting', pattern: ['PPP', 'PSP'], key: { P: B.PLANKS, S: I.STICK }, out: [B.CARTOGRAPHY, 1] },
  { station: 'crafting', pattern: ['PP', 'CC'], key: { P: B.PLANKS, C: I.COAL }, out: [B.FLETCHING, 1] },
  { station: 'crafting', pattern: ['II', 'PP'], key: { I: I.IRON_INGOT, P: B.PLANKS }, out: [B.SMITHING, 1] },
  { station: 'crafting', pattern: ['RIR'], key: { R: I.REDSTONE, I: I.IRON_INGOT }, out: [B.WIRELESS_TX, 1] },
  { station: 'crafting', pattern: ['RRR', 'IPI'], key: { R: I.REDSTONE, I: I.IRON_INGOT, P: B.PLANKS }, out: [B.WIRELESS_RX_OFF, 1] },
  { station: 'crafting', pattern: ['CIC', 'IDI', 'CIC'], key: { C: B.COBBLE, I: I.IRON_INGOT, D: I.DIAMOND }, out: [B.TRIAL_SPAWNER, 1] },
  { station: 'crafting', pattern: ['DID', 'IRI', 'DID'], key: { D: I.DIAMOND, I: I.IRON_INGOT, R: I.REDSTONE }, out: [B.END_ALTAR, 1] },
  { station: 'crafting', pattern: ['CCC', 'DDD', 'CCC'], key: { C: I.COAL, D: I.DIAMOND }, out: [B.WITHER_ALTAR, 1] },

  // Decorations and gadgets (no wool, string or gold in the game yet, so they use planks, sticks, snow, iron and obsidian)
  { station: 'crafting', pattern: ['PPP', 'PPP', '.S.'], key: { P: B.PLANKS, S: I.STICK }, out: [B.BANNER, 1] },
  { station: 'crafting', pattern: ['PPP', '.S.'], key: { P: B.PLANKS, S: I.STICK }, out: [B.SIGN, 2] },
  { station: 'crafting', pattern: ['SSS', 'SPS', '.S.'], key: { P: B.PLANKS, S: I.STICK }, out: [B.ITEM_FRAME, 2] },
  { station: 'crafting', pattern: ['SSS', 'SPS', 'SSS'], key: { P: B.PLANKS, S: I.STICK }, out: [B.PAINTING, 1] },
  { station: 'crafting', pattern: ['S.S', 'SSS', 'S.S'], key: { S: I.STICK }, out: [B.LADDER, 3] },
  { station: 'crafting', pattern: ['PSP', 'S.S', 'S.S'], key: { P: B.PLANKS, S: I.STICK }, out: [B.SCAFFOLDING, 4] },
  { station: 'crafting', pattern: ['NNN', 'R.R', 'PPP'], key: { N: B.SNOW, R: I.REDSTONE, P: B.PLANKS }, out: [B.BIRTHDAY_CAKE, 1] },
  { station: 'crafting', pattern: ['.II', '.SI', 'S..'], key: { I: I.IRON_INGOT, S: I.STICK }, out: [I.GRAPPLING_HOOK, 1] },
  { station: 'crafting', pattern: ['O.O', 'PPP'], key: { O: B.OBSIDIAN, P: B.PLANKS }, out: [I.LAVA_SURFBOARD, 1] },
  { station: 'hand', shapeless: [B.GLOWSTONE, I.REDSTONE], out: [I.GLOW_PAINT, 8] },
  { station: 'hand', shapeless: [I.BLAZE_ROD, I.DIAMOND], out: [I.WEATHER_WAND, 1] },

  // Cartography Table
  { station: 'cartography', pattern: ['PPP', 'PSP', 'PPP'], key: { P: B.PLANKS, S: I.STICK }, out: [I.MAP, 1] },

  // Fletching Table
  { station: 'fletching', pattern: ['S', 'C'], key: { S: I.STICK, C: I.COAL }, out: [I.ARROW, 4] },

  // Smithing Table
  { station: 'smithing', shapeless: [I.RAW_IRON, I.COAL], out: [I.IRON_INGOT, 1] },

  // Tools, at the Crafting Table, in Minecraft's shapes. M is the material, S a stick.
  ...TOOL_RECIPES,
];

// Turn a grid (array of item ids, row-major, size x size) into rows of ids, trimmed to the filled area.
function trimmedGrid(cells, size) {
  let r0 = size, r1 = -1, c0 = size, c1 = -1;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    if (cells[r * size + c]) {
      r0 = Math.min(r0, r); r1 = Math.max(r1, r);
      c0 = Math.min(c0, c); c1 = Math.max(c1, c);
    }
  }
  if (r1 < 0) return null;
  const rows = [];
  for (let r = r0; r <= r1; r++) {
    const row = [];
    for (let c = c0; c <= c1; c++) row.push(cells[r * size + c]);
    rows.push(row);
  }
  return rows;
}

function matchesShaped(rows, recipe) {
  const pat = recipe.pattern.map(s => s.split(''));
  // trim the pattern the same way
  let pr0 = pat.length, pr1 = -1, pc0 = Infinity, pc1 = -1;
  pat.forEach((row, r) => row.forEach((ch, c) => {
    if (ch !== '.') { pr0 = Math.min(pr0, r); pr1 = Math.max(pr1, r); pc0 = Math.min(pc0, c); pc1 = Math.max(pc1, c); }
  }));
  const prows = [];
  for (let r = pr0; r <= pr1; r++) {
    const row = [];
    for (let c = pc0; c <= pc1; c++) row.push(pat[r][c]);
    prows.push(row);
  }
  if (prows.length !== rows.length || prows[0].length !== rows[0].length) return false;
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[0].length; c++) {
    const ch = prows[r][c];
    const want = ch === '.' ? 0 : recipe.key[ch];
    if ((rows[r][c] || 0) !== (want || 0)) return false;
  }
  return true;
}

function matchesShapeless(ids, recipe) {
  const have = ids.slice().sort((a, b) => a - b).join(',');
  const want = recipe.shapeless.slice().sort((a, b) => a - b).join(',');
  return have === want;
}

// Find the recipe for a grid. `screen` decides which stations may be used.
export function findRecipe(cells, size, screen) {
  const rows = trimmedGrid(cells, size);
  if (!rows) return null;
  const ids = cells.filter(Boolean);
  const stations = SCREEN_STATIONS[screen] || [];
  for (const recipe of RECIPES) {
    if (!stations.includes(recipe.station)) continue;
    if (recipe.shapeless) {
      if (matchesShapeless(ids, recipe)) return recipe;
    } else if (matchesShaped(rows, recipe)) {
      return recipe;
    }
  }
  return null;
}
