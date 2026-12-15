// What each Mythcraft place's chest holds (pure data: no Three.js). Each chest fits its place.
import { B } from './blocks.js';
import { I } from './items.js';

const roll = (x, y, z, n) => { const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + n * 4.1) * 43758.5453; return h - Math.floor(h); };

export const MYTH_CHEST_TITLE = {
  underwater_train: '🚂 The station chest!', candy_castle: '🍭 The candy treasure!', toy_land: '🧸 The toy box treasure!',
  lava_falls: '🌋 Cave treasure!', dino_island: '🦖 The dinosaur\'s nest!', tree_village: '🌳 The tree-house treasure!',
  pirate_airship: '🏴‍☠️ Sky pirate treasure!', ice_palace: '❄️ The ice queen\'s treasure!', desert_oasis: '🏜️ Oasis treasure!',
  beanstalk: '🌱 The giant\'s treasure!', ninja_dojo: '🥷 The ninja scrolls!', wizard_school: '🔮 The school library chest!',
  space_station: '🚀 Space station supplies!', dwarf_city: '⛏️ The dwarves\' treasury!', volcano_lair: '🌋 The villain\'s loot!',
  rainbow_island: '🌈 The pot of gold!', hedge_maze: '🌹 The garden treasure!',
};

// The items in the chest of this kind at x, y, z: [[id, count], ...].
export function mythLoot(kind, x, y, z) {
  const r = n => roll(x, y, z, n), n = (lo, hi, k) => lo + Math.floor(r(k) * (hi - lo + 1));
  switch (kind) {
    case 'underwater_train': return [[I.MINECART, 2], [B.RAIL_EW, 16], [B.POWERED_RAIL_EW, 4], [B.SEA_LANTERN, 6], [I.DIAMOND, n(1, 3, 1)]];
    case 'candy_castle': return [[B.FROSTING, 12], [B.CHOCOLATE, 12], [B.LOLLIPOP_PINK, 6], [B.LOLLIPOP_BLUE, 6], [I.GOLDEN_APPLE, 1], [I.DIAMOND, 2]];
    case 'toy_land': return [[B.RED_BLOCK, 12], [B.BLUE_BLOCK, 12], [B.YELLOW_BLOCK, 12], [I.SNOWBALL, 16], [I.DIAMOND, 2], [I.BIRTHDAY_CAKE || B.BIRTHDAY_CAKE, 1]];
    case 'lava_falls': return [[I.DIAMOND, n(3, 5, 1)], [B.OBSIDIAN, 8], [I.IRON_INGOT, 8], [I.BLAZE_POWDER, 4], [I.FIRE_WAND, 1]];
    case 'dino_island': return [[I.SNIFFER_EGG, 1], [B.CALCITE, 16], [I.DIAMOND, 2], [I.COOKED_PORK, 8], [I.AMETHYST_SHARD, 4]];
    case 'tree_village': return [[B.PLANKS, 24], [B.LEAVES, 16], [B.SCAFFOLDING, 16], [I.APPLE, 6], [I.DIAMOND, 2], [I.HEAL_WAND, 1]];
    case 'pirate_airship': return [[I.GOLD_INGOT, n(8, 14, 1)], [B.GOLD_BLOCK, 3], [I.DIAMOND, 3], [I.FIREWORK_ROCKET || I.GOLDEN_APPLE, 4], [I.GRAPPLING_HOOK, 1]];
    case 'ice_palace': return [[B.PACKED_ICE, 16], [B.ICE, 12], [I.DIAMOND, 3], [I.ICE_WAND, 1], [I.SNOWBALL, 16]];
    case 'desert_oasis': return [[I.GOLD_INGOT, 8], [I.DIAMOND, 2], [B.SANDSTONE, 16], [I.COOKED_FISH, 6], [I.WHEAT, 8], [I.FEATHER, 4]];
    case 'beanstalk': return [[B.GOLD_BLOCK, 6], [I.GOLDEN_APPLE, 2], [I.DIAMOND, 4], [B.CLOUD, 16], [I.FEATHER, 8], [I.WEATHER_WAND, 1]];
    case 'ninja_dojo': return [[I.DIAMOND_SWORD, 1], [I.ARROW, 24], [I.IRON_INGOT, 8], [I.BOOK_SPEED, 1], [I.GRAPPLING_HOOK, 1]];
    case 'wizard_school': return [[I.CRYSTAL, 3], [I.BOOK_LEVITATE, 1], [I.BOOK_NIGHT, 1], [I.BOOK_SPEED, 1], [I.FIRE_WAND, 1], [I.AMETHYST_SHARD, 6]];
    case 'space_station': return [[B.MOON_PANEL, 12], [I.MOON_CHEESE, 6], [I.IRON_INGOT, 10], [I.DIAMOND, 3], [I.CRYSTAL, 2], [I.JETPACK, 1]];
    case 'dwarf_city': return [[B.GOLD_BLOCK, 4], [B.IRON_BLOCK, 4], [I.DIAMOND, n(4, 6, 1)], [I.DIAMOND_PICKAXE, 1], [I.COAL, 16]];
    case 'volcano_lair': return [[I.DIAMOND, 4], [B.OBSIDIAN, 12], [I.FLINT_STEEL, 1], [I.BLAZE_ROD, 3], [B.GOLD_BLOCK, 3]];
    case 'rainbow_island': return [[B.GOLD_BLOCK, 8], [B.RAINBOW, 16], [B.FLOWER_PINK, 8], [B.FLOWER_YELLOW, 8], [I.DIAMOND, 3]];
    default: return [[I.DIAMOND, 2], [B.FLOWER_PINK, 8], [B.FLOWER_YELLOW, 8], [I.GOLDEN_APPLE, 1], [B.MOSS, 8]];   // hedge_maze
  }
}
