// Crafting recipes. Each recipe belongs to a station:
//   'hand'         the 2x2 grid in your inventory
//   'crafting'     the 3x3 Crafting Table (also takes 'hand' recipes)
//   'cartography'  the Cartography Table
//   'fletching'    the Fletching Table
//   'smithing'     the Smithing Table
// A recipe is either shaped (a pattern, '.' = empty cell) or shapeless (any order).
import { B } from './blocks.js';
import { I } from './items.js';
import { PET_RECIPES } from './petrecipes.js';
import { LEGEND_RECIPES } from './legendrecipes.js';
import { MYTH_RECIPES } from './mythrecipes.js';
import { FIGHT_RECIPES } from './fightrecipes.js';
import { STRUCT_RECIPES } from './structrecipes.js';
import { CREATURE_RECIPES } from './creaturerecipes.js';
import { BUILD_RECIPES } from './buildrecipes.js';
import { TOOL_RECIPES2 } from './toolrecipes.js';
import { GADGET_RECIPES } from './gadgetrecipes.js';
import { EXTRA_RECIPES } from './extrasrecipes.js';
import { STORE_RECIPES } from './storerecipes.js';
import { BALANCE_RECIPES } from './balancerecipes.js';
import { OVERMON_RECIPES } from './overmonrecipes.js';
import { WIRELESS_RECIPES } from './wirelessrecipes.js';
import { DOCTOR_RECIPES } from './doctorrecipes.js';
import { TRAP_RECIPES } from './traprecipes.js';
import { K6_RECIPES } from './k6recipes.js';
import { FORGE_RECIPES } from './forgerecipes.js';
import { K1_RECIPES } from './k1recipes.js';
import { K4_RECIPES } from './k4recipes.js';
import { K8_RECIPES } from './k8recipes.js';
import { K9_RECIPES } from './k9recipes.js';
import { K10_RECIPES } from './k10recipes.js';
import { COMPANION_RECIPES } from './companionrecipes.js';
import { K3_RECIPES } from './k3recipes.js';
import { K7_RECIPES } from './k7recipes.js';
import { VOID_RECIPES } from './voidrecipes.js';
import { BEDROCK_RECIPES } from './bedrockrecipes.js';
import { PLATFORM_RECIPES } from './platformrecipes.js';
import { CRAFTALL_RECIPES } from './craftall.js';
import { modOn } from './modgate.js';
import { FURNITURE_IDS } from './storeblocks.js';

export const STATION_SIZE = { hand: 2, crafting: 3, cartography: 3, fletching: 3, smithing: 3, brewing: 3, stonecutter: 3, loom: 3 };
export const STATION_NAME = {
  hand: 'Inventory', crafting: 'Crafting Table', cartography: 'Cartography Table',
  fletching: 'Fletching Table', smithing: 'Smithing Table',
  brewing: 'Brewing Stand', enchant: 'Enchanting Table', stonecutter: 'Stonecutter', loom: 'Loom',
  forge: 'Material Forge',
  chest: 'Chest',                    // chests, hoppers and droppers open this screen (it renames itself)
};
// Which recipe stations each open screen can use.
export const SCREEN_STATIONS = {
  hand: ['hand'],
  crafting: ['hand', 'crafting'],
  cartography: ['cartography'],
  fletching: ['fletching'],
  smithing: ['smithing'],
  brewing: ['brewing'],
  stonecutter: ['stonecutter'],
  loom: ['loom'],
  enchant: [],                       // the Enchanting Table has its own screen (no recipes)
  forge: [],                         // so does the Material Forge (forgeui.js and matforge.js)
  chest: [],
};
// Which table block opens which screen.
export const TABLE_SCREEN = {
  [B.CRAFTING]: 'crafting',
  [B.CARTOGRAPHY]: 'cartography',
  [B.FLETCHING]: 'fletching',
  [B.SMITHING]: 'smithing',
  [B.BREWING_STAND]: 'brewing',
  [B.STONECUTTER]: 'stonecutter',
  [B.LOOM]: 'loom',
};
export const FURNITURE = [B.CHEST, B.BED, B.BOOKSHELF, B.BARREL, ...FURNITURE_IDS];

const MATERIALS = [B.PLANKS, B.COBBLE, I.IRON_INGOT, I.DIAMOND];        // wood, stone, iron, diamond
const TOOL_SHAPES = {
  pickaxe: ['MMM', '.S.', '.S.'],
  sword: ['M', 'M', 'S'],
  axe: ['MM', 'MS', '.S'],
  shovel: ['M', 'S', 'S'],
  hoe: ['MM', '.S', '.S'],
};
const TOOL_RECIPES = [];
['pickaxe', 'sword', 'axe', 'shovel'].forEach((kind, k) => {
  MATERIALS.forEach((m, t) => {
    TOOL_RECIPES.push({ station: 'crafting', pattern: TOOL_SHAPES[kind], key: { M: m, S: I.STICK }, out: [I.WOOD_PICKAXE + k * 4 + t, 1] });
  });
});

// Hoes: wood, stone, iron, diamond (ids 1057-1060)
MATERIALS.forEach((m, t) => {
  TOOL_RECIPES.push({ station: 'crafting', pattern: TOOL_SHAPES.hoe, key: { M: m, S: I.STICK }, out: [I.WOOD_HOE + t, 1] });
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
  { station: 'hand', shapeless: [I.STICK, I.FEATHER, I.BLAZE_POWDER], out: [I.FIREWORK_ROCKET, 3] },      // 3 rockets to glide faster
  { station: 'hand', shapeless: [I.SHULKER_SHELL, I.SHULKER_SHELL, B.CHEST], out: [B.SHULKER_BOX, 1] },
  { station: 'hand', pattern: ['CC', 'CC'], key: { C: B.COBBLE }, out: [B.STONE_BRICKS, 4] },
  { station: 'hand', shapeless: [B.WOOL], out: [I.STRING, 4] },                      // spin wool into string (spiders drop it too)
  { station: 'hand', pattern: ['NN', 'NN'], key: { N: I.NETHER_BRICK }, out: [B.NETHER_BRICKS, 1] },
  { station: 'hand', shapeless: [B.PLANKS, B.BOOKSHELF], out: [I.JOKE_BOOK, 1] },          // a plank cover and a shelf of pages
  { station: 'hand', pattern: ['SS', 'SS'], key: { S: I.AMETHYST_SHARD }, out: [B.AMETHYST_BLOCK, 1] },

  // 3x3 Crafting Table
  { station: 'crafting', pattern: ['PPP', 'P.P', 'PPP'], key: { P: B.PLANKS }, out: [B.CHEST, 1] },
  { station: 'crafting', pattern: ['WWW', 'PPP'], key: { W: B.WOOL, P: B.PLANKS }, out: [B.BED, 1] },        // 3 wool + 3 planks
  { station: 'crafting', pattern: ['CCC', 'C.C', 'CCC'], key: { C: B.COBBLE }, out: [B.FURNACE, 1] },     // 8 cobblestone in a ring
  { station: 'crafting', pattern: ['WWW'], key: { W: I.WHEAT }, out: [I.BREAD, 1] },
  { station: 'crafting', pattern: ['..S', '.ST', 'S.T'], key: { S: I.STICK, T: I.STRING }, out: [I.FISHING_ROD, 1] },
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

  // Wands: a Magic Crystal with its element beside it, on two sticks. Fire: Blaze Powder, Ice: Snow, Healing: Glowstone.
  { station: 'crafting', pattern: ['EC', '.S', '.S'], key: { E: I.BLAZE_POWDER, C: I.CRYSTAL, S: I.STICK }, out: [I.FIRE_WAND, 1] },
  { station: 'crafting', pattern: ['EC', '.S', '.S'], key: { E: B.SNOW, C: I.CRYSTAL, S: I.STICK }, out: [I.ICE_WAND, 1] },
  { station: 'crafting', pattern: ['EC', '.S', '.S'], key: { E: B.GLOWSTONE, C: I.CRYSTAL, S: I.STICK }, out: [I.HEAL_WAND, 1] },
  // Decorations and gadgets (they use planks, sticks, snow, iron and obsidian)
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
  // Redstone machines (see README). C cobble, I iron ingot, R redstone, P planks, S stick.
  { station: 'hand', shapeless: [B.COBBLE, I.REDSTONE], out: [B.BUTTON, 2] },
  { station: 'hand', shapeless: [B.PISTON, I.FLINT], out: [B.STICKY_PISTON, 1] },
  { station: 'crafting', pattern: ['RRR', 'RRR', 'RRR'], key: { R: I.REDSTONE }, out: [B.REDSTONE_BLOCK, 1] },
  { station: 'crafting', pattern: ['PPP', 'PRP', 'PPP'], key: { P: B.PLANKS, R: I.REDSTONE }, out: [B.NOTE_BLOCK, 1] },
  { station: 'crafting', pattern: ['PPP', 'CIC', 'CRC'], key: { P: B.PLANKS, C: B.COBBLE, I: I.IRON_INGOT, R: I.REDSTONE }, out: [B.PISTON, 1] },
  { station: 'crafting', pattern: ['CSC', 'SCS', 'CSC'], key: { C: I.COAL, S: B.SAND }, out: [B.TNT, 1] },
  { station: 'crafting', pattern: ['I.I', 'ITI', 'III'], key: { I: I.IRON_INGOT, T: B.TNT }, out: [B.CANNON, 1] },
  { station: 'crafting', pattern: ['I.I', 'ICI', '.I.'], key: { I: I.IRON_INGOT, C: B.CHEST }, out: [B.HOPPER, 1] },
  { station: 'crafting', pattern: ['CCC', 'C.C', 'CRC'], key: { C: B.COBBLE, R: I.REDSTONE }, out: [B.DROPPER, 1] },
  { station: 'crafting', pattern: ['I.I', 'ISI', 'I.I'], key: { I: I.IRON_INGOT, S: I.STICK }, out: [B.RAIL_NS, 8] },
  { station: 'crafting', pattern: ['I.I', 'ISI', 'IRI'], key: { I: I.IRON_INGOT, S: I.STICK, R: I.REDSTONE }, out: [B.POWERED_RAIL_NS, 4] },
  // Redstone 2 (see README). Q quartz, G glass, W honey bottle, N netherrack, D dropper, T crafting table
  { station: 'crafting', pattern: ['CCC', 'RRQ', 'CCC'], key: { C: B.COBBLE, R: I.REDSTONE, Q: I.QUARTZ }, out: [B.OBSERVER, 1] },
  { station: 'crafting', pattern: ['RSR', 'CCC'], key: { C: B.COBBLE, R: I.REDSTONE, S: I.STICK }, out: [B.REPEATER, 1] },
  { station: 'crafting', pattern: ['.R.', 'RQR', 'CCC'], key: { C: B.COBBLE, R: I.REDSTONE, Q: I.QUARTZ }, out: [B.COMPARATOR, 1] },
  { station: 'crafting', pattern: ['GGG', 'QQQ', 'PPP'], key: { G: B.GLASS, Q: I.QUARTZ, P: B.PLANKS }, out: [B.DAYLIGHT, 1] },
  { station: 'crafting', pattern: ['.R.', 'RHR', '.R.'], key: { R: I.REDSTONE, H: B.HAY_BALE }, out: [B.TARGET, 1] },
  { station: 'crafting', pattern: ['WW', 'WW'], key: { W: I.HONEY_BOTTLE }, out: [B.HONEY_BLOCK, 1] },
  { station: 'hand', shapeless: [B.NETHERRACK, I.COAL], out: [B.MAGMA_BLOCK, 1] },
  { station: 'crafting', pattern: ['III', 'ITI', 'RDR'], key: { I: I.IRON_INGOT, T: B.CRAFTING, R: I.REDSTONE, D: B.DROPPER }, out: [B.CRAFTER, 1] },
  { station: 'crafting', pattern: ['CCC', 'CBC', 'CRC'], key: { C: B.COBBLE, B: I.BOW, R: I.REDSTONE }, out: [B.DISPENSER, 1] },
  { station: 'hand', shapeless: [B.CHEST, B.TRIPWIRE_HOOK], out: [B.TRAPPED_CHEST, 1] },
  { station: 'crafting', pattern: ['SSS', '.S.', 'CCC'], key: { S: I.STICK, C: B.COBBLE }, out: [B.ARMOR_STAND, 1] },
  { station: 'crafting', pattern: ['.R.', 'RIR', '.R.'], key: { R: I.REDSTONE, I: I.IRON_INGOT }, out: [B.CLOCK, 1] },
  { station: 'crafting', pattern: ['I', 'S', 'P'], key: { I: I.IRON_INGOT, S: I.STICK, P: B.PLANKS }, out: [B.TRIPWIRE_HOOK, 2] },
  { station: 'hand', shapeless: [B.COBBLE, B.COBBLE], out: [B.STONE_PLATE, 1] },
  { station: 'hand', shapeless: [I.MINECART, B.HOPPER], out: [I.HOPPER_MINECART, 1] },
  { station: 'hand', shapeless: [I.MINECART, B.TNT], out: [I.TNT_MINECART, 1] },
  { station: 'crafting', pattern: ['I.I', 'III'], key: { I: I.IRON_INGOT }, out: [I.MINECART, 1] },
  { station: 'crafting', pattern: ['IRI', 'IBI', 'R.R'], key: { I: I.IRON_INGOT, R: I.REDSTONE, B: I.BLAZE_POWDER }, out: [I.JETPACK, 1] },
  { station: 'crafting', pattern: ['I.I', 'RER', 'III'], key: { I: I.IRON_INGOT, R: I.REDSTONE, E: I.ENDER_PEARL }, out: [B.TELEPAD, 2] },
  { station: 'crafting', pattern: ['PP', 'RI', 'PP'], key: { P: B.PLANKS, R: I.REDSTONE, I: I.IRON_INGOT }, out: [B.PASSWORD_DOOR, 1] },
  // Copper block (it turns green over time), and Rainbow blocks from one block of each colour:
  // red, orange and yellow terracotta (Badlands), cactus (Desert) and packed ice (Ice Spikes).
  { station: 'crafting', pattern: ['CCC', 'CCC', 'CCC'], key: { C: I.COPPER_INGOT }, out: [B.COPPER_BLOCK, 1] },
  { station: 'crafting', shapeless: [B.TERRA_RED, B.TERRA_ORANGE, B.TERRA_YELLOW, B.CACTUS, B.PACKED_ICE], out: [B.RAINBOW, 4] },

  // Cartography Table
  { station: 'cartography', shapeless: [B.PLANKS, B.PLANKS, I.COAL], out: [I.BLUEPRINT, 1] },     // paper (planks) and ink (coal)
  { station: 'cartography', pattern: ['PPP', 'PSP', 'PPP'], key: { P: B.PLANKS, S: I.STICK }, out: [I.MAP, 1] },

  // Fletching Table
  { station: 'fletching', pattern: ['S', 'C'], key: { S: I.STICK, C: I.COAL }, out: [I.ARROW, 4] },

  // Smithing Table
  { station: 'smithing', shapeless: [I.RAW_IRON, I.COAL], out: [I.IRON_INGOT, 1] },
  { station: 'smithing', shapeless: [I.RAW_COPPER, I.COAL], out: [I.COPPER_INGOT, 1] },

  // Tools, at the Crafting Table, in Minecraft's shapes. M is the material, S a stick.
  ...TOOL_RECIPES,

  // Rides and pets
  ...PET_RECIPES,

  // Legends: Moon Portal Frame, Moon Base Panel, Slime Block
  ...LEGEND_RECIPES,
  ...MYTH_RECIPES,
  // Netherite, armour, bows, shields, enchanting and brewing
  ...FIGHT_RECIPES,
  ...STRUCT_RECIPES,
  // Buckets, glass bottles and beehives
  ...CREATURE_RECIPES,
  // Dyes, coloured blocks, stairs, slabs, fences, doors, lights
  ...BUILD_RECIPES,
  // Compass, clock, crossbow, mace, brush, discs, anvil, stonecutter, loom...
  ...TOOL_RECIPES2,
  ...GADGET_RECIPES,
  // Arcade, trampolines, slides, coasters, zip lines, fireworks, vehicles, rockets and the treehouse kit
  ...EXTRA_RECIPES,
  // Furniture, vehicles and the store mods' recipes (a recipe with `mod` needs that mod on)
  ...STORE_RECIPES,
  // Gold Sword and Axe, the Battle Axes
  ...BALANCE_RECIPES,
  // Catch Orbs
  ...OVERMON_RECIPES,
  // Wireless Remote
  ...WIRELESS_RECIPES,
  // Doctor Potion (Real Sword Fighting)
  ...DOCTOR_RECIPES,
  // Food and cooking: flour, sugar, sushi, kitchen appliances
  ...K6_RECIPES,
  ...FORGE_RECIPES,
  // K1 doors, lifts, belts, bridges, statues, switches, fireplaces, panes
  ...K1_RECIPES,
  ...K4_RECIPES,          // Fish Bowl (k4recipes.js)
  ...K8_RECIPES,                     // magic: Spell Table, cauldron, circles, runes, broomstick (k8recipes.js)
  // K9 sports kit, balls, golf club, sled, skis, kite, paper planes, dance floors, stages, track
  ...K9_RECIPES,
  // K10 mailbox, shop counter, bank, town hall, land claim, guild hall, plinth, lanterns, newspaper, party hat
  ...K10_RECIPES,
  // Myth Treat, Golden Offering, Hero's Banner
  ...COMPANION_RECIPES,
  // K3 weapons and armour
  ...K3_RECIPES,
  // K2 traps, locks and redstone computer blocks
  ...TRAP_RECIPES,
  // K7 vehicles: fire engine ... tank
  ...K7_RECIPES,
  // Void Block x64, Void and Nightmare Armour, Echo Shard, Void Compass (voidrecipes.js)
  ...VOID_RECIPES,
  // Bedrock Portal Frame, Bedrock Armour, Bedrock Blade (bedrockrecipes.js)
  ...BEDROCK_RECIPES,
  ...PLATFORM_RECIPES,               // Platform Portal Frame (platformrecipes.js)
  // a recipe for every block and item that had none (craftall.js)
  ...CRAFTALL_RECIPES,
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
    if (recipe.mod && !modOn(recipe.mod)) continue;      // store mods: the recipe only works while the mod is on
    if (recipe.shapeless) {
      if (matchesShapeless(ids, recipe)) return recipe;
    } else if (matchesShaped(rows, recipe)) {
      return recipe;
    }
  }
  return null;
}
