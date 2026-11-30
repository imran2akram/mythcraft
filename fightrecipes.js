// Recipes for netherite, armour, bows, shields, enchanting and brewing (added to the list in recipes.js).
// Armour is crafted in Minecraft's shapes. Netherite comes from the Smithing Table: put a diamond tool or armour
// piece and a Netherite Ingot in the grid. The Brewing Stand uses a 3x3 grid: Water Bottle + an ingredient.
import { B } from './blocks.js';
import { I } from './items.js';

const M3 = { leather: I.LEATHER, iron: I.IRON_INGOT, diamond: I.DIAMOND };
const SHAPES = [['MMM', 'M.M'], ['M.M', 'MMM', 'MMM'], ['MMM', 'M.M', 'M.M'], ['M.M', 'M.M']];
const ARMOR_IDS = {
  leather: [I.LEATHER_HELMET, I.LEATHER_CHESTPLATE, I.LEATHER_LEGGINGS, I.LEATHER_BOOTS],
  iron: [I.IRON_HELMET, I.IRON_CHESTPLATE, I.IRON_LEGGINGS, I.IRON_BOOTS],
  diamond: [I.DIAMOND_HELMET, I.DIAMOND_CHESTPLATE, I.DIAMOND_LEGGINGS, I.DIAMOND_BOOTS],
  netherite: [I.NETHERITE_HELMET, I.NETHERITE_CHESTPLATE, I.NETHERITE_LEGGINGS, I.NETHERITE_BOOTS],
};
export { ARMOR_IDS };

// Potions: what goes in with a Water Bottle. Healing: Glowstone; Swiftness: Feather; Strength: Blaze Powder;
// Night Vision: Magic Crystal; Fire Resistance: Nether Quartz; Water Breathing: Raw Fish.
export const BREWS = [
  [B.GLOWSTONE, I.POTION_HEALING], [I.FEATHER, I.POTION_SWIFTNESS], [I.BLAZE_POWDER, I.POTION_STRENGTH],
  [I.CRYSTAL, I.POTION_NIGHT_VISION], [I.QUARTZ, I.POTION_FIRE_RESISTANCE], [I.RAW_FISH, I.POTION_WATER_BREATHING],
];

export const FIGHT_RECIPES = [];
for (const [mat, item] of Object.entries(M3)) {
  SHAPES.forEach((pattern, i) => FIGHT_RECIPES.push({ station: 'crafting', pattern, key: { M: item }, out: [ARMOR_IDS[mat][i], 1] }));
}
FIGHT_RECIPES.push(
  { station: 'crafting', pattern: ['.ST', 'S.T', '.ST'], key: { S: I.STICK, T: I.STRING }, out: [I.BOW, 1] },
  { station: 'crafting', pattern: ['PIP', 'PPP', '.P.'], key: { P: B.PLANKS, I: I.IRON_INGOT }, out: [I.BATTLE_SHIELD, 1] },
  { station: 'crafting', pattern: ['G.G', '.G.'], key: { G: B.GLASS }, out: [I.GLASS_BOTTLE, 3] },
  { station: 'hand', shapeless: [I.LEATHER, B.PLANKS, B.PLANKS, B.PLANKS], out: [I.BOOK, 1] },
  { station: 'crafting', pattern: ['.B.', 'DOD', 'OOO'], key: { B: I.BOOK, D: I.DIAMOND, O: B.OBSIDIAN }, out: [B.ENCHANTING_TABLE, 1] },
  { station: 'crafting', pattern: ['.B.', 'CCC'], key: { B: I.BLAZE_ROD, C: B.COBBLE }, out: [B.BREWING_STAND, 1] },
  { station: 'crafting', shapeless: [I.NETHERITE_SCRAP, I.NETHERITE_SCRAP, I.NETHERITE_SCRAP, I.NETHERITE_SCRAP,
    I.GOLD_INGOT, I.GOLD_INGOT, I.GOLD_INGOT, I.GOLD_INGOT], out: [I.NETHERITE_INGOT, 1] },
);

// Smithing Table upgrades: a diamond piece + a Netherite Ingot. `upgrade: [from, to]` lets the game keep enchants and wear.
const DIAMOND_TOOLS = [I.DIAMOND_PICKAXE, I.DIAMOND_SWORD, I.DIAMOND_AXE, I.DIAMOND_SHOVEL, I.DIAMOND_HOE];
const NETHERITE_TOOLS = [I.NETHERITE_PICKAXE, I.NETHERITE_SWORD, I.NETHERITE_AXE, I.NETHERITE_SHOVEL, I.NETHERITE_HOE];
export const UPGRADES = [
  ...DIAMOND_TOOLS.map((d, i) => [d, NETHERITE_TOOLS[i]]),
  ...ARMOR_IDS.diamond.map((d, i) => [d, ARMOR_IDS.netherite[i]]),
];
for (const [from, to] of UPGRADES) FIGHT_RECIPES.push({ station: 'smithing', shapeless: [from, I.NETHERITE_INGOT], out: [to, 1], upgrade: [from, to] });

// Brewing Stand: 1, 2 or 3 Water Bottles with one ingredient make that many potions.
for (const [ing, potion] of BREWS) {
  for (let n = 1; n <= 3; n++) FIGHT_RECIPES.push({ station: 'brewing', shapeless: [...Array(n).fill(I.WATER_BOTTLE), ing], out: [potion, n] });
}
