// Recipes for the fun extras (added to the list in recipes.js). All are made at a Crafting Table.
import { B } from './blocks.js';
import { I } from './items.js';

export const EXTRA_RECIPES = [
  // Arcade Machine: glass screen, redstone, planks
  { station: 'crafting', pattern: ['GGG', 'PRP', 'PPP'], key: { G: B.GLASS, P: B.PLANKS, R: I.REDSTONE }, out: [B.ARCADE, 1] },
  // Trampoline: wool pad on iron legs
  { station: 'crafting', pattern: ['WWW', 'I.I'], key: { W: B.WOOL, I: I.IRON_INGOT }, out: [B.TRAMPOLINE, 2] },
  // Water Slide: glass over planks
  { station: 'crafting', pattern: ['GGG', 'PPP'], key: { G: B.GLASS, P: B.PLANKS }, out: [B.WATER_SLIDE, 4] },
  // Coaster Track: gold rails (the iron Rail is the Minecart one)
  { station: 'crafting', pattern: ['G.G', 'GSG', 'G.G'], key: { G: I.GOLD_INGOT, S: I.STICK }, out: [B.COASTER_TRACK, 8] },
  { station: 'crafting', shapeless: [I.MINECART, I.GOLD_INGOT], out: [I.COASTER_CART, 1] },
  // Zip line: two posts and a handle
  { station: 'crafting', pattern: ['L', 'L', 'I'], key: { L: B.WOOD, I: I.IRON_INGOT }, out: [B.ZIP_POST, 2] },
  { station: 'crafting', pattern: ['I.I', '.S.'], key: { I: I.IRON_INGOT, S: I.STICK }, out: [I.ZIP_HANDLE, 1] },
  // Firework Launcher: cobblestone box round a Firework Rocket and redstone
  { station: 'crafting', pattern: ['CFC', 'CRC', 'CCC'], key: { C: B.COBBLE, F: I.FIREWORK_ROCKET, R: I.REDSTONE }, out: [B.FIREWORK_LAUNCHER, 1] },
  // Vehicles
  { station: 'crafting', pattern: ['PPP', 'IRI'], key: { P: B.PLANKS, I: I.IRON_INGOT, R: I.REDSTONE }, out: [I.GO_KART, 1] },
  { station: 'crafting', pattern: ['WWW', 'WWW', '.P.'], key: { W: B.WOOL, P: B.PLANKS }, out: [I.HOT_AIR_BALLOON, 1] },
  { station: 'crafting', pattern: ['.G.', 'III', 'III'], key: { G: B.GLASS, I: I.IRON_INGOT }, out: [I.SUBMARINE, 1] },
  { station: 'crafting', pattern: ['.I.', 'IDI', 'IFI'], key: { I: I.IRON_INGOT, D: I.DIAMOND, F: I.FIREWORK_ROCKET }, out: [I.ROCKET_SHIP, 1] },
  // Treehouse Kit: leaves, planks and sticks
  { station: 'crafting', pattern: ['LLL', 'PPP', '.S.'], key: { L: B.LEAVES, P: B.PLANKS, S: I.STICK }, out: [I.TREEHOUSE_KIT, 1] },
];
