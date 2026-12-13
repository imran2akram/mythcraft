// Items are things you can hold that are not blocks. Block ids are below ITEM_BASE (1000); item ids start at ITEM_BASE.
import { BLOCKS, blockIcon, ITEM_BASE, isBlock } from './blocks.js';
import { MI } from './machineblocks.js';
import { PET_I, PET_ITEMS, drawPetItem } from './petitems.js';
import { END_I, END_ITEMS } from './endblocks.js';
import { LEGEND_I, LEGEND_ITEMS } from './legenditems.js';
import { HI, HUNTER_ITEMS } from './hunteritems.js';
import { FI, FIGHT_ITEMS, NETHERITE_TOOLS, drawFightItem } from './fightitems.js';
import { SI, STRUCT_ITEMS, drawStructItem } from './structblocks.js';
import { RI, RS_ITEMS, drawRsItem } from './redstoneblocks.js';
import { EXTRA_I, EXTRA_ITEMS } from './extrasitems.js';
import { CI, CREATURE_ITEMS, drawCreatureItem } from './creatureitems.js';
import { BI, BUILD_ITEMS } from './buildblocks.js';
import { TI, TOOL_ITEMS } from './toolitems.js';
import { MYTH_I, MYTH_ITEMS } from './mythitems.js';
import { GI, GADGET_ITEMS, drawGadgetItem } from './gadgetitems.js';
import { STORE_I, STORE_ITEMS, STORE_TOOLS } from './storeblocks.js';
import { BAL_I } from './balance.js';
import { FORGE_I } from './forgeblocks.js';
import { K8_I, K8_ITEMS } from './k8items.js';
import { OVERMON_I, OVERMON_ITEMS } from './overmonitems.js';
import { WIRELESS_I, WIRELESS_ITEMS } from './wirelessitems.js';
import { DOCTOR_I, DOCTOR_ITEMS } from './doctoritems.js';
import { CARRY_I, CARRY_ITEMS } from './carryitems.js';
import { CP_I, CP_ITEMS } from './companionitems.js';
import { K1_I, K1_ITEMS } from './k1blocks.js';
import { K3_I, K3_ITEMS, K3_MELEE } from './k3items.js';
import { MCUI_I, MCUI_ITEMS } from './mcuiitems.js';
import { TRAP_I, TRAP_ITEMS } from './trapblocks.js';
import { K7_I, K7_ITEMS } from './k7data.js';
import { K6_I, K6_ITEMS } from './k6items.js';
import { K9_I, K9_ITEMS } from './k9blocks.js';
import { K10_I, K10_ITEMS } from './k10blocks.js';
import { VOID_I, VOID_ITEMS } from './voidblocks.js';
import { BED_I, BED_ITEMS, BED_SWORD_TOOL } from './bedrockblocks.js';      // Bedrock Shard, Bedrock Armour, Bedrock Blade (bedrockblocks.js)
import { PLAT_I, PLAT_ITEMS } from './platformblocks.js';
export { ITEM_BASE, isBlock };

export const I = {
  STICK: 1000, COAL: 1001, DIAMOND: 1002, RAW_IRON: 1003, IRON_INGOT: 1004, ARROW: 1005, MAP: 1006, REDSTONE: 1007,
  FLINT: 1026, FLINT_STEEL: 1027, QUARTZ: 1028,
  ENDER_PEARL: 1029, BLAZE_ROD: 1030, BLAZE_POWDER: 1031, EYE_OF_ENDER: 1032,
  // survival: farming, food, animals, fishing, smelting (ids 1033 and up were added after the End)
  WHEAT_SEEDS: 1033, WHEAT: 1034, CARROT: 1035, POTATO: 1036, BAKED_POTATO: 1037, BREAD: 1038,
  RAW_BEEF: 1039, COOKED_BEEF: 1040, RAW_PORK: 1041, COOKED_PORK: 1042, RAW_CHICKEN: 1043, COOKED_CHICKEN: 1044,
  RAW_MUTTON: 1045, COOKED_MUTTON: 1046, LEATHER: 1047, FEATHER: 1048, STRING: 1049, FISHING_ROD: 1050,
  RAW_FISH: 1051, COOKED_FISH: 1052, RAW_GOLD: 1053, GOLD_INGOT: 1054, CHARCOAL: 1055, NETHER_BRICK: 1056,
  WOOD_HOE: 1057, STONE_HOE: 1058, IRON_HOE: 1059, DIAMOND_HOE: 1060,
  WOOD_PICKAXE: 1010, STONE_PICKAXE: 1011, IRON_PICKAXE: 1012, DIAMOND_PICKAXE: 1013,
  WOOD_SWORD: 1014, STONE_SWORD: 1015, IRON_SWORD: 1016, DIAMOND_SWORD: 1017,
  WOOD_AXE: 1018, STONE_AXE: 1019, IRON_AXE: 1020, DIAMOND_AXE: 1021,
  WOOD_SHOVEL: 1022, STONE_SHOVEL: 1023, IRON_SHOVEL: 1024, DIAMOND_SHOVEL: 1025,
  // magic: crystal, wands, spell books, joke book, house blueprint
  CRYSTAL: 1061, FIRE_WAND: 1062, ICE_WAND: 1063, HEAL_WAND: 1064,
  BOOK_LEVITATE: 1065, BOOK_NIGHT: 1066, BOOK_SPEED: 1067, JOKE_BOOK: 1068, BLUEPRINT: 1069,
  SNOWBALL: 1070, CLUE_SCROLL: 1071, APPLE: 1072,            // game modes
  // bosses: lair treasures
  KRAKEN_TOOTH: 1073, HYDRA_SCALE: 1074,
  GLOW_PAINT: 1075, GRAPPLING_HOOK: 1076, LAVA_SURFBOARD: 1077, WEATHER_WAND: 1078,
  ...MI,                                   // redstone: Minecart, Jetpack (see machineblocks.js)
  AMETHYST_SHARD: 1081, RAW_COPPER: 1082, COPPER_INGOT: 1083,
};

Object.assign(I, PET_I);          // rides and pets items (133 and up)
Object.assign(I, END_I);          // outer End items (Elytra, Chorus Fruit, ...: endblocks.js)
Object.assign(I, LEGEND_I);       // Legends items (legenditems.js)
Object.assign(I, FI);             // netherite, armour, bows, shields, potions and the totem (fightitems.js)
Object.assign(I, SI);             // structure items: Emerald, Treasure Map, Trial Key... (structblocks.js)
Object.assign(I, RI);             // Redstone 2 items: hopper and TNT minecarts (redstoneblocks.js)
Object.assign(I, GI);             // magic gadgets: paintbrush, rays, boots, portal gun, camera... (gadgetitems.js)
Object.assign(I, EXTRA_I);        // fun extras items: vehicles and kits (extrasitems.js)
Object.assign(I, CI);             // creatures items: buckets, honey, pearls, trident (creatureitems.js)
Object.assign(I, BI);             // the 16 dyes (buildblocks.js)
Object.assign(I, TI);             // tools: compass, clock, crossbow, mace, brush, music discs... (toolitems.js)
Object.assign(I, MYTH_I);         // Mythcraft creatures: the Robot Dog (mythitems.js)
Object.assign(I, HI);             // Team Battle hunter items: Void Armour, Light-Speed Bow (hunteritems.js)
Object.assign(I, STORE_I);        // vehicles and store-mod items (storeblocks.js)
Object.assign(I, BAL_I);          // Gold Sword and Axe, the six Battle Axes (balance.js)
Object.assign(I, OVERMON_I);      // the Catch Orb (overmonitems.js)
Object.assign(I, CARRY_I);        // the Carried Build (carryitems.js)
Object.assign(I, WIRELESS_I);     // the Wireless Remote (wirelessitems.js)
Object.assign(I, DOCTOR_I);       // the Doctor Potion (doctoritems.js)
Object.assign(I, MCUI_I);         // the Enchanted Book (mcuiitems.js)
Object.assign(I, K8_I);          // magic: scrolls, runes, potions, broomstick (k8items.js)
Object.assign(I, FORGE_I);        // Material Forge pieces: one generic id each, the material is on the stack (forgeblocks.js, matforge.js)
Object.assign(I, K9_I);           // Sports Kit, ball, golf club, sled, skis, kite, paper plane (k9blocks.js)
Object.assign(I, K1_I);           // Sculptor Chisel, Wallpaper Roll (k1blocks.js)
Object.assign(I, TRAP_I);         // Robot Guard, Maze Builder (trapblocks.js)
Object.assign(I, K7_I);           // K7 vehicles: fire engine ... tank (k7data.js)
Object.assign(I, K6_I);          // Food and cooking: ingredients, dishes, Recipe Cards (k6items.js)
Object.assign(I, VOID_I);         // Void Compass, Echo Shard, Nightmare Armour (voidblocks.js)
Object.assign(I, BED_I);          // Bedrock Shard, Bedrock Armour, Bedrock Blade (bedrockblocks.js): ids 1472-1477
Object.assign(I, PLAT_I);         // Platform Star (platformblocks.js): item 1480
Object.assign(I, K10_I);          // Newspaper, Party Hat (k10blocks.js)
Object.assign(I, CP_I);           // Myth Treat, Golden Offering, Hero's Banner (companionitems.js)
Object.assign(I, K3_I);           // K3 weapons and armour: Boomerang, Whip, Space Suit, Wizard Robe... (k3items.js)

// Tools: what kind they are and how good (tier 1 wood, 2 stone, 3 iron, 4 diamond).
const TIER_NAMES = ['', 'Wooden', 'Stone', 'Iron', 'Diamond', 'Netherite'];
const TIER_COLORS = ['', '#a0743e', '#8a8a8a', '#e6e6e6', '#5ee6e6', '#5a4a5a'];
const KIND_NAMES = { pickaxe: 'Pickaxe', sword: 'Sword', axe: 'Axe', shovel: 'Shovel', hoe: 'Hoe' };
export const TOOLS = {};
['pickaxe', 'sword', 'axe', 'shovel'].forEach((kind, k) => {
  for (let tier = 1; tier <= 4; tier++) TOOLS[I.WOOD_PICKAXE + k * 4 + tier - 1] = { kind, tier };
});
for (let tier = 1; tier <= 4; tier++) TOOLS[I.WOOD_HOE - 1 + tier] = { kind: 'hoe', tier };      // hoes: 1057-1060
for (const [id, kind] of Object.entries(NETHERITE_TOOLS)) TOOLS[id] = { kind, tier: 5 };      // netherite: faster than diamond
export const toolOf = id => TOOLS[id] || null;

const ITEMS = {
  [I.STICK]:      { name: 'Stick',       shape: 'stick' },
  [I.COAL]:       { name: 'Coal',        shape: 'blob', color: '#222222' },
  [I.DIAMOND]:    { name: 'Diamond',     shape: 'gem',  color: '#5ee6e6' },
  [I.RAW_IRON]:   { name: 'Raw Iron',    shape: 'blob', color: '#d8a880' },
  [I.IRON_INGOT]: { name: 'Iron Ingot',  shape: 'bar',  color: '#e0e0e0' },
  [I.ARROW]:      { name: 'Arrow',       shape: 'arrow' },
  [I.MAP]:        { name: 'Map',         shape: 'map' },
  [I.REDSTONE]:   { name: 'Redstone Dust', shape: 'blob', color: '#d0201f' },
  [I.FLINT]:      { name: 'Flint',       shape: 'flint' },
  [I.FLINT_STEEL]: { name: 'Flint and Steel', shape: 'flintsteel' },
  [I.QUARTZ]:     { name: 'Nether Quartz', shape: 'gem', color: '#f2ede4' },
  [I.AMETHYST_SHARD]: { name: 'Amethyst Shard', shape: 'gem', color: '#b48be8' },
  [I.RAW_COPPER]: { name: 'Raw Copper',  shape: 'blob', color: '#e0894a' },
  [I.COPPER_INGOT]: { name: 'Copper Ingot', shape: 'bar', color: '#d98a58' },
  [I.ENDER_PEARL]: { name: 'Ender Pearl', shape: 'pearl', color: '#1f8f78' },
  [I.BLAZE_ROD]:  { name: 'Blaze Rod',   shape: 'rod' },
  [I.BLAZE_POWDER]: { name: 'Blaze Powder', shape: 'blob', color: '#f5b52a' },
  [I.KRAKEN_TOOTH]: { name: 'Kraken Tooth', shape: 'gem', color: '#e8e2c8' },
  [I.HYDRA_SCALE]: { name: 'Hydra Scale', shape: 'gem', color: '#4fbf4f' },
  [I.EYE_OF_ENDER]: { name: 'Eye of Ender', shape: 'pearl', color: '#2fc99a', eye: true },
  [I.WHEAT_SEEDS]: { name: 'Wheat Seeds', shape: 'seeds' },
  [I.WHEAT]:      { name: 'Wheat',        shape: 'wheat' },
  [I.CARROT]:     { name: 'Carrot',       shape: 'carrot' },
  [I.POTATO]:     { name: 'Potato',       shape: 'blob', color: '#d2b068' },
  [I.BAKED_POTATO]: { name: 'Baked Potato', shape: 'blob', color: '#b07a30' },
  [I.BREAD]:      { name: 'Bread',        shape: 'bread' },
  [I.RAW_BEEF]:   { name: 'Raw Beef',     shape: 'meat', color: '#c0392b' },
  [I.COOKED_BEEF]: { name: 'Steak',       shape: 'meat', color: '#7a4020' },
  [I.RAW_PORK]:   { name: 'Raw Porkchop', shape: 'meat', color: '#f09aa0' },
  [I.COOKED_PORK]: { name: 'Cooked Porkchop', shape: 'meat', color: '#c07a4a' },
  [I.RAW_CHICKEN]: { name: 'Raw Chicken', shape: 'meat', color: '#f2c0a0' },
  [I.COOKED_CHICKEN]: { name: 'Cooked Chicken', shape: 'meat', color: '#d08a30' },
  [I.RAW_MUTTON]: { name: 'Raw Mutton',   shape: 'meat', color: '#c8605a' },
  [I.COOKED_MUTTON]: { name: 'Cooked Mutton', shape: 'meat', color: '#8a4a28' },
  [I.LEATHER]:    { name: 'Leather',      shape: 'leather' },
  [I.FEATHER]:    { name: 'Feather',      shape: 'feather' },
  [I.STRING]:     { name: 'String',       shape: 'string' },
  [I.FISHING_ROD]: { name: 'Fishing Rod', shape: 'fishingrod' },
  [I.RAW_FISH]:   { name: 'Raw Fish',     shape: 'fish', color: '#7aa6c8' },
  [I.COOKED_FISH]: { name: 'Cooked Fish', shape: 'fish', color: '#c08a50' },
  [I.RAW_GOLD]:   { name: 'Raw Gold',     shape: 'blob', color: '#e8c860' },
  [I.GOLD_INGOT]: { name: 'Gold Ingot',   shape: 'bar',  color: '#f5c518' },
  [I.CHARCOAL]:   { name: 'Charcoal',     shape: 'blob', color: '#3a3a3a' },
  [I.NETHER_BRICK]: { name: 'Nether Brick', shape: 'bar', color: '#5a2a30' },
  [I.CRYSTAL]:    { name: 'Magic Crystal', shape: 'gem', color: '#c06bff' },
  [I.FIRE_WAND]:  { name: 'Fire Wand',   shape: 'wand', color: '#ff7a1a' },
  [I.ICE_WAND]:   { name: 'Ice Wand',    shape: 'wand', color: '#7fd8ff' },
  [I.HEAL_WAND]:  { name: 'Healing Wand', shape: 'wand', color: '#7dff9a' },
  [I.BOOK_LEVITATE]: { name: 'Spell Book: Levitate',     shape: 'book', color: '#b9a4ff' },
  [I.BOOK_NIGHT]:    { name: 'Spell Book: Night Vision', shape: 'book', color: '#2a4a9a' },
  [I.BOOK_SPEED]:    { name: 'Spell Book: Speed',        shape: 'book', color: '#e0a020' },
  [I.JOKE_BOOK]:  { name: 'Joke Book',   shape: 'book', color: '#e0457b', smile: true },
  [I.BLUEPRINT]:  { name: 'House Blueprint', shape: 'blueprint' },
  [I.SNOWBALL]:   { name: 'Snowball',    shape: 'snowball' },
  [I.CLUE_SCROLL]: { name: 'Clue Scroll', shape: 'scroll' },
  [I.APPLE]:      { name: 'Apple',       shape: 'apple' },
  [I.GLOW_PAINT]: { name: 'Glow Paint',  shape: 'paint' },
  [I.GRAPPLING_HOOK]: { name: 'Grappling Hook', shape: 'hook' },
  [I.LAVA_SURFBOARD]: { name: 'Lava Surfboard', shape: 'board' },
  [I.WEATHER_WAND]: { name: 'Weather Wand', shape: 'weatherwand' },
  [I.MINECART]:   { name: 'Minecart',    shape: 'cart' },
  [I.JETPACK]:    { name: 'Jetpack',     shape: 'jetpack' },
};
Object.assign(ITEMS, PET_ITEMS);
Object.assign(ITEMS, END_ITEMS);
Object.assign(ITEMS, LEGEND_ITEMS);
Object.assign(ITEMS, FIGHT_ITEMS);
Object.assign(ITEMS, STRUCT_ITEMS);
Object.assign(ITEMS, CREATURE_ITEMS);
Object.assign(ITEMS, BUILD_ITEMS);
Object.assign(ITEMS, TOOL_ITEMS);
Object.assign(ITEMS, RS_ITEMS);
Object.assign(ITEMS, MYTH_ITEMS);
Object.assign(ITEMS, GADGET_ITEMS);
Object.assign(ITEMS, HUNTER_ITEMS);
Object.assign(ITEMS, EXTRA_ITEMS);
Object.assign(ITEMS, STORE_ITEMS);
Object.assign(ITEMS, OVERMON_ITEMS);
Object.assign(ITEMS, WIRELESS_ITEMS);
Object.assign(ITEMS, DOCTOR_ITEMS);
Object.assign(ITEMS, CARRY_ITEMS);
Object.assign(ITEMS, K8_ITEMS);
Object.assign(ITEMS, CP_ITEMS);
Object.assign(ITEMS, K1_ITEMS);
Object.assign(ITEMS, K3_ITEMS);
Object.assign(ITEMS, MCUI_ITEMS);
Object.assign(ITEMS, TRAP_ITEMS);
Object.assign(ITEMS, K7_ITEMS);
Object.assign(ITEMS, K6_ITEMS);
Object.assign(ITEMS, K9_ITEMS);
Object.assign(ITEMS, K10_ITEMS);
Object.assign(ITEMS, VOID_ITEMS);
Object.assign(ITEMS, BED_ITEMS);
Object.assign(ITEMS, PLAT_ITEMS);
for (const [id, t] of Object.entries(TOOLS)) {
  ITEMS[id] = { name: `${TIER_NAMES[t.tier]} ${KIND_NAMES[t.kind]}`, shape: t.kind, color: TIER_COLORS[t.tier] };
}

TOOLS[BED_I.BEDROCK_SWORD] = BED_SWORD_TOOL;         // the Bedrock Blade: tier 6, the only sword that hurts a Bedrock Golem
TOOLS[TI.MACE] = { kind: 'sword', tier: 4 };         // the Mace hits like a diamond sword (and smashes after a fall: tools.js)
// Hunter Loadout weapons (hunterkit.js has their Team Battle numbers); the Netherite Battle Axe is balance.js's
for (const id of [HI.SPEAR, HI.SCYTHE, HI.WAR_HAMMER, HI.TWIN_DAGGERS]) TOOLS[id] = { kind: 'sword', tier: 5 };
for (const id of K3_MELEE) TOOLS[id] = { kind: 'sword', tier: 3 };      // Whip, Lance, Shockwave Hammer, Ice Sword, Lightning Spear count as swords (their numbers are in balance.js)
TOOLS[CI.TRIDENT] = { kind: 'sword', tier: 4 };      // the Trident hits like a diamond sword
for (const [id, [kind, tier]] of Object.entries(STORE_TOOLS)) TOOLS[id] = { kind, tier };      // gem tools, Mega Hammer, Excavator
// Gold tools mine like wood and hit like wood swords; Battle Axes chop like axes but swing slowly and hit harder (balance.js).
const BATTLE = [['WOOD', 1, 'wood', '#a0743e'], ['STONE', 2, 'stone', '#8a8a8a'], ['IRON', 3, 'iron', '#e6e6e6'], ['GOLD', 1, 'gold', '#f2c230'], ['DIAMOND', 4, 'diamond', '#5ee6e6'], ['NETHERITE', 5, 'netherite', '#5a4a5a']];
TOOLS[BAL_I.GOLD_SWORD] = { kind: 'sword', tier: 1, mat: 'gold' };
TOOLS[BAL_I.GOLD_AXE] = { kind: 'axe', tier: 1, mat: 'gold' };
ITEMS[BAL_I.GOLD_SWORD] = { name: 'Golden Sword', shape: 'sword', color: '#f2c230' };
ITEMS[BAL_I.GOLD_AXE] = { name: 'Golden Axe', shape: 'axe', color: '#f2c230' };
for (const [key, tier, mat, color] of BATTLE) {
  const id = BAL_I[`BATTLE_AXE_${key}`];
  TOOLS[id] = { kind: 'axe', tier, mat, battle: true };
  ITEMS[id] = { name: `${key[0] + key.slice(1).toLowerCase()} Battle Axe`, shape: 'battleaxe', color };
}

// Material Forge pieces (the material is `mat` on the stack; a plain one is a grey, weak piece).
const FORGE_PIECES = [['MAT_HELMET', 'Helmet', 'helmet'], ['MAT_CHESTPLATE', 'Chestplate', 'chestplate'], ['MAT_LEGGINGS', 'Leggings', 'leggings'], ['MAT_BOOTS', 'Boots', 'boots']];
for (const [key, name, fight] of FORGE_PIECES) ITEMS[FORGE_I[key]] = { name: `Material ${name}`, fight, color: '#9a9a9a' };
for (const [key, name, kind, shape] of [['MAT_SWORD', 'Sword', 'sword', 'sword'], ['MAT_PICKAXE', 'Pickaxe', 'pickaxe', 'pickaxe'], ['MAT_AXE', 'Axe', 'axe', 'axe'], ['MAT_SHOVEL', 'Shovel', 'shovel', 'shovel'], ['MAT_BATTLE_AXE', 'Battle Axe', 'axe', 'battleaxe']]) {
  TOOLS[FORGE_I[key]] = { kind, tier: 1, mat: 'wood', ...(key === 'MAT_BATTLE_AXE' ? { battle: true } : {}) };
  ITEMS[FORGE_I[key]] = { name: `Material ${name}`, shape, color: '#9a9a9a' };
}

// False for ids this version does not know (e.g. from a newer save): they are dropped instead of crashing.
export const isValidId = id => Number.isInteger(id) && id > 0 && (id < ITEM_BASE ? !!BLOCKS[id] : !!ITEMS[id]);

export function itemName(id) {
  if (!isValidId(id)) return id === 0 ? BLOCKS[0].name : 'Unknown';
  return id < ITEM_BASE ? BLOCKS[id].name : ITEMS[id].name;
}

const cache = {};
// Icon of a stack: Material Forge pieces are tinted with the colour of their block.
export function stackIcon(stack, tint) {
  if (!stack || !tint || !ITEMS[stack.id] || !(FORGE_I && Object.values(FORGE_I).includes(stack.id))) return itemIcon(stack.id);
  return itemIcon(stack.id, tint);
}
// Canvas icon for any id: blocks use the isometric cube, items get a small drawing.
export function itemIcon(id, tint) {
  if (id < ITEM_BASE) return blockIcon(id);
  const ckey = tint ? `${id}:${tint}` : id;
  if (cache[ckey]) return cache[ckey];
  const it = tint ? { ...ITEMS[id], color: tint } : ITEMS[id] || { shape: 'blob', color: '#888888' };
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  g.lineCap = 'round';
  if (it.pet) { drawPetItem(g, it); cache[ckey] = c; return c; }
  if (it.draw) { it.draw(g); cache[ckey] = c; return c; }
  if (it.fight) { drawFightItem(g, it); cache[ckey] = c; return c; }
  if (it.sx) { drawStructItem(g, it); cache[ckey] = c; return c; }
  if (it.rs) { drawRsItem(g, it); cache[ckey] = c; return c; }
  if (it.cr) { drawCreatureItem(g, it); cache[ckey] = c; return c; }
  if (it.gd) { drawGadgetItem(g, it); cache[ckey] = c; return c; }
  switch (it.shape) {
    case 'stick':
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(8, 26); g.lineTo(25, 7); g.stroke();
      break;
    case 'blob':
      g.fillStyle = it.color;
      g.beginPath(); g.ellipse(16, 17, 9, 7, 0.3, 0, Math.PI * 2); g.fill();
      break;
    case 'gem':
      g.fillStyle = it.color;
      g.beginPath(); g.moveTo(16, 5); g.lineTo(27, 14); g.lineTo(16, 27); g.lineTo(5, 14); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.5)';
      g.beginPath(); g.moveTo(16, 5); g.lineTo(21, 12); g.lineTo(11, 12); g.closePath(); g.fill();
      break;
    case 'cheese':
      g.fillStyle = '#ffd23f';
      g.beginPath(); g.moveTo(5, 22); g.lineTo(27, 22); g.lineTo(27, 13); g.lineTo(5, 18); g.closePath(); g.fill();
      g.fillStyle = '#d8a416';
      g.beginPath(); g.arc(12, 20, 2, 0, Math.PI * 2); g.arc(21, 18, 2.5, 0, Math.PI * 2); g.arc(17, 22, 1.4, 0, Math.PI * 2); g.fill();
      break;
    case 'crown':
      g.fillStyle = it.color;
      g.beginPath(); g.moveTo(5, 24); g.lineTo(5, 10); g.lineTo(11, 17); g.lineTo(16, 7); g.lineTo(21, 17); g.lineTo(27, 10); g.lineTo(27, 24); g.closePath(); g.fill();
      g.fillStyle = '#ffe566'; g.fillRect(5, 22, 22, 3);
      g.fillStyle = '#ff6fd0'; g.beginPath(); g.arc(16, 19, 2, 0, Math.PI * 2); g.fill();
      break;
    case 'bar':
      g.fillStyle = it.color;
      g.beginPath(); g.moveTo(6, 22); g.lineTo(10, 10); g.lineTo(26, 10); g.lineTo(22, 22); g.closePath(); g.fill();
      g.fillStyle = '#888888';
      g.fillRect(10, 20, 12, 2);
      break;
    case 'arrow':
      g.strokeStyle = '#6b4a2b'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(6, 26); g.lineTo(24, 8); g.stroke();
      g.fillStyle = '#cfcfcf';
      g.beginPath(); g.moveTo(26, 6); g.lineTo(18, 7); g.lineTo(25, 14); g.closePath(); g.fill();
      break;
    case 'seeds':
      g.fillStyle = '#7a9a2a';
      for (const [x, y] of [[10, 12], [18, 9], [14, 19], [21, 17], [8, 21]]) { g.beginPath(); g.ellipse(x, y, 3, 2, 0.6, 0, Math.PI * 2); g.fill(); }
      break;
    case 'wheat':
      g.strokeStyle = '#c9a63a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(8, 27); g.lineTo(22, 6); g.moveTo(14, 27); g.lineTo(24, 12); g.stroke();
      g.fillStyle = '#e8c850';
      for (const [x, y] of [[22, 6], [20, 9], [18, 12], [24, 12], [22, 15]]) { g.beginPath(); g.ellipse(x, y, 3, 1.6, -0.8, 0, Math.PI * 2); g.fill(); }
      break;
    case 'carrot':
      g.fillStyle = '#f08a1e';
      g.beginPath(); g.moveTo(8, 26); g.lineTo(11, 12); g.lineTo(20, 18); g.closePath(); g.fill();
      g.fillStyle = '#3fae46';
      g.beginPath(); g.ellipse(21, 11, 5, 2.5, -0.6, 0, Math.PI * 2); g.fill();
      break;
    case 'bread':
      g.fillStyle = '#c98a3e';
      g.beginPath(); g.ellipse(16, 17, 12, 7, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#8a5a20'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(10, 13); g.lineTo(12, 20); g.moveTo(16, 11); g.lineTo(17, 23); g.moveTo(22, 13); g.lineTo(21, 20); g.stroke();
      break;
    case 'meat':
      g.fillStyle = '#f0e6d2';                       // the bone
      g.fillRect(19, 20, 9, 3);
      g.beginPath(); g.arc(28, 20, 2, 0, Math.PI * 2); g.arc(28, 24, 2, 0, Math.PI * 2); g.fill();
      g.fillStyle = it.color;
      g.beginPath(); g.ellipse(14, 14, 9, 7, 0.7, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.25)';
      g.beginPath(); g.ellipse(11, 11, 3, 2, 0.7, 0, Math.PI * 2); g.fill();
      break;
    case 'leather':
      g.fillStyle = '#a0643a';
      g.beginPath(); g.moveTo(6, 8); g.lineTo(26, 8); g.lineTo(24, 14); g.lineTo(26, 26); g.lineTo(6, 26); g.lineTo(8, 14); g.closePath(); g.fill();
      break;
    case 'feather':
      g.fillStyle = '#f4f4f4';
      g.beginPath(); g.moveTo(7, 26); g.quadraticCurveTo(10, 6, 26, 5); g.quadraticCurveTo(24, 20, 7, 26); g.fill();
      g.strokeStyle = '#bdbdbd'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(7, 26); g.lineTo(23, 8); g.stroke();
      break;
    case 'string':
      g.strokeStyle = '#eeeeee'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(6, 24); g.bezierCurveTo(12, 4, 18, 28, 26, 8); g.stroke();
      break;
    case 'fishingrod':
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(6, 27); g.lineTo(24, 7); g.stroke();
      g.strokeStyle = '#eeeeee'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(24, 7); g.lineTo(27, 24); g.stroke();
      g.fillStyle = '#d62b2b';
      g.beginPath(); g.arc(27, 25, 2.5, 0, Math.PI * 2); g.fill();
      break;
    case 'fish':
      g.fillStyle = it.color;
      g.beginPath(); g.ellipse(14, 16, 10, 6, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(23, 16); g.lineTo(29, 9); g.lineTo(29, 23); g.closePath(); g.fill();
      g.fillStyle = '#111111';
      g.beginPath(); g.arc(9, 14, 1.4, 0, Math.PI * 2); g.fill();
      break;
    case 'pickaxe':
    case 'hoe':
    case 'sword':
    case 'axe':
    case 'battleaxe':
    case 'shovel': {
      // a brown handle from bottom-left to top-right, and the tool's head in its material colour
      g.strokeStyle = '#7a5230'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(7, 26); g.lineTo(it.shape === 'sword' ? 12 : 22, it.shape === 'sword' ? 21 : 10); g.stroke();
      g.fillStyle = it.color; g.strokeStyle = it.color; g.lineWidth = 4;
      if (it.shape === 'pickaxe') { g.beginPath(); g.moveTo(9, 8); g.quadraticCurveTo(20, 2, 27, 15); g.stroke(); }
      if (it.shape === 'battleaxe') { g.beginPath(); g.moveTo(16, 4); g.lineTo(27, 5); g.lineTo(28, 15); g.lineTo(20, 12); g.closePath(); g.fill(); g.beginPath(); g.moveTo(14, 14); g.lineTo(6, 14); g.lineTo(9, 21); g.lineTo(16, 18); g.closePath(); g.fill(); }
      if (it.shape === 'axe') { g.beginPath(); g.moveTo(16, 6); g.lineTo(26, 6); g.lineTo(27, 16); g.lineTo(20, 13); g.closePath(); g.fill(); }
      if (it.shape === 'hoe') { g.beginPath(); g.moveTo(12, 8); g.lineTo(26, 8); g.stroke(); g.beginPath(); g.moveTo(24, 8); g.lineTo(24, 14); g.stroke(); }
      if (it.shape === 'shovel') { g.beginPath(); g.ellipse(23, 8, 5, 6, 0.8, 0, Math.PI * 2); g.fill(); }
      if (it.shape === 'sword') {
        g.beginPath(); g.moveTo(12, 20); g.lineTo(27, 5); g.stroke();
        g.strokeStyle = '#5a3a20'; g.lineWidth = 3; g.beginPath(); g.moveTo(9, 17); g.lineTo(15, 23); g.stroke();
      }
      break;
    }
    case 'flint':
      g.fillStyle = '#3a3a40';
      g.beginPath(); g.moveTo(8, 22); g.lineTo(13, 8); g.lineTo(23, 12); g.lineTo(25, 22); g.lineTo(16, 26); g.closePath(); g.fill();
      g.fillStyle = '#6a6a74';
      g.beginPath(); g.moveTo(13, 8); g.lineTo(23, 12); g.lineTo(16, 16); g.closePath(); g.fill();
      break;
    case 'flintsteel':
      g.fillStyle = '#d8d8dc';
      g.fillRect(5, 17, 14, 8);
      g.fillStyle = '#3a3a40';
      g.fillRect(8, 20, 8, 2);
      g.beginPath(); g.moveTo(17, 6); g.lineTo(24, 8); g.lineTo(26, 16); g.lineTo(19, 18); g.closePath(); g.fill();
      g.fillStyle = '#ff9a2a';
      g.beginPath(); g.arc(25, 7, 3, 0, Math.PI * 2); g.fill();
      break;
    case 'pearl':
      g.fillStyle = it.color;
      g.beginPath(); g.arc(16, 16, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.arc(12, 12, 3, 0, Math.PI * 2); g.fill();
      if (it.eye) {                       // the Eye of Ender: a dark pupil with a green iris
        g.fillStyle = '#0b3a2c'; g.beginPath(); g.arc(17, 17, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#c8ff9a'; g.beginPath(); g.arc(17, 17, 2, 0, Math.PI * 2); g.fill();
      }
      break;
    case 'rod':
      g.strokeStyle = '#e08a1e'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(8, 26); g.lineTo(25, 7); g.stroke();
      g.strokeStyle = '#ffd24a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(8, 26); g.lineTo(25, 7); g.stroke();
      break;
    case 'wand':
      g.strokeStyle = '#6b4a2b'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(7, 27); g.lineTo(21, 13); g.stroke();
      g.fillStyle = it.color;
      g.beginPath(); g.moveTo(24, 4); g.lineTo(29, 9); g.lineTo(24, 16); g.lineTo(19, 9); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath(); g.moveTo(24, 4); g.lineTo(26, 8); g.lineTo(22, 8); g.closePath(); g.fill();
      break;
    case 'book':
      g.fillStyle = it.color;
      g.fillRect(7, 5, 18, 22);
      g.fillStyle = '#f3ead0';
      g.fillRect(9, 7, 15, 18);
      g.fillStyle = it.color;
      g.fillRect(9, 7, 4, 18);
      g.fillStyle = '#ffffff';
      if (it.smile) { g.fillRect(16, 12, 2, 2); g.fillRect(21, 12, 2, 2); g.fillRect(16, 18, 7, 2); }
      else { g.beginPath(); g.moveTo(19, 11); g.lineTo(21, 16); g.lineTo(26, 16); g.lineTo(22, 19); g.lineTo(24, 24); g.lineTo(19, 21); g.lineTo(14, 24); g.lineTo(16, 19); g.lineTo(12, 16); g.lineTo(17, 16); g.closePath(); g.fillStyle = it.color; g.fill(); }
      break;
    case 'blueprint':
      g.fillStyle = '#2a6fd0';
      g.fillRect(5, 6, 22, 20);
      g.strokeStyle = '#bfe0ff'; g.lineWidth = 1;
      g.strokeRect(10.5, 14.5, 12, 9);
      g.beginPath(); g.moveTo(9.5, 14.5); g.lineTo(16.5, 8.5); g.lineTo(23.5, 14.5); g.moveTo(14.5, 23.5); g.lineTo(14.5, 18.5); g.lineTo(18.5, 18.5); g.lineTo(18.5, 23.5); g.stroke();
    case 'snowball':
      g.fillStyle = '#e8f1fb';
      g.beginPath(); g.arc(16, 16, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(12, 12, 4, 0, Math.PI * 2); g.fill();
      break;
    case 'scroll':
      g.fillStyle = '#f0e0b0';
      g.fillRect(7, 7, 18, 18);
      g.fillStyle = '#c9a050';
      g.fillRect(5, 5, 22, 4); g.fillRect(5, 23, 22, 4);
      g.fillStyle = '#8a5a2b';
      g.fillRect(10, 12, 12, 2); g.fillRect(10, 16, 9, 2);
      break;
    case 'apple':
      g.fillStyle = '#d02828';
      g.beginPath(); g.arc(13, 18, 8, 0, Math.PI * 2); g.arc(19, 18, 8, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#6b4a2b'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(16, 11); g.lineTo(17, 5); g.stroke();
      g.fillStyle = '#4caf3a';
      g.beginPath(); g.ellipse(21, 7, 4, 2, 0.5, 0, Math.PI * 2); g.fill();
    case 'paint':
      g.fillStyle = '#6b4a2b'; g.fillRect(9, 12, 14, 14);
      g.fillStyle = '#ffe85a'; g.fillRect(11, 8, 10, 6);
      g.fillStyle = '#fff8b0'; g.fillRect(13, 10, 4, 2);
      break;
    case 'hook':
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(5, 27); g.lineTo(16, 16); g.stroke();
      g.strokeStyle = '#e0e0e0'; g.lineWidth = 3;
      g.beginPath(); g.arc(21, 11, 7, Math.PI * 0.9, Math.PI * 2.1); g.stroke();
      break;
    case 'board':
      g.fillStyle = '#2a1840'; g.beginPath(); g.ellipse(16, 17, 13, 6, -0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ff7a1a'; g.beginPath(); g.ellipse(16, 17, 8, 2.5, -0.3, 0, Math.PI * 2); g.fill();
      break;
    case 'weatherwand':
      g.strokeStyle = '#5a3a20'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(6, 27); g.lineTo(21, 12); g.stroke();
      g.fillStyle = '#9ad8ff'; g.beginPath(); g.arc(23, 10, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(21, 8, 2, 2);
    case 'cart':
      g.fillStyle = '#9a9aa2';
      g.beginPath(); g.moveTo(4, 10); g.lineTo(28, 10); g.lineTo(24, 22); g.lineTo(8, 22); g.closePath(); g.fill();
      g.fillStyle = '#5a5a62'; g.fillRect(6, 10, 20, 3);
      g.fillStyle = '#2a2a30';
      g.beginPath(); g.arc(11, 25, 3, 0, Math.PI * 2); g.arc(21, 25, 3, 0, Math.PI * 2); g.fill();
      break;
    case 'jetpack':
      g.fillStyle = '#c9c9d0'; g.fillRect(6, 6, 8, 18); g.fillRect(18, 6, 8, 18);
      g.fillStyle = '#d0201f'; g.fillRect(6, 6, 8, 4); g.fillRect(18, 6, 8, 4);
      g.fillStyle = '#ff9a2a';
      g.beginPath(); g.moveTo(7, 24); g.lineTo(13, 24); g.lineTo(10, 30); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(19, 24); g.lineTo(25, 24); g.lineTo(22, 30); g.closePath(); g.fill();
      break;
    case 'map':
      g.fillStyle = '#e8d49a';
      g.fillRect(6, 5, 20, 22);
      g.strokeStyle = '#7a5a2b'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(6, 12); g.lineTo(26, 12); g.moveTo(6, 20); g.lineTo(26, 20); g.stroke();
      break;
  }
  cache[ckey] = c;
  return c;
}
