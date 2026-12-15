import * as THREE from 'three';
import { NEW_B, NEW_BLOCKS, WORLD_TILE_NAMES, WORLD_COLORS, paintWorldTile } from './worldblocks.js';
import { EB, END_BLOCKS, END_TILE_NAMES, END_COLORS, paintEndTile } from './endblocks.js';
import { LB, LEGEND_BLOCKS, LEGEND_TILE_NAMES, LEGEND_COLORS, paintLegendTile } from './legendblocks.js';
import { FB, FIGHT_BLOCKS, FIGHT_TILE_NAMES, FIGHT_COLORS, paintFightTile } from './fightblocks.js';
import { SB, STRUCT_BLOCKS, STRUCT_TILE_NAMES, STRUCT_COLORS, paintStructTile } from './structblocks.js';
import { EXTRA_B, EXTRA_BLOCKS, EXTRA_TILE_NAMES, EXTRA_COLORS, paintExtraTile } from './extrasblocks.js';
import { CREATURE_B, CREATURE_BLOCKS, CREATURE_TILE_NAMES, CREATURE_COLORS, paintCreatureTile } from './creatureblocks.js';
import { BUILD_B, BUILD_BLOCKS, BUILD_TILE_NAMES, BUILD_COLORS, paintBuildTile } from './buildblocks.js';
import { TOOL_B, TOOL_BLOCKS, TOOL_TILE_NAMES, TOOL_COLORS, paintToolTile } from './toolblocks.js';
import { MCP_B, MCP_BLOCKS, MCP_TILE_NAMES, MCP_COLORS, paintMcpTile } from './mcplacesblocks.js';
import { RB, RS_BLOCKS, RS_TILE_NAMES, RS_COLORS, paintRsTile } from './redstoneblocks.js';
import { MYTH_B, MYTH_BLOCKS, MYTH_TILE_NAMES, MYTH_COLORS, paintMythTile } from './mythblocks.js';
import { K6_B, K6_BLOCKS, K6_TILE_NAMES, K6_COLORS, paintK6Tile } from './k6blocks.js';
import { STORE_B, STORE_BLOCKS, STORE_TILE_NAMES, STORE_COLORS, FURNITURE_ICONS, FURNITURE, paintStoreTile } from './storeblocks.js';
import { FORGE_B, FORGE_BLOCKS, FORGE_TILE_NAMES, FORGE_COLORS, paintForgeTile } from './forgeblocks.js';
import { K1_B, K1_BLOCKS, K1_TILE_NAMES, K1_COLORS, paintK1Tile } from './k1blocks.js';
import { TRAP_B, TRAP_BLOCKS, TRAP_TILE_NAMES, TRAP_COLORS, paintTrapTile } from './trapblocks.js';
import { K4_B, K4_BLOCKS, K4_TILE_NAMES, K4_COLORS, paintK4Tile } from './k4blocks.js';
import { K8_B, K8_BLOCKS, K8_TILE_NAMES, K8_COLORS, paintK8Tile } from './k8blocks.js';
import { K9_B, K9_BLOCKS, K9_TILE_NAMES, K9_COLORS, paintK9Tile } from './k9blocks.js';
import { K10_B, K10_BLOCKS, K10_TILE_NAMES, K10_COLORS, paintK10Tile } from './k10blocks.js';
import { PLAT_B, PLAT_BLOCKS, FIRST_ID as PLAT_FIRST_ID, PLAT_TILE_NAMES, PLAT_COLORS, paintPlatformTile } from './platformblocks.js';      // the Platform World (platformblocks.js)
import { VOID_B, VOID_BLOCKS, FIRST_ID as VOID_FIRST_ID, drawVoidBlockIcon } from './voidblocks.js';
import { BED_B, BED_BLOCKS, BED_TILE_NAMES, BED_COLORS, BED_UNBREAKABLE, paintBedrockTile } from './bedrockblocks.js';      // the Bedrock Dimension (bedrockblocks.js)      // the Void Block (one per world, in the Nether)
import { MB, MACHINE_BLOCKS, MACHINE_TILES, MACHINE_COLORS, paintMachineTile } from './machineblocks.js';

// Ids: blocks are 1..ITEM_BASE-1 (chunks store them as Uint16), items start at ITEM_BASE (see items.js).
export const ITEM_BASE = 1000;
export const isBlock = id => id > 0 && id < ITEM_BASE;

// Block types. Index = block id stored in the world.
export const B = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4, WOOD: 5, LEAVES: 6, PLANKS: 7,
  WATER: 8, SNOW: 9, CACTUS: 10, COAL: 11, IRON: 12, DIAMOND: 13, COBBLE: 14,
  CRAFTING: 15, CARTOGRAPHY: 16, FLETCHING: 17, SMITHING: 18,
  CHEST: 19, BED: 20, BOOKSHELF: 21, BARREL: 22,
  REDSTONE_ORE: 23, LEVER_OFF: 24, LEVER_ON: 25, WIRELESS_TX: 26, WIRELESS_RX_OFF: 27, WIRELESS_RX_ON: 28,
  TRIAL_SPAWNER: 29, END_ALTAR: 30, WITHER_ALTAR: 31,
  BEDROCK: 32, DEEPSLATE: 33, COBBLED_DEEPSLATE: 34, DEEPSLATE_BRICKS: 35, DEEPSLATE_TILES: 36,
  SCULK: 37, SCULK_SENSOR: 38, SOUL_LANTERN: 39, REINFORCED_DEEPSLATE: 40, ANCIENT_CHEST: 41,
  OBSIDIAN: 42, GRAVEL: 43, NETHERRACK: 44, SOUL_SAND: 45, GLOWSTONE: 46, NETHER_QUARTZ_ORE: 47,
  NETHER_BRICKS: 48, LAVA: 49, NETHER_PORTAL: 50, RUINED_CHEST: 51,
  STONE_BRICKS: 52, END_PORTAL_FRAME: 53, END_PORTAL_FRAME_EYE: 54, END_PORTAL: 55, END_STONE: 56, DRAGON_EGG: 57,
  // survival: furnace, gold, glass, farming. Each crop has 4 growing stages (0 young, 3 ripe).
  FURNACE: 58, FURNACE_LIT: 59, GOLD_ORE: 60, GLASS: 61, FARMLAND: 62, WOOL: 63,
  WHEAT_0: 64, WHEAT_1: 65, WHEAT_2: 66, WHEAT_3: 67,
  CARROT_0: 68, CARROT_1: 69, CARROT_2: 70, CARROT_3: 71,
  POTATO_0: 72, POTATO_1: 73, POTATO_2: 74, POTATO_3: 75,
  // mythical places
  GOLD_BLOCK: 76, MARBLE: 77, CLOUD: 78, RAINBOW: 79, MOSSY_BRICKS: 80, MYTHIC_CHEST: 81, SHIELD: 82,
  FLOWER_PINK: 83, FLOWER_YELLOW: 84, SANDSTONE: 85, HIEROGLYPH: 86, JADE: 87, BLUE_BRICK: 88, CLAY_BRICK: 89,
  // magic (wizard towers and crystals)
  CRYSTAL_ORE: 90, PURPLE_ROOF: 91, WIZARD_CHEST: 92,
  TREASURE_CHEST: 93, RED_BLOCK: 94, BLUE_BLOCK: 95, YELLOW_BLOCK: 96, BLACK_BLOCK: 97,   // game modes
  // bosses: Kraken and Hydra lairs (Mossy Bricks is the Places block)
  PRISMARINE: 98, HYDRA_ALTAR: 99, LAIR_CHEST: 100,
  // decorations: banners, signs, frames, paintings and cakes are drawn as small separate meshes (deco);
  // ladders and scaffolding are drawn with the chunk. All are see-through for walking and can be aimed at (pick).
  BANNER: 101, SIGN: 102, ITEM_FRAME: 103, PAINTING: 104, LADDER: 105, SCAFFOLDING: 106, BIRTHDAY_CAKE: 107,
  ...MB,                                   // redstone machines: 108-133 (see machineblocks.js)
};
Object.assign(B, NEW_B);      // world-feature blocks (worldblocks.js) follow on from the ones above
Object.assign(B, EB);         // outer End blocks (endblocks.js) come last
Object.assign(B, LB);         // Legends blocks (legendblocks.js): the Moon, ice, pirates, slime
Object.assign(B, FB);         // netherite and fighting blocks (fightblocks.js) come after those
Object.assign(B, SB);         // structure blocks (structblocks.js) follow on from those
Object.assign(B, CREATURE_B);   // creatures blocks (creatureblocks.js) follow on from those
Object.assign(B, BUILD_B);
Object.assign(B, TOOL_B);
Object.assign(B, MCP_B);
Object.assign(B, RB);           // Redstone 2 blocks (redstoneblocks.js)
Object.assign(B, MYTH_B);       // Mythcraft places blocks (mythblocks.js): dimension portals, beanstalk
Object.assign(B, EXTRA_B);      // fun extras blocks (extrasblocks.js)
Object.assign(B, STORE_B);      // furniture, Wardrobe, Tech Pack machines (storeblocks.js)
Object.assign(B, FORGE_B);      // the Material Forge (forgeblocks.js)
Object.assign(B, K9_B);         // K9 pitches, courts, tracks, dance floors, stages (k9blocks.js)
Object.assign(B, K1_B);         // K1 doors, lifts, statues, switches, fireplaces... (k1blocks.js)
Object.assign(B, TRAP_B);       // K2 traps and redstone computer blocks (trapblocks.js)
Object.assign(B, K6_B);         // kitchen appliances, Fridge, Shop Counter, Picnic Blanket (k6blocks.js)
Object.assign(B, K4_B);         // the Fish Bowl (k4blocks.js)
Object.assign(B, K8_B);         // magic blocks: Spell Table, cauldron, circles, runes... (k8blocks.js)
Object.assign(B, K10_B);        // K10 mailbox, shop counter, bank, town hall, claims, guild hall, plinth (k10blocks.js)
Object.assign(B, VOID_B);       // Void Block (voidblocks.js): id 616
Object.assign(B, BED_B);        // Bedrock Portal Frame, Bedrock Portal, Glowing Bedrock, Bedrock Bricks (bedrockblocks.js): ids 617-620
Object.assign(B, PLAT_B);       // Platform World: frame, portal, coin, Oops Block (platformblocks.js): ids 621-624

// Blocks that can't be broken in Survival (Creative can break them) and that explosions leave alone.
export const UNBREAKABLE = new Set([B.BEDROCK, B.REINFORCED_DEEPSLATE, B.END_PORTAL_FRAME, B.END_PORTAL_FRAME_EYE, B.TREASURE_CHEST, B.END_GATEWAY]);
// Blocks that explosions (creepers, ghast fireballs) leave alone: obsidian keeps portal frames safe.
for (const id of BED_UNBREAKABLE) UNBREAKABLE.add(id);       // Glowing Bedrock and Bedrock Bricks: like Bedrock (a Netherite Pickaxe breaks them)
UNBREAKABLE.add(B.VOID_BLOCK);       // only a Bedrock Pickaxe breaks it (fighting.js canBreakUnbreakable)
export const BLASTPROOF = new Set([...UNBREAKABLE, B.OBSIDIAN, B.NETHER_PORTAL, B.END_PORTAL, B.MOON_PORTAL_FRAME, B.MOON_PORTAL, B.ANCIENT_DEBRIS,
  B.UPSIDE_FRAME, B.UPSIDE_PORTAL, B.DREAM_FRAME, B.DREAM_PORTAL, B.CRYSTAL_FRAME, B.CRYSTAL_PORTAL, B.TIME_FRAME, B.TIME_PORTAL, B.BEDROCK_FRAME, B.BEDROCK_PORTAL, B.PLATFORM_FRAME, B.PLATFORM_PORTAL]);

// The 12 crop blocks (wheat, carrot, potato; 4 stages each). They are not solid: you walk through them.
// `plant` blocks can still be pointed at, so you can harvest them.
function CROP_BLOCKS() {
  const out = [];
  for (const [name, tile] of [['Wheat', 'wheat'], ['Carrot Plant', 'carrot'], ['Potato Plant', 'potato']]) {
    for (let stage = 0; stage < 4; stage++) {
      out.push({ name: `${name} (stage ${stage + 1})`, solid: false, hard: 0.05, all: `${tile}_${stage}`, mesh: 'crop', plant: true });
    }
  }
  return out;
}

// hard = seconds-ish to mine (scaled in game). top/side/bottom/all name textures.
export const BLOCKS = [
  { name: 'Air', solid: false },
  { name: 'Grass', hard: 0.6, top: 'grass_top', side: 'grass_side', bottom: 'dirt', tintTop: true },
  { name: 'Dirt', hard: 0.5, all: 'dirt' },
  { name: 'Stone', hard: 1.5, all: 'stone' },
  { name: 'Sand', hard: 0.5, all: 'sand' },
  { name: 'Wood', hard: 2, top: 'wood_top', side: 'wood_side', bottom: 'wood_top' },
  { name: 'Leaves', hard: 0.2, all: 'leaves', tintAll: true },
  { name: 'Planks', hard: 2, all: 'planks' },
  { name: 'Water', solid: false, liquid: true, all: 'water' },
  { name: 'Snow', hard: 0.2, all: 'snow' },
  { name: 'Cactus', hard: 0.4, top: 'cactus_top', side: 'cactus_side', bottom: 'cactus_top' },
  { name: 'Coal Ore', hard: 3, all: 'coal' },
  { name: 'Iron Ore', hard: 3, all: 'iron' },
  { name: 'Diamond Ore', hard: 5, all: 'diamond' },
  { name: 'Cobblestone', hard: 2, all: 'cobble' },
  { name: 'Crafting Table', hard: 2.5, top: 'table_top', side: 'table_side', bottom: 'planks' },
  { name: 'Cartography Table', hard: 2.5, top: 'map_top', side: 'map_side', bottom: 'planks' },
  { name: 'Fletching Table', hard: 2.5, top: 'fletch_top', side: 'fletch_side', bottom: 'planks' },
  { name: 'Smithing Table', hard: 2.5, top: 'smith_top', side: 'smith_side', bottom: 'stone' },
  { name: 'Chest', hard: 2.5, top: 'planks', side: 'chest_side', bottom: 'planks' },
  { name: 'Bed', hard: 0.6, top: 'bed_top', side: 'bed_side', bottom: 'planks' },
  { name: 'Bookshelf', hard: 1.5, all: 'bookshelf' },
  { name: 'Barrel', hard: 2.5, top: 'barrel_top', side: 'barrel_side', bottom: 'barrel_top' },
  { name: 'Redstone Ore', hard: 3, all: 'redstone_ore' },
  { name: 'Lever', hard: 0.5, all: 'lever' },
  { name: 'Lever (on)', hard: 0.5, all: 'lever_on' },
  { name: 'Wireless Transmitter', hard: 2, all: 'tx' },
  { name: 'Wireless Receiver', hard: 1, all: 'rx_off' },
  { name: 'Wireless Receiver (on)', hard: 1, all: 'rx_on' },
  { name: 'Trial Spawner', hard: 6, all: 'trial' },
  { name: 'End Altar', hard: 6, top: 'end_top', side: 'end_side', bottom: 'end_side' },
  { name: 'Wither Altar', hard: 6, top: 'wither_top', side: 'wither_side', bottom: 'wither_side' },
  { name: 'Bedrock', hard: 60, all: 'bedrock' },
  { name: 'Deepslate', hard: 3, all: 'deepslate' },
  { name: 'Cobbled Deepslate', hard: 3, all: 'cobbled_deepslate' },
  { name: 'Deepslate Bricks', hard: 3.5, all: 'deepslate_bricks' },
  { name: 'Deepslate Tiles', hard: 3.5, all: 'deepslate_tiles' },
  { name: 'Sculk', hard: 0.6, all: 'sculk' },
  { name: 'Sculk Sensor', hard: 1, top: 'sculk_sensor_top', side: 'sculk_sensor', bottom: 'sculk' },
  { name: 'Soul Lantern', hard: 1, all: 'soul_lantern' },
  { name: 'Reinforced Deepslate', hard: 60, all: 'reinforced' },
  { name: 'Ancient Chest', hard: 2.5, top: 'ancient_chest_top', side: 'ancient_chest', bottom: 'deepslate' },
  { name: 'Obsidian', hard: 20, all: 'obsidian' },
  { name: 'Gravel', hard: 0.6, all: 'gravel' },
  { name: 'Netherrack', hard: 0.8, all: 'netherrack' },
  { name: 'Soul Sand', hard: 0.5, all: 'soul_sand' },
  { name: 'Glowstone', hard: 0.5, all: 'glowstone', mesh: 'glow' },
  { name: 'Nether Quartz Ore', hard: 3, all: 'quartz_ore' },
  { name: 'Nether Bricks', hard: 2, all: 'nether_bricks' },
  { name: 'Lava', solid: false, liquid: true, all: 'lava', mesh: 'glow' },
  { name: 'Nether Portal', solid: false, hard: 0, all: 'portal', mesh: 'portal' },
  { name: 'Ruined Chest', hard: 2.5, top: 'ruin_chest_top', side: 'ruin_chest', bottom: 'netherrack' },
  { name: 'Stone Bricks', hard: 1.5, all: 'stone_bricks' },
  { name: 'End Portal Frame', hard: 60, top: 'frame_top', side: 'frame_side', bottom: 'end_stone' },
  { name: 'End Portal Frame (eye)', hard: 60, top: 'frame_top_eye', side: 'frame_side', bottom: 'end_stone' },
  { name: 'End Portal', solid: false, hard: 0, all: 'end_portal', mesh: 'glow' },
  { name: 'End Stone', hard: 3, all: 'end_stone' },
  { name: 'Dragon Egg', hard: 3, all: 'dragon_egg' },
  { name: 'Furnace', hard: 3.5, top: 'furnace_top', side: 'furnace_side', bottom: 'furnace_top' },
  { name: 'Furnace (lit)', hard: 3.5, top: 'furnace_top', side: 'furnace_side_lit', bottom: 'furnace_top' },
  { name: 'Gold Ore', hard: 3, all: 'gold' },
  { name: 'Glass', hard: 0.3, all: 'glass', clear: true },
  { name: 'Farmland', hard: 0.6, top: 'farmland_top', side: 'dirt', bottom: 'dirt' },
  { name: 'Wool', hard: 0.8, all: 'wool' },
  ...CROP_BLOCKS(),
  { name: 'Gold Block', hard: 3, all: 'gold_block' },
  { name: 'Marble', hard: 2, all: 'marble' },
  { name: 'Cloud', hard: 0.3, all: 'cloud', mesh: 'glow', see: true },
  { name: 'Rainbow', hard: 0.5, all: 'rainbow', mesh: 'glow' },
  { name: 'Mossy Bricks', hard: 1.5, all: 'mossy_bricks' },
  { name: 'Mythic Chest', hard: 2.5, top: 'mythic_chest_top', side: 'mythic_chest', bottom: 'marble' },
  { name: 'Shield', hard: 1.5, all: 'shield' },
  { name: 'Pink Flowers', hard: 0.2, top: 'flower_pink', side: 'grass_side', bottom: 'dirt' },
  { name: 'Yellow Flowers', hard: 0.2, top: 'flower_yellow', side: 'grass_side', bottom: 'dirt' },
  { name: 'Sandstone', hard: 1.2, all: 'sandstone' },
  { name: 'Hieroglyphs', hard: 1.2, all: 'hieroglyph' },
  { name: 'Jade', hard: 2.5, all: 'jade' },
  { name: 'Blue Glazed Brick', hard: 2, all: 'blue_brick' },
  { name: 'Clay Brick', hard: 1.5, all: 'clay_brick' },
  { name: 'Crystal Ore', hard: 4, all: 'crystal_ore' },
  { name: 'Purple Roof', hard: 2, all: 'purple_roof' },
  { name: 'Wizard Chest', hard: 2.5, top: 'wizard_chest_top', side: 'wizard_chest', bottom: 'planks' },
  { name: 'Treasure Chest', hard: 2.5, top: 'treasure_top', side: 'treasure_side', bottom: 'planks' },
  { name: 'Red Block', hard: 0.8, all: 'block_red' },
  { name: 'Blue Block', hard: 0.8, all: 'block_blue' },
  { name: 'Yellow Block', hard: 0.8, all: 'block_yellow' },
  { name: 'Black Block', hard: 0.8, all: 'block_black' },
  { name: 'Dark Prismarine', hard: 2, all: 'prismarine' },
  { name: 'Hydra Altar', hard: 6, top: 'hydra_top', side: 'hydra_side', bottom: 'mossy_bricks' },
  { name: 'Lair Chest', hard: 2.5, top: 'lair_chest_top', side: 'lair_chest', bottom: 'planks' },
  { name: 'Banner', hard: 0.3, solid: false, pick: true, deco: true, all: 'planks' },
  { name: 'Sign', hard: 0.5, solid: false, pick: true, deco: true, all: 'planks' },
  { name: 'Item Frame', hard: 0.3, solid: false, pick: true, deco: true, all: 'planks' },
  { name: 'Painting', hard: 0.3, solid: false, pick: true, deco: true, all: 'planks' },
  { name: 'Ladder', hard: 0.4, solid: false, pick: true, thin: true, all: 'ladder' },
  { name: 'Scaffolding', hard: 0.01, solid: false, pick: true, all: 'scaffold' },
  { name: 'Birthday Cake', hard: 0.5, solid: false, pick: true, deco: true, all: 'planks' },
  ...MACHINE_BLOCKS,                       // ids 108-133
];
BLOCKS.push(...NEW_BLOCKS);
BLOCKS.push(...END_BLOCKS);
BLOCKS.push(...LEGEND_BLOCKS);
BLOCKS.push(...FIGHT_BLOCKS);
BLOCKS.push(...STRUCT_BLOCKS);
BLOCKS.push(...CREATURE_BLOCKS);
BLOCKS.push(...BUILD_BLOCKS);
BLOCKS.push(...TOOL_BLOCKS);
BLOCKS.push(...MCP_BLOCKS);
BLOCKS.push(...RS_BLOCKS);
BLOCKS.push(...MYTH_BLOCKS);
BLOCKS.push(...EXTRA_BLOCKS);
BLOCKS.push(...STORE_BLOCKS);
BLOCKS.push(...FORGE_BLOCKS);
BLOCKS.push(...K1_BLOCKS);
BLOCKS.push(...TRAP_BLOCKS);
BLOCKS.push(...K6_BLOCKS);       // ids follow the Traps (K2): must stay after them
BLOCKS.push(...K4_BLOCKS);
BLOCKS.push(...K8_BLOCKS);
BLOCKS.push(...K9_BLOCKS);
BLOCKS.push(...K10_BLOCKS);
BLOCKS.length = Math.max(BLOCKS.length, VOID_FIRST_ID);      // empty holes up to the Void Block's id
BLOCKS.push(...VOID_BLOCKS);
BLOCKS.push(...BED_BLOCKS);      // ids 617-620 follow the Void Block
BLOCKS.length = Math.max(BLOCKS.length, PLAT_FIRST_ID); BLOCKS.push(...PLAT_BLOCKS);      // Platform World, ids 621-624

export const isSolidId = id => BLOCKS[id].solid !== false && !BLOCKS[id].liquid && id !== 0;
// Blocks that hide the faces of their neighbours. Glass is solid but see-through, so it does not.
export const isOpaqueId = id => isSolidId(id) && !BLOCKS[id].clear;

// ---------- texture atlas (painted in code, 16px tiles, Minecraft-style) ----------
export const TILE_NAMES = [
  'grass_top', 'grass_side', 'dirt', 'stone', 'sand', 'wood_side', 'wood_top', 'leaves', 'planks',
  'water', 'snow', 'cactus_side', 'cactus_top', 'coal', 'iron', 'diamond', 'cobble',
  'table_top', 'table_side', 'map_top', 'map_side', 'fletch_top', 'fletch_side',
  'smith_top', 'smith_side', 'chest_side', 'bed_top', 'bed_side', 'bookshelf', 'barrel_top', 'barrel_side',
  'redstone_ore', 'lever', 'lever_on', 'tx', 'rx_off', 'rx_on',
  'trial', 'end_top', 'end_side', 'wither_top', 'wither_side',
  'bedrock', 'deepslate', 'cobbled_deepslate', 'deepslate_bricks', 'deepslate_tiles', 'sculk',
  'sculk_sensor', 'sculk_sensor_top', 'soul_lantern', 'reinforced', 'ancient_chest', 'ancient_chest_top',
  'obsidian', 'gravel', 'netherrack', 'soul_sand', 'glowstone', 'quartz_ore', 'nether_bricks', 'lava', 'portal',
  'ruin_chest', 'ruin_chest_top',
  'stone_bricks', 'frame_top', 'frame_top_eye', 'frame_side', 'end_portal', 'end_stone', 'dragon_egg',
  'furnace_top', 'furnace_side', 'furnace_side_lit', 'gold', 'glass', 'farmland_top', 'wool',
  'wheat_0', 'wheat_1', 'wheat_2', 'wheat_3', 'carrot_0', 'carrot_1', 'carrot_2', 'carrot_3',
  'potato_0', 'potato_1', 'potato_2', 'potato_3',
  'gold_block', 'marble', 'cloud', 'rainbow', 'mossy_bricks', 'mythic_chest', 'mythic_chest_top', 'shield',
  'flower_pink', 'flower_yellow', 'sandstone', 'hieroglyph', 'jade', 'blue_brick', 'clay_brick',
  'crystal_ore', 'purple_roof', 'wizard_chest', 'wizard_chest_top',
  'treasure_top', 'treasure_side', 'block_red', 'block_blue', 'block_yellow', 'block_black',
  'prismarine', 'hydra_top', 'hydra_side', 'lair_chest', 'lair_chest_top',
  'ladder', 'scaffold',
  ...MACHINE_TILES,
];
TILE_NAMES.push(...WORLD_TILE_NAMES);
TILE_NAMES.push(...END_TILE_NAMES);
TILE_NAMES.push(...LEGEND_TILE_NAMES);
TILE_NAMES.push(...FIGHT_TILE_NAMES);
TILE_NAMES.push(...STRUCT_TILE_NAMES);
TILE_NAMES.push(...CREATURE_TILE_NAMES);
TILE_NAMES.push(...BUILD_TILE_NAMES);
TILE_NAMES.push(...TOOL_TILE_NAMES);
TILE_NAMES.push(...MCP_TILE_NAMES);
TILE_NAMES.push(...RS_TILE_NAMES);
TILE_NAMES.push(...MYTH_TILE_NAMES);
TILE_NAMES.push(...EXTRA_TILE_NAMES);
TILE_NAMES.push(...STORE_TILE_NAMES);
TILE_NAMES.push(...FORGE_TILE_NAMES);
TILE_NAMES.push(...K1_TILE_NAMES);
TILE_NAMES.push(...TRAP_TILE_NAMES);
TILE_NAMES.push(...K6_TILE_NAMES);
TILE_NAMES.push(...K4_TILE_NAMES);
TILE_NAMES.push(...K8_TILE_NAMES);
TILE_NAMES.push(...K9_TILE_NAMES);
TILE_NAMES.push(...K10_TILE_NAMES);
TILE_NAMES.push(...BED_TILE_NAMES);
TILE_NAMES.push(...PLAT_TILE_NAMES);
// The atlas is a square grid of 16px tiles: 16 x 16 (256 tiles), growing to 32 x 32 etc. when there are more tiles.
export const ATLAS_GRID = Math.max(16, Math.ceil(Math.sqrt(TILE_NAMES.length)));
const COLORS = {
  grass_top: '#c8c8c8', grass_side: '#7a5230', dirt: '#7a5230', stone: '#7f7f7f', sand: '#dccb8c',
  wood_side: '#6b4a2b', wood_top: '#b08d57', leaves: '#a0a0a0', planks: '#b58a4e', water: '#3a72d8',
  snow: '#f4f8fb', cactus_side: '#2f8a3a', cactus_top: '#3c9e47', coal: '#7f7f7f', iron: '#7f7f7f',
  diamond: '#7f7f7f', cobble: '#808080',
  table_top: '#b58a4e', table_side: '#b58a4e', map_top: '#d8c07a', map_side: '#c4a25a',
  fletch_top: '#c9a060', fletch_side: '#a07a40', smith_top: '#4a4a4a', smith_side: '#3a3a3a',
  chest_side: '#a57b3f', bed_top: '#b33a3a', bed_side: '#b58a4e', bookshelf: '#b58a4e',
  barrel_top: '#8a6a3a', barrel_side: '#7a5a30',
  redstone_ore: '#7f7f7f', lever: '#7a5a30', lever_on: '#a07a40', tx: '#9aa0aa', rx_off: '#6b3a3a', rx_on: '#ffd24a',
  trial: '#3a3a44', end_top: '#1d1630', end_side: '#d8d6a0', wither_top: '#3a2a22', wither_side: '#2b2b2b',
  bedrock: '#555555', deepslate: '#4a4a52', cobbled_deepslate: '#4d4d55', deepslate_bricks: '#44444c',
  deepslate_tiles: '#40404a', sculk: '#0f2d3a', sculk_sensor: '#123846', sculk_sensor_top: '#16475a',
  soul_lantern: '#3bb8d8', reinforced: '#2e3138', ancient_chest: '#2a4a52', ancient_chest_top: '#223c44',
  obsidian: '#1c1030', gravel: '#8a8683', netherrack: '#6e2c2c', soul_sand: '#5a4636', glowstone: '#e8c060',
  quartz_ore: '#6e2c2c', nether_bricks: '#2e1519', lava: '#e8560c', portal: '#8a2be2',
  ruin_chest: '#5a2a2a', ruin_chest_top: '#4a2222',
  stone_bricks: '#7a7a7a', frame_top: '#1f5a4a', frame_top_eye: '#1f5a4a', frame_side: '#d8d6a0',
  end_portal: '#05020c', end_stone: '#dcdb9a', dragon_egg: '#150f20',
  furnace_top: '#6e6e6e', furnace_side: '#7a7a7a', furnace_side_lit: '#7a7a7a', gold: '#7f7f7f', glass: '#cfe8f2',
  farmland_top: '#5a3a22', wool: '#f0f0f0',
  wheat_0: '#4caf50', wheat_1: '#4caf50', wheat_2: '#4caf50', wheat_3: '#4caf50',
  carrot_0: '#4caf50', carrot_1: '#4caf50', carrot_2: '#4caf50', carrot_3: '#4caf50',
  potato_0: '#4caf50', potato_1: '#4caf50', potato_2: '#4caf50', potato_3: '#4caf50',
  gold_block: '#f2c230', marble: '#ece8e0', cloud: '#f4f8ff', rainbow: '#e04040', mossy_bricks: '#6f7f62',
  mythic_chest: '#e8e2d0', mythic_chest_top: '#d8d0b8', shield: '#b33a3a', flower_pink: '#7ac05a',
  flower_yellow: '#7ac05a', sandstone: '#dcc48a', hieroglyph: '#d2b87a', jade: '#3fae7a', blue_brick: '#2a56b8',
  clay_brick: '#b8734a',
  crystal_ore: '#7f7f7f', purple_roof: '#6a2fa8', wizard_chest: '#5a2f8a', wizard_chest_top: '#4a2476',
  treasure_top: '#c9962a', treasure_side: '#c9962a', block_red: '#d23a3a', block_blue: '#3a5fd2', block_yellow: '#e8c92a', block_black: '#22222a',
  prismarine: '#2a5a5e', hydra_top: '#2e6b2e', hydra_side: '#3f5a2f',
  lair_chest: '#3a5a3a', lair_chest_top: '#2e4a2e',
  ladder: '#a07840', scaffold: '#d8b860',
};
Object.assign(COLORS, MACHINE_COLORS);
Object.assign(COLORS, WORLD_COLORS);
Object.assign(COLORS, END_COLORS);
Object.assign(COLORS, LEGEND_COLORS);
Object.assign(COLORS, FIGHT_COLORS);
Object.assign(COLORS, STRUCT_COLORS);
Object.assign(COLORS, CREATURE_COLORS);
Object.assign(COLORS, BUILD_COLORS);
Object.assign(COLORS, TOOL_COLORS);
Object.assign(COLORS, MCP_COLORS);
Object.assign(COLORS, RS_COLORS);
Object.assign(COLORS, MYTH_COLORS);
Object.assign(COLORS, EXTRA_COLORS);
Object.assign(COLORS, STORE_COLORS);
Object.assign(COLORS, FORGE_COLORS);
Object.assign(COLORS, K1_COLORS);
Object.assign(COLORS, TRAP_COLORS);
Object.assign(COLORS, K6_COLORS);
Object.assign(COLORS, K4_COLORS);
Object.assign(COLORS, K8_COLORS);
Object.assign(COLORS, K9_COLORS);
Object.assign(COLORS, K10_COLORS);
Object.assign(COLORS, BED_COLORS);
Object.assign(COLORS, PLAT_COLORS);
const NOISE = {
  grass_top: 0.1, grass_side: 0.12, dirt: 0.16, stone: 0.12, sand: 0.07, wood_side: 0.05, wood_top: 0.04,
  leaves: 0.3, planks: 0.05, water: 0.05, snow: 0.03, cactus_side: 0.06, cactus_top: 0.05,
  coal: 0.12, iron: 0.12, diamond: 0.12, cobble: 0.15,
  table_top: 0.05, table_side: 0.05, map_top: 0.05, map_side: 0.05, fletch_top: 0.05, fletch_side: 0.05,
  smith_top: 0.1, smith_side: 0.08, chest_side: 0.05, bed_top: 0.04, bed_side: 0.05, bookshelf: 0.05,
  barrel_top: 0.05, barrel_side: 0.05,
  redstone_ore: 0.12, lever: 0.05, lever_on: 0.05, tx: 0.05, rx_off: 0.05, rx_on: 0.05,
  trial: 0.08, end_top: 0.1, end_side: 0.06, wither_top: 0.1, wither_side: 0.08,
  bedrock: 0.3, deepslate: 0.1, cobbled_deepslate: 0.14, deepslate_bricks: 0.06, deepslate_tiles: 0.06,
  sculk: 0.1, sculk_sensor: 0.08, sculk_sensor_top: 0.08, soul_lantern: 0.05, reinforced: 0.05,
  ancient_chest: 0.05, ancient_chest_top: 0.05,
  obsidian: 0.12, gravel: 0.25, netherrack: 0.18, soul_sand: 0.14, glowstone: 0.1, quartz_ore: 0.15,
  nether_bricks: 0.05, lava: 0.15, portal: 0.1, ruin_chest: 0.05, ruin_chest_top: 0.05,
  stone_bricks: 0.07, frame_top: 0.08, frame_top_eye: 0.08, frame_side: 0.07, end_portal: 0.02, end_stone: 0.1, dragon_egg: 0.08,
  furnace_top: 0.08, furnace_side: 0.1, furnace_side_lit: 0.1, gold: 0.12, glass: 0.02, farmland_top: 0.1, wool: 0.04,
  gold_block: 0.05, marble: 0.04, cloud: 0.04, rainbow: 0.02, mossy_bricks: 0.08, mythic_chest: 0.04, mythic_chest_top: 0.04,
  shield: 0.05, flower_pink: 0.1, flower_yellow: 0.1, sandstone: 0.06, hieroglyph: 0.05, jade: 0.05, blue_brick: 0.05,
  clay_brick: 0.06,
  crystal_ore: 0.12, purple_roof: 0.06, wizard_chest: 0.05, wizard_chest_top: 0.05,
  treasure_top: 0.06, treasure_side: 0.06, block_red: 0.05, block_blue: 0.05, block_yellow: 0.05, block_black: 0.05,
  prismarine: 0.1, hydra_top: 0.1, hydra_side: 0.08, lair_chest: 0.05, lair_chest_top: 0.05,
  ladder: 0.06, scaffold: 0.06,
};
const ORE = { coal: '#1a1a1a', iron: '#d8a880', diamond: '#5ee6e6', redstone_ore: '#d0201f', quartz_ore: '#f0ebe0', gold: '#f5d030', crystal_ore: '#c06bff' };

// Crop tiles: a green stalk (or a golden one when ripe) that gets taller each stage. Returns an [r, g, b]
// colour, or null for a see-through pixel. `kind` is wheat, carrot or potato.
function cropPixel(kind, stage, x, y, r) {
  const height = [4, 7, 10, 13][stage];
  const top = 16 - height;
  if (kind === 'wheat') {
    if (x % 4 !== 1 && !(x % 4 === 3 && y > top + 3)) return null;      // stalks 4 pixels apart, with shorter ones between
    if (y < top) return null;
    if (stage === 3) return y < top + 4 ? [222, 184, 70] : [190, 160, 60];
    return y < top + 2 && stage > 0 ? [120, 200, 80] : [70, 160, 60];
  }
  const leaf = kind === 'carrot' ? [64, 170, 70] : [52, 140, 60];
  const inBush = kind === 'carrot'
    ? (y >= top + 2 && (x % 3 !== 0 || y > top + 5))               // feathery carrot tops
    : (y >= top + 4 && Math.abs(x - 7.5) < 3 + stage * 1.5);       // low round potato bush
  if (!inBush || y < top) return null;
  if (stage === 3 && y >= 14 && x % 4 < 2) return kind === 'carrot' ? [240, 140, 30] : [215, 190, 110];  // the vegetable shows
  return r() < 0.25 ? leaf.map(v => v * 0.8) : leaf;
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function paintTile(ctx, ox, oy, name, r) {
  if (MACHINE_TILES.includes(name)) {            // redstone machines paint themselves (null = see-through)
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const c = paintMachineTile(name, x, y, r);
      if (c) { ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fillRect(ox + x, oy + y, 1, 1); }
    }
    return;
  }
  if (paintWorldTile(ctx, ox, oy, name, r)) return;
  if (paintEndTile(ctx, ox, oy, name, r)) return;
  if (paintLegendTile(ctx, ox, oy, name, r)) return;
  if (paintFightTile(ctx, ox, oy, name, r)) return;
  if (paintStructTile(ctx, ox, oy, name, r)) return;
  if (paintCreatureTile(ctx, ox, oy, name, r)) return;
  if (paintBuildTile(ctx, ox, oy, name, r)) return;
  if (paintToolTile(ctx, ox, oy, name, r)) return;
  if (paintMcpTile(ctx, ox, oy, name, r)) return;
  if (paintRsTile(ctx, ox, oy, name, r)) return;
  if (paintMythTile(ctx, ox, oy, name, r)) return;
  if (paintExtraTile(ctx, ox, oy, name, r)) return;
  if (paintStoreTile(ctx, ox, oy, name, r)) return;
  if (paintForgeTile(ctx, ox, oy, name, r)) return;
  if (paintK1Tile(ctx, ox, oy, name, r)) return;
  if (paintTrapTile(ctx, ox, oy, name, r)) return;
  if (paintK6Tile(ctx, ox, oy, name, r)) return;
  if (paintK4Tile(ctx, ox, oy, name, r)) return;
  if (paintK8Tile(ctx, ox, oy, name, r)) return;
  if (paintK9Tile(ctx, ox, oy, name, r)) return;
  if (paintK10Tile(ctx, ox, oy, name, r)) return;
  if (paintBedrockTile(ctx, ox, oy, name, r)) return;
  if (paintPlatformTile(ctx, ox, oy, name, r)) return;
  const rgb = hex(COLORS[name] || '#808080');
  const ore = ORE[name] ? hex(ORE[name]) : null;
  const stoneRgb = name === 'quartz_ore' ? hex(COLORS.netherrack) : hex(COLORS.stone);
  const cropMatch = /^(wheat|carrot|potato)_(\d)$/.exec(name);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let base = rgb;
    if (cropMatch) {
      const c = cropPixel(cropMatch[1], Number(cropMatch[2]), x, y, r);
      if (!c) continue;                                     // see-through
      ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
      ctx.fillRect(ox + x, oy + y, 1, 1);
      continue;
    }
    if (name === 'glass') {                                 // only a frame and a shine: the rest is see-through
      const frame = x === 0 || y === 0 || x === 15 || y === 15;
      const shine = (x === y && x > 2 && x < 7) || (x === y + 1 && x > 2 && x < 6);
      if (!frame && !shine) continue;
      base = shine ? [255, 255, 255] : [190, 225, 240];
    }
    if (name === 'furnace_top' && x > 3 && x < 12 && y > 3 && y < 12) base = [40, 40, 40];
    if ((name === 'furnace_side' || name === 'furnace_side_lit') && x > 3 && x < 12 && y > 6 && y < 14) {
      base = name === 'furnace_side' ? [32, 32, 32] : (y > 9 ? [255, 190, 60] : [230, 100, 20]);
    }
    if ((name === 'furnace_side' || name === 'furnace_side_lit') && x > 4 && x < 11 && y > 3 && y < 6) base = [30, 30, 34];
    if (name === 'farmland_top' && (x % 4 === 0 || x % 4 === 3)) base = base.map(v => v * 0.75);
    if (name === 'wool' && (x + y) % 5 === 0) base = base.map(v => v * 0.93);
    if (ore) {
      base = stoneRgb;
      if (r() < 0.14) base = ore;
    }
    if (name === 'grass_side' && y < 4) base = hex('#5a9a3a');
    if (name === 'wood_side' && x % 4 === 0) base = base.map(v => v * 0.8);
    if (name === 'cactus_side' && x % 4 === 0) base = base.map(v => v * 0.8);
    if (name === 'planks' && (y % 4 === 0)) base = base.map(v => v * 0.8);
    if (name === 'wood_top') {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (Math.floor(d) % 2 === 0) base = base.map(v => v * 0.9);
    }
    if (name === 'cobble' && (x % 8 === 0 || y % 8 === 0)) base = base.map(v => v * 0.7);
    if (name === 'table_top' && (x % 5 === 0 || y % 5 === 0)) base = base.map(v => v * 0.7);
    if (name === 'map_top' && (x % 4 === 0 || y % 4 === 0)) base = base.map(v => v * 0.75);
    if (name === 'map_side' && (y % 6 === 2)) base = base.map(v => v * 0.8);
    if (name === 'fletch_top' && (x === y || x + y === 15)) base = base.map(v => v * 0.75);
    if (name === 'fletch_side' && (x === 8)) base = base.map(v => v * 0.8);
    if (name === 'smith_top' && r() < 0.08) base = base.map(v => Math.min(255, v * 1.8));
    if (name === 'smith_side' && (y % 5 === 0)) base = base.map(v => v * 1.3);
    if (name === 'chest_side' && (y === 8 || (x === 7 || x === 8) && y > 5 && y < 11)) base = [222, 190, 90];
    if (name === 'chest_side' && (x === 0 || x === 15 || y === 0 || y === 15)) base = base.map(v => v * 0.7);
    if (name === 'bed_top' && y < 5) base = [240, 240, 240];
    if (name === 'bed_side' && y > 9) base = [179, 58, 58];
    if (name === 'bookshelf') {
      const rows = y > 1 && y < 14 && y !== 8;
      if (rows && x > 0 && x < 15) {
        const col = [[156, 60, 50], [50, 90, 160], [60, 140, 70], [190, 150, 60]][Math.floor(x / 3) % 4];
        base = col;
      } else if (y === 8) base = base.map(v => v * 0.6);
    }
    if (name === 'barrel_side' && (x % 4 === 0)) base = base.map(v => v * 0.8);
    if (name === 'barrel_side' && (y === 3 || y === 12)) base = base.map(v => v * 0.55);
    if (name === 'barrel_top' && (Math.floor(Math.hypot(x - 7.5, y - 7.5)) % 3 === 0)) base = base.map(v => v * 0.85);
    if (name === 'lever' && Math.abs(x - y) <= 1) base = [150, 110, 60];
    if (name === 'lever_on' && Math.abs(x - y) <= 1) base = [255, 90, 60];
    if (name === 'tx' && (x === 7 || x === 8) && (y === 7 || y === 8)) base = [220, 30, 30];
    if (name === 'tx' && (x === 0 || x === 15 || y === 0 || y === 15)) base = base.map(v => v * 0.75);
    if (name === 'rx_off' && (x < 2 || x > 13 || y < 2 || y > 13)) base = [120, 30, 30];
    if (name === 'rx_on' && (x < 2 || x > 13 || y < 2 || y > 13)) base = [255, 160, 40];
    if (name === 'trial' && (x % 5 === 0 || y % 5 === 0)) base = [200, 110, 40];
    if (name === 'trial' && x > 5 && x < 10 && y > 5 && y < 10) base = [255, 170, 60];
    if (name === 'end_top' && Math.hypot(x - 7.5, y - 7.5) < 3) base = [60, 200, 140];
    if (name === 'end_side' && (y < 3 || y > 12)) base = [40, 30, 60];
    if (name === 'wither_top' && Math.abs(x - 7.5) < 5 && Math.abs(y - 7.5) < 5) base = [30, 30, 30];
    if (name === 'wither_top' && (y === 6 && (x === 5 || x === 10))) base = [200, 200, 200];
    if (name === 'wither_side' && ((x - 3) % 5 === 0 && y > 4 && y < 9)) base = [90, 90, 90];
    if (name === 'bedrock' && r() < 0.35) base = base.map(v => v * (r() < 0.5 ? 0.6 : 1.4));
    if (name === 'deepslate' && y % 4 === 0) base = base.map(v => v * 0.85);
    if (name === 'cobbled_deepslate' && (x % 8 === 0 || y % 8 === 0)) base = base.map(v => v * 0.7);
    if (name === 'deepslate_bricks' && (y % 4 === 0 || (x + (y >> 2) * 4) % 8 === 0)) base = base.map(v => v * 0.65);
    if (name === 'deepslate_tiles' && (x % 8 === 0 || y % 8 === 0 || x % 8 === 7 || y % 8 === 7)) base = base.map(v => v * 0.7);
    if (name === 'sculk' && r() < 0.18) base = [60, 200, 220];
    if (name === 'sculk_sensor_top' && Math.hypot(x - 7.5, y - 7.5) < 3.5) base = [80, 220, 235];
    if (name === 'sculk_sensor' && y < 4) base = [60, 200, 220];
    if (name === 'soul_lantern') {
      const glow = x > 3 && x < 12 && y > 3 && y < 12;
      if (glow) base = [90, 220, 245];
      if (glow && x > 5 && x < 10 && y > 5 && y < 10) base = [220, 255, 255];
      if (!glow) base = [40, 42, 50];
    }
    if (name === 'reinforced' && (x < 2 || x > 13 || y < 2 || y > 13)) base = [20, 24, 28];
    if (name === 'reinforced' && Math.abs(x - 7.5) + Math.abs(y - 7.5) < 4) base = [90, 230, 220];
    if (name === 'ancient_chest' && (y === 8 || (x === 7 || x === 8) && y > 5 && y < 11)) base = [90, 230, 220];
    if (name === 'ancient_chest' && (x === 0 || x === 15 || y === 0 || y === 15)) base = base.map(v => v * 0.6);
    if (name === 'obsidian' && r() < 0.15) base = [110, 60, 190];
    if (name === 'gravel' && r() < 0.3) base = base.map(v => v * (r() < 0.5 ? 0.6 : 1.3));
    if (name === 'netherrack' && r() < 0.2) base = [140, 50, 50];
    if (name === 'soul_sand' && ((x + y) % 5 === 0 || (x * 3 + y) % 7 === 0)) base = base.map(v => v * 0.7);
    if (name === 'glowstone') base = r() < 0.35 ? [255, 235, 150] : r() < 0.3 ? [200, 140, 50] : base;
    if (name === 'nether_bricks' && (y % 4 === 0 || (x + (y >> 2) * 4) % 8 === 0)) base = base.map(v => v * 0.6);
    if (name === 'lava') base = r() < 0.3 ? [255, 210, 60] : r() < 0.3 ? [200, 60, 10] : base;
    if (name === 'portal') {
      const w = Math.sin(x * 0.9 + y * 0.5) + Math.sin(y * 1.3 - x * 0.4);
      base = w > 0.6 ? [190, 110, 255] : w < -0.8 ? [60, 10, 110] : base;
    }
    if (name === 'stone_bricks' && (y % 4 === 0 || (x + (y >> 2) * 4) % 8 === 0)) base = base.map(v => v * 0.7);
    if (name === 'frame_top' && Math.hypot(x - 7.5, y - 7.5) < 4) base = [18, 30, 28];
    if (name === 'frame_top_eye' && Math.hypot(x - 7.5, y - 7.5) < 4) base = Math.hypot(x - 7.5, y - 7.5) < 2.2 ? [60, 220, 150] : [18, 30, 28];
    if (name === 'frame_side' && (y > 12 || x % 8 === 0)) base = base.map(v => v * 0.7);
    if (name === 'end_portal') base = r() < 0.07 ? [150, 190, 255] : r() < 0.05 ? [60, 200, 160] : base;
    if (name === 'end_stone' && r() < 0.2) base = [190, 185, 120];
    if (name === 'dragon_egg' && r() < 0.18) base = [150, 70, 210];
    if (name === 'gold_block' && (x === 0 || y === 0 || x === 15 || y === 15)) base = [200, 150, 30];
    if (name === 'gold_block' && ((x + y) % 7 === 0 || (x === 4 && y < 6))) base = [255, 240, 150];
    if (name === 'marble' && Math.abs(x - y * 0.8 - 3) < 1.2) base = [190, 190, 200];
    if (name === 'marble' && (y === 15 || x === 15)) base = base.map(v => v * 0.88);
    if (name === 'cloud') {
      const puff = Math.sin(x * 0.7 + y * 0.3) + Math.cos(y * 0.9 - x * 0.2);
      base = puff > 0.9 ? [255, 255, 255] : puff < -1 ? [205, 224, 248] : base;
    }
    if (name === 'rainbow') {
      base = [[230, 50, 50], [250, 150, 40], [250, 230, 60], [70, 190, 80], [60, 140, 240], [130, 70, 200]][Math.floor(y / 2.7)];
    }
    if (name === 'mossy_bricks') {
      const mortar = y % 4 === 0 || (x + (y >> 2) * 4) % 8 === 0;
      base = mortar ? [70, 80, 66] : r() < 0.55 ? [70, 130, 60] : [122, 125, 118];
    }
    if (name === 'mythic_chest' && (y === 8 || (x === 7 || x === 8) && y > 5 && y < 11)) base = [240, 190, 40];
    if (name === 'mythic_chest' && (x === 0 || x === 15 || y === 0 || y === 15)) base = base.map(v => v * 0.7);
    if (name === 'shield') {
      const d = Math.hypot(x - 7.5, y - 7.5);
      base = d < 2 ? [240, 200, 60] : d < 5 ? [240, 240, 240] : d < 7 ? [60, 90, 170] : [150, 60, 50];
    }
    if (name === 'flower_pink' || name === 'flower_yellow') {
      const petal = name === 'flower_pink' ? [250, 130, 190] : [255, 220, 50];
      if ((x * 7 + y * 13) % 11 === 0 || (x * 5 + y * 3) % 17 === 0) base = petal;
    }
    if (name === 'sandstone' && (y % 5 === 0)) base = base.map(v => v * 0.85);
    if (name === 'hieroglyph') {
      if (y % 8 === 0 || y % 8 === 7) base = base.map(v => v * 0.8);
      else if (((x >> 1) + (y >> 1) * 3) % 4 === 0 && x % 2 === 0) base = [120, 85, 40];
    }
    if (name === 'jade') {
      const edge = x < 2 || x > 13 || y < 2 || y > 13;
      base = edge ? [30, 120, 80] : (x + y) % 6 < 2 ? [110, 215, 160] : base;
    }
    if (name === 'blue_brick') {
      base = (y % 4 === 0 || (x + (y >> 2) * 4) % 8 === 0) ? [220, 190, 90] : [34, 80, 180];
    }
    if (name === 'clay_brick' && (y % 4 === 0 || (x + (y >> 2) * 4) % 8 === 0)) base = base.map(v => v * 0.7);
    if (name === 'ruin_chest' && (y === 8 || (x === 7 || x === 8) && y > 5 && y < 11)) base = [230, 120, 40];
    if (name === 'prismarine' && (x % 8 === 0 || y % 8 === 0)) base = base.map(v => v * 0.7);
    if (name === 'mossy_bricks' && (y % 4 === 0 || (x + (y >> 2) * 4) % 8 === 0)) base = r() < 0.5 ? [100, 120, 90] : base.map(v => v * 0.7);
    if (name === 'hydra_side' && y % 5 === 0) base = [90, 150, 70];
    if (name === 'lair_chest' && (y === 8 || (x === 7 || x === 8) && y > 5 && y < 11)) base = [90, 230, 200];
    if (name === 'lair_chest' && (x === 0 || x === 15 || y === 0 || y === 15)) base = base.map(v => v * 0.6);
    if (name === 'ruin_chest' && (x === 0 || x === 15 || y === 0 || y === 15)) base = base.map(v => v * 0.6);
    if (name === 'purple_roof' && (y % 4 === 0 || (x + (y >> 2) * 4) % 8 === 0)) base = base.map(v => v * 0.7);
    if (name === 'wizard_chest' && (y === 8 || (x === 7 || x === 8) && y > 5 && y < 11)) base = [240, 210, 90];
    if (name === 'wizard_chest' && (x === 0 || x === 15 || y === 0 || y === 15)) base = base.map(v => v * 0.6);
    if (name === 'treasure_side' && (y === 7 || y === 8 || ((x === 7 || x === 8) && y > 4 && y < 12))) base = [250, 235, 120];
    if (name === 'treasure_side' && (x === 0 || x === 15 || y === 0 || y === 15)) base = base.map(v => v * 0.65);
    if (name === 'treasure_top' && (x === 0 || x === 15 || y === 0 || y === 15)) base = base.map(v => v * 0.65);
    if (name === 'treasure_top' && (x === 7 || x === 8)) base = [250, 235, 120];
    if (name.startsWith('block_') && (x === 0 || y === 0)) base = base.map(v => v * 0.8);
    // ladder: two rails and rungs, the rest see-through; scaffolding: a frame with a cross, the rest see-through
    if (name === 'ladder' && !((x >= 2 && x <= 3) || (x >= 12 && x <= 13) || (y % 5 === 1 && x > 3 && x < 12))) continue;
    if (name === 'scaffold' && !(x < 2 || x > 13 || y < 2 || y > 13 || Math.abs(x - y) <= 1 || Math.abs(x + y - 15) <= 1)) continue;
    if (name === 'leaves' && r() < 0.25) base = base.map(v => v * 0.6);
    if (name === 'water' && r() < 0.12) base = base.map(v => Math.min(255, v * 1.4));
    if (name === 'leaves' && r() < 0.3) continue; // gaps in the leaves show the sky
    const k = 1 + (r() - 0.5) * (NOISE[name] || 0.1) * 2;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
}

let atlasCanvas = null;

export function makeAtlas() {
  const canvas = document.createElement('canvas');
  atlasCanvas = canvas;
  canvas.width = ATLAS_GRID * 16; canvas.height = ATLAS_GRID * 16;
  const ctx = canvas.getContext('2d');
  TILE_NAMES.forEach((name, i) => {
    paintTile(ctx, (i % ATLAS_GRID) * 16, Math.floor(i / ATLAS_GRID) * 16, name, seeded(1000 + i));
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

// UV origin (bottom-left) of a tile in the atlas.
export function tileUV(name) {
  const i = TILE_NAMES.indexOf(name);
  const col = i % ATLAS_GRID, row = Math.floor(i / ATLAS_GRID);
  return [col / ATLAS_GRID, 1 - (row + 1) / ATLAS_GRID];
}

// Colour used for a block in the player's hand.
export function blockColor(id) {
  const def = BLOCKS[id];
  return parseInt((COLORS[def.all || def.top || def.side]).slice(1), 16);
}

// Small drawings for the decorations, which are not cubes.
const DECOR_ICONS = {
  [B.BANNER]: g => { g.fillStyle = '#6b4a2b'; g.fillRect(5, 3, 22, 3); g.fillStyle = '#c83a3a'; g.fillRect(8, 6, 16, 20); g.fillRect(12, 26, 8, 3); g.fillStyle = '#f4f4f4'; g.fillRect(14, 11, 4, 8); },
  [B.SIGN]: g => { g.fillStyle = '#6b4a2b'; g.fillRect(14, 18, 4, 11); g.fillStyle = '#b58a4e'; g.fillRect(4, 5, 24, 14); g.fillStyle = '#3a2a18'; g.fillRect(8, 9, 16, 2); g.fillRect(8, 13, 11, 2); },
  [B.ITEM_FRAME]: g => { g.fillStyle = '#7a5230'; g.fillRect(4, 4, 24, 24); g.fillStyle = '#dcc89a'; g.fillRect(8, 8, 16, 16); g.fillStyle = '#5ee6e6'; g.fillRect(13, 12, 6, 8); },
  [B.PAINTING]: g => { g.fillStyle = '#7a5230'; g.fillRect(3, 5, 26, 22); g.fillStyle = '#6fb6ff'; g.fillRect(6, 8, 20, 16); g.fillStyle = '#4a9a3a'; g.fillRect(6, 18, 20, 6); g.fillStyle = '#ffd24a'; g.fillRect(19, 10, 4, 4); },
  [B.LADDER]: g => { g.fillStyle = '#a07840'; g.fillRect(8, 3, 3, 26); g.fillRect(21, 3, 3, 26); for (let y = 6; y < 28; y += 6) g.fillRect(8, y, 16, 3); },
  [B.SCAFFOLDING]: g => { g.strokeStyle = '#d8b860'; g.lineWidth = 3; g.strokeRect(5, 5, 22, 22); g.beginPath(); g.moveTo(5, 5); g.lineTo(27, 27); g.moveTo(27, 5); g.lineTo(5, 27); g.stroke(); },
  [B.BIRTHDAY_CAKE]: g => { g.fillStyle = '#e8b0c8'; g.fillRect(4, 15, 24, 12); g.fillStyle = '#fff4f8'; g.fillRect(4, 12, 24, 5); g.fillStyle = '#ff5a5a'; g.fillRect(14, 6, 4, 6); g.fillStyle = '#ffd24a'; g.fillRect(15, 3, 2, 3); },
};

for (const [key, f] of FURNITURE) DECOR_ICONS[B[key]] = FURNITURE_ICONS[key];   // furniture is drawn like decorations
DECOR_ICONS[B.VOID_BLOCK] = drawVoidBlockIcon;      // in the world it looks like Netherrack; the icon shows what it really is

// Isometric cube icon for hotbar and inventory slots, drawn from the atlas.
const iconCache = {};
export function blockIcon(id) {
  if (iconCache[id]) return iconCache[id];
  const def = BLOCKS[id];
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  if (DECOR_ICONS[id]) { DECOR_ICONS[id](g); iconCache[id] = c; return c; }
  g.imageSmoothingEnabled = false;
  const at = name => { const i = TILE_NAMES.indexOf(name); return [(i % ATLAS_GRID) * 16, Math.floor(i / ATLAS_GRID) * 16]; };
  const top = at(def.top || def.all), side = at(def.side || def.all);
  const face = (tile, O, A, Bv, shade) => {
    g.save();
    g.setTransform(A[0] / 16, A[1] / 16, Bv[0] / 16, Bv[1] / 16, O[0], O[1]);
    g.drawImage(atlasCanvas, tile[0], tile[1], 16, 16, 0, 0, 16, 16);
    g.restore();
    if (shade) {
      g.save();
      g.fillStyle = `rgba(0,0,0,${shade})`;
      g.beginPath();
      g.moveTo(O[0], O[1]);
      g.lineTo(O[0] + A[0], O[1] + A[1]);
      g.lineTo(O[0] + A[0] + Bv[0], O[1] + A[1] + Bv[1]);
      g.lineTo(O[0] + Bv[0], O[1] + Bv[1]);
      g.closePath();
      g.fill();
      g.restore();
    }
  };
  face(side, [0, 8], [16, 8], [0, 16], 0.2);     // left face
  face(side, [16, 16], [16, -8], [0, 16], 0.4);  // right face
  face(top, [0, 8], [16, -8], [16, 8], 0);       // top face
  iconCache[id] = c;
  return c;
}
