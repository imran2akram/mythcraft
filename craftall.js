// Craft anything: a simple recipe for every block and item that had none (ores, plants, terrain, mob drops, gems, hunter
// gear...). Ingredients are looked up by name (so the merge renumbering cannot break them). Rules of thumb: an ore is
// 8 rock around the thing it gives; raw things come back out of the block 1 for 1; dyes colour things; decorations come
// from their base block. Anything left out on purpose is in `excludedReason` below. Same recipe shape as recipes.js.
import { BLOCKS } from './blocks.js';
import { isValidId, itemName } from './items.js';

// ---------- name lookup ----------
// 'Name' is an item if one has that name, else a block; 'b:Name' forces a block.
const ITEM_ID = new Map(), BLOCK_ID = new Map();
BLOCKS.forEach((b, id) => { if (id > 0 && b && b.name && !BLOCK_ID.has(b.name)) BLOCK_ID.set(b.name, id); });
for (let id = 1000; id < 2400; id++) if (isValidId(id) && !ITEM_ID.has(itemName(id))) ITEM_ID.set(itemName(id), id);
export function idOf(name) {
  const forced = name.startsWith('b:');
  const n = forced ? name.slice(2) : name;
  const id = forced ? BLOCK_ID.get(n) : ITEM_ID.get(n) ?? BLOCK_ID.get(n);
  if (!id) throw new Error(`craftall.js: no block or item called "${name}"`);
  return id;
}

// ---------- recipe builders ----------
export const CRAFTALL_RECIPES = [];
const add = r => CRAFTALL_RECIPES.push(r);
const S = (out, ins, n = 1) => add({ station: ins.length <= 4 ? 'hand' : 'crafting', shapeless: ins.map(idOf), out: [idOf(out), n] });      // any order
const P = (out, pattern, key, n = 1) => {                                                                                            // a shape
  const k = {};
  for (const [c, name] of Object.entries(key)) k[c] = idOf(name);
  add({ station: pattern.length <= 2 && pattern.every(r => r.length <= 2) ? 'hand' : 'crafting', pattern, key: k, out: [idOf(out), n] });
};
const RING = (out, rock, core, n = 1) => P(out, ['RRR', 'RCR', 'RRR'], { R: rock, C: core }, n);      // ores: 8 rock around the thing they give
const FROM = (out, from, n = 1) => S(out, [from], n);                                                 // 1 for 1 (or n)
const COLORS = ['White', 'Orange', 'Magenta', 'Light Blue', 'Yellow', 'Lime', 'Pink', 'Gray', 'Light Gray', 'Cyan', 'Purple', 'Blue', 'Brown', 'Green', 'Red', 'Black'];
const ARMOUR = [['MMM', 'M.M'], ['M.M', 'MMM', 'MMM'], ['MMM', 'M.M', 'M.M'], ['M.M', 'M.M']];

// ---------- ores and raw things ----------
RING('Coal Ore', 'Cobblestone', 'Coal'); FROM('Coal', 'Coal Ore');
RING('Iron Ore', 'Cobblestone', 'Iron Ingot'); FROM('Raw Iron', 'Iron Ore');
RING('Diamond Ore', 'Cobblestone', 'Diamond'); FROM('Diamond', 'Diamond Ore');
RING('Redstone Ore', 'Cobblestone', 'Redstone Dust'); FROM('Redstone Dust', 'Redstone Ore');
RING('Gold Ore', 'Cobblestone', 'Gold Ingot'); FROM('Raw Gold', 'Gold Ore');
RING('Copper Ore', 'Cobblestone', 'Copper Ingot'); FROM('Raw Copper', 'Copper Ore');
RING('Crystal Ore', 'Cobblestone', 'Magic Crystal'); FROM('Magic Crystal', 'Crystal Ore');
RING('Emerald Ore', 'Cobblestone', 'Emerald');
RING('Nether Quartz Ore', 'Netherrack', 'Nether Quartz'); FROM('Nether Quartz', 'Nether Quartz Ore');
RING('Moon Cheese Ore', 'Moon Rock', 'Moon Cheese'); FROM('Moon Cheese', 'Moon Cheese Ore');
RING('Ancient Debris', 'Netherrack', 'Netherite Scrap');

// ---------- terrain and plants ----------
FROM('Cobblestone', 'Stone');
S('Grass', ['Dirt', 'Wheat Seeds']);
S('Dirt', ['Leaves', 'Leaves', 'Sand'], 2);
FROM('Sand', 'Sandstone', 4);
S('Wood', ['Planks', 'Planks', 'Planks', 'Planks', 'Stick']);
S('Leaves', ['Stick', 'Wheat Seeds'], 2);
P('Snow', ['SS', 'SS'], { S: 'Snowball' });
P('Snowball', ['S', 'S'], { S: 'Snow' }, 8);
S('Cactus', ['Green Dye', 'Sand']);
S('Gravel', ['Cobblestone', 'Sand'], 2); FROM('Flint', 'Gravel');
S('Netherrack', ['Cobblestone', 'Blaze Powder'], 2);
S('Soul Sand', ['Sand', 'Coal']);
P('Glowstone', ['RG', 'GR'], { R: 'Redstone Dust', G: 'Gold Ingot' });
S('Obsidian', ['Lava Bucket', 'Water Bucket']);
S('Deepslate', ['Stone', 'Black Dye']); S('Cobbled Deepslate', ['Cobblestone', 'Black Dye', 'Black Dye']);
S('Sculk', ['Deepslate', 'Soul Sand']); S('Sculk Sensor', ['Sculk', 'Redstone Dust']);
P('Soul Lantern', ['.I.', 'SGS'], { I: 'Iron Ingot', S: 'Soul Sand', G: 'Glowstone' });
S('Ender Pearl', ['Obsidian', 'Blaze Powder']);
S('End Stone', ['Cobblestone', 'Ender Pearl'], 2);
P('Blaze Rod', ['B', 'B'], { B: 'Blaze Powder' });
P('Wool', ['SSS', 'SSS'], { S: 'String' });
P('Gold Block', ['GGG', 'GGG', 'GGG'], { G: 'Gold Ingot' });
S('Marble', ['Nether Quartz', 'Cobblestone'], 2);
S('Cloud', ['Snow', 'Feather']);
S('Moss Block', ['Leaves', 'Dirt']);
S('Mossy Bricks', ['Stone Bricks', 'Moss Block']); S('Mossy Cobblestone', ['Cobblestone', 'Moss Block']);
P('b:Shield', ['PIP', 'PIP', '.P.'], { P: 'Planks', I: 'Iron Ingot' });
S('Pink Flowers', ['Wheat Seeds', 'Pink Dye']); S('Yellow Flowers', ['Wheat Seeds', 'Yellow Dye']);
S('Jade', ['Emerald', 'Cobblestone'], 2);
S('Clay Brick', ['Dirt', 'Sand'], 2); S('Blue Glazed Brick', ['Clay Brick', 'Blue Dye']);
S('Purple Roof', ['Planks', 'Purple Dye']);
for (const [out, dye] of [['Red Block', 'Red Dye'], ['Blue Block', 'Blue Dye'], ['Yellow Block', 'Yellow Dye'], ['Black Block', 'Black Dye']]) S(out, ['Cobblestone', 'Cobblestone', dye], 2);
S('Dark Prismarine', ['Stone Bricks', 'Black Dye']);
S('Mycelium', ['Dirt', 'Purple Dye']); S('Mushroom Stem', ['Planks', 'White Dye']); S('Brown Mushroom Cap', ['Mushroom Stem', 'Brown Dye']);
S('Bouncy Mushroom', ['Mushroom Stem', 'Slimeball']);
P('Packed Ice', ['II', 'II'], { I: 'Ice' }); S('Ice', ['Snow', 'Water Bottle']);
for (const [out, dye] of [['Red Terracotta', 'Red Dye'], ['Orange Terracotta', 'Orange Dye'], ['Yellow Terracotta', 'Yellow Dye'], ['White Terracotta', 'White Dye']]) S(out, ['Clay Brick', dye, dye]);
S('Bamboo', ['Stick', 'Green Dye'], 2);
S('Frosting', ['Snow', 'Pink Dye']); S('Chocolate', ['Cocoa Beans', 'Brown Dye']);
S('Candy Cane Block', ['Red Dye', 'White Dye']); S('Pink Lollipop', ['Stick', 'Pink Dye']); S('Blue Lollipop', ['Stick', 'Blue Dye']);
S('Basalt', ['Stone', 'Coal']);
S('Blue Crystal', ['Magic Crystal', 'Blue Dye']); S('Pink Crystal', ['Magic Crystal', 'Pink Dye']);
S('Calcite', ['Stone', 'White Dye']);
S('Budding Amethyst', ['Amethyst Block', 'Magic Crystal']); S('Amethyst Cluster', ['Amethyst Block', 'Amethyst Shard']);
S('Amethyst Shard', ['Magic Crystal', 'Purple Dye'], 2);
S('Glow Berries', ['Wheat Seeds', 'Glow Paint']); S('Azalea', ['Leaves', 'Pink Dye']);
S('Dripstone Block', ['Stone', 'Water Bottle']); FROM('Pointed Dripstone (up)', 'Dripstone Block', 2); P('Pointed Dripstone (down)', ['D', 'D'], { D: 'Dripstone Block' }, 4);
S('Exposed Copper', ['Copper Block', 'Water Bottle']); S('Weathered Copper', ['Exposed Copper', 'Water Bottle']); S('Oxidized Copper', ['Weathered Copper', 'Water Bottle']);
P('Purpur Block', ['CC', 'CC'], { C: 'Chorus Fruit' }, 4); P('Purpur Pillar', ['P', 'P'], { P: 'Purpur Block' }, 2);
S('Chorus Plant', ['Chorus Fruit', 'Stick']); S('Chorus Flower', ['Chorus Fruit', 'Pink Dye']);
S('Moon Rock', ['Stone', 'Nether Quartz']); FROM('Moon Dust', 'Moon Rock', 2);
S('Dark Planks', ['Planks', 'Black Dye']);
P('Village Bell', ['.S.', 'GGG', 'GGG'], { S: 'Stick', G: 'Gold Ingot' });
S('Dark Log', ['Wood', 'Black Dye']);
S('Sea Lantern', ['Prismarine Shard', 'Prismarine Shard', 'Glowstone']);
S('Pumpkin', ['Wheat Seeds', 'Orange Dye', 'Stick']);
S('Dirt Path', ['Dirt', 'Gravel']);
P('Hay Bale', ['WWW', 'WWW', 'WWW'], { W: 'Wheat' }); FROM('Wheat', 'Hay Bale', 9);
S('Pressure Plate', ['Planks', 'Planks']);
S('Arrow Dispenser', ['Dispenser', 'Arrow']);
P('Cobweb', ['SSS', 'S.S', 'SSS'], { S: 'String' });
P('Bee Nest', ['PPP', 'HHH', '.P.'], { P: 'Planks', H: 'Honeycomb' });
for (const [out, dye] of [['Pink Coral Block', 'Pink Dye'], ['Blue Coral Block', 'Blue Dye'], ['Orange Coral Block', 'Orange Dye'], ['Purple Coral Block', 'Purple Dye']]) S(out, ['Sand', 'Sand', dye], 2);
S('Kelp', ['Green Dye', 'Water Bottle']);
S('Torchflower', ['Torchflower Seeds', 'Orange Dye']); S('Pitcher Plant', ['Pitcher Pod', 'Blue Dye']);
COLORS.forEach(c => S(`${c} Concrete`, ['Sand', 'Gravel', `${c} Dye`], 4));
S('Suspicious Sand', ['Sand', 'Bone']); S('Suspicious Gravel', ['Gravel', 'Bone']);
S('Birch Log', ['Wood', 'White Dye']); S('Spruce Log', ['Wood', 'Brown Dye']); S('Acacia Log', ['Wood', 'Orange Dye']);
S('Mangrove Log', ['Wood', 'Red Dye']); S('Pale Oak Log', ['Wood', 'Light Gray Dye']); S('Mangrove Roots', ['Mangrove Log', 'Dirt']);
S('Birch Leaves', ['Leaves', 'Yellow Dye']); S('Acacia Leaves', ['Leaves', 'Orange Dye']);
S('Mangrove Leaves', ['Leaves', 'Red Dye']); S('Pale Oak Leaves', ['Leaves', 'Light Gray Dye']);
S('Pale Moss Block', ['Moss Block', 'White Dye']); S('Mud', ['Dirt', 'Water Bottle']);
S('Crimson Nylium', ['Netherrack', 'Red Dye']); S('Warped Nylium', ['Netherrack', 'Cyan Dye']);
S('Crimson Stem', ['Wood', 'Red Dye', 'Netherrack']); S('Warped Stem', ['Wood', 'Cyan Dye', 'Netherrack']);
S('Nether Wart Block', ['Netherrack', 'Red Dye', 'Red Dye']); S('Warped Wart Block', ['Netherrack', 'Cyan Dye', 'Cyan Dye']);
S('Shroomlight', ['Glowstone', 'Brown Mushroom Cap']);
S('Blackstone', ['Cobblestone', 'Black Dye']); S('Gilded Blackstone', ['Blackstone', 'Gold Ingot']);
S('Dream Pink Rock', ['Cloud', 'Pink Dye']); S('Dream Blue Rock', ['Cloud', 'Blue Dye']); S('Dream Mint Rock', ['Cloud', 'Green Dye']);
S('Glowing Ground', ['Dirt', 'Glow Paint']); S('Beanstalk', ['Bamboo', 'Wheat Seeds']); S('Beanstalk Vine', ['Beanstalk', 'Stick']);
S('Upside-down Grass', ['Grass', 'Purple Dye']);
S('Mars Dust', ['Sand', 'Red Dye']); S('Mars Rock', ['Stone', 'Red Dye']);
P('Statue', ['.C.', 'CCC', 'C.C'], { C: 'Cobblestone' });
S('Ship Cannon', ['Cannon', 'Planks']);
S('Enchanted Leaves', ['Leaves', 'Magic Crystal']);
[['Red', 'Red Dye'], ['Blue', 'Blue Dye'], ['Green', 'Green Dye'], ['Gold', 'Yellow Dye']].forEach(([c, dye]) => S(`Guild Banner (${c})`, ['Banner', dye]));

// ---------- food and farm ----------
S('Wheat Seeds', ['Grass'], 2);
S('Carrot', ['Wheat Seeds', 'Orange Dye']); S('Potato', ['Wheat Seeds', 'Brown Dye']); S('Apple', ['Wheat Seeds', 'Red Dye', 'Leaves']);
S('Raw Beef', ['Wheat', 'Red Dye', 'Brown Dye']); S('Raw Porkchop', ['Wheat', 'Red Dye', 'Pink Dye']);
S('Raw Chicken', ['Wheat', 'Red Dye', 'White Dye']); S('Raw Mutton', ['Wheat', 'Red Dye', 'Light Gray Dye']); S('Raw Fish', ['Kelp', 'Blue Dye']);
S('Rice', ['Wheat', 'White Dye']); S('Corn', ['Wheat', 'Yellow Dye']); S('Cocoa Beans', ['Wheat', 'Brown Dye']); S('Lemon', ['Apple', 'Yellow Dye']);
S('Honeycomb', ['Yellow Dye', 'Wheat Seeds', 'Stick']); S('Honey Bottle', ['Glass Bottle', 'Honeycomb']);
S('Torchflower Seeds', ['Wheat Seeds', 'Yellow Dye', 'Yellow Dye']); S('Pitcher Pod', ['Wheat Seeds', 'Blue Dye']); S('Chorus Fruit', ['Wheat Seeds', 'Purple Dye']);
// Recipe Cards: paper (planks) and ink (coal) around the dish they teach (card id = dish id + 20).
for (let id = 1410; id < 1430; id++) {
  const dish = itemName(id - 20);
  if (isValidId(id) && itemName(id).startsWith('Recipe Card: ') && itemName(id).endsWith(dish)) add({ station: 'hand', shapeless: [idOf('Planks'), idOf('Coal'), id - 20], out: [id, 1] });
}

// ---------- mob drops and things from them ----------
S('Leather', ['Wool', 'Wool', 'Brown Dye']); S('Feather', ['String', 'White Dye']); S('Bone', ['Cobblestone', 'White Dye']);
S('Slimeball', ['Green Dye', 'Honey Bottle']); S('Sea Pearl', ['Ender Pearl', 'Blue Dye']);
S('Prismarine Shard', ['Nether Quartz', 'Cyan Dye'], 2);
P('Trident', ['PPP', '.S.', '.S.'], { P: 'Prismarine Shard', S: 'Stick' });
S('Water Bottle', ['Glass Bottle', 'Snow']); S('Water Bucket', ['Bucket', 'Snow']); S('Lava Bucket', ['Bucket', 'Magma Block']);
S('Clue Scroll', ['Map', 'Coal']);
S('Spell Book: Levitate', ['Bookshelf', 'Feather']); S('Spell Book: Night Vision', ['Bookshelf', 'Glowstone']); S('Spell Book: Speed', ['Bookshelf', 'Blaze Powder']);
S('Arrow Pottery Sherd', ['Clay Brick', 'Arrow']); S('Heart Pottery Sherd', ['Clay Brick', 'Red Dye']);
S('Sun Pottery Sherd', ['Clay Brick', 'Yellow Dye']); S('Snort Pottery Sherd', ['Clay Brick', 'Orange Dye']);
S('Ruby', ['Red Dye', 'Diamond']); S('Sapphire', ['Blue Dye', 'Diamond']); S('Topaz', ['Yellow Dye', 'Diamond']);

// ---------- Hunter Loadout gear ----------
S('Light-Speed Bow', ['Bow', 'Glowstone', 'Diamond']); S('Triple-shot Bow', ['Bow', 'Bow', 'Bow']);
S('Explosive Crossbow', ['Crossbow', 'TNT']); S('Ice Bow', ['Bow', 'Packed Ice']); S('Radar Compass', ['Compass', 'Emerald']);
P('Spear', ['F', 'S', 'S'], { F: 'Flint', S: 'Stick' }); P('Scythe', ['FF', '.S', '.S'], { F: 'Flint', S: 'Stick' });
P('War Hammer', ['IIS', 'III', '.S.'], { I: 'Iron Ingot', S: 'Stick' }); P('Twin Daggers', ['I.I', 'S.S'], { I: 'Iron Ingot', S: 'Stick' });
for (const [set, mat] of [['Shadow', 'Obsidian'], ['Storm', 'Blue Block'], ['Frost', 'Packed Ice']]) {
  ['Helmet', 'Chestplate', 'Leggings', 'Boots'].forEach((piece, i) => P(`${set} ${piece}`, ARMOUR[i], { M: mat }));
}

// ---------- left out on purpose ----------
const STATE_RE = /\((on|open|lit|off|hit|tripped|sees you|stage \d|curve [NS][EW]|east-west|east-west on|\d+)\)$/;
const TECHNICAL = new Set(['Water', 'Lava', 'Nether Portal', 'End Portal', 'End Gateway', 'Moon Portal', 'Upside-down Portal', 'Dream Portal', 'Crystal Portal', 'Bedrock Portal', 'Glowing Bedrock', 'Bedrock Bricks', 'Platform Portal',
  'Piston Arm', 'Tripwire', 'b:Redstone Dust', 'Bedrock', 'Reinforced Deepslate', 'End Portal Frame', 'End Portal Frame (eye)', 'Lit Candle', 'Farmland', 'Vault']);
const TROPHIES = new Set(['Dragon Egg', 'Dragon Head', 'Hydra Altar', 'Kraken Tooth', 'Hydra Scale', 'Scute', 'Phoenix Feather', 'Elytra', 'Shulker Shell',
  'Ice Dragon Scale', 'Slime Crown', 'Totem of Undying', 'Heart of the Sea', 'Bedrock Shard', 'Time Shard', 'Sniffer Egg', 'Treasure Map', 'Trial Key', 'Enchanted Book', 'Carried Build', 'Platform Star']);
// Why a block or item has no recipe ('' = it should have one). `name` is the block or item name; `isBlock` tells apart a block from an item with the same name.
export function excludedReason(name, isBlock) {
  if (STATE_RE.test(name) || TECHNICAL.has(name) || (isBlock && TECHNICAL.has(`b:${name}`))) return 'technical block or a state of another block (portals, fluids, bedrock, powered/open/stage variants)';
  if (isBlock && /Chest$|^Buried Treasure$/.test(name)) return 'loot container found in structures (breaking it gives a normal Chest)';
  if (TROPHIES.has(name)) return 'boss, rare mob drop or loot that stays a drop';
  if (!isBlock && (/ Orb$/.test(name) || /^Bucket of /.test(name))) return 'a caught creature (found by catching it)';
  return '';
}
