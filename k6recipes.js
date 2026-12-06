// Crafting recipes for Food and cooking (added to the list in recipes.js): ingredients, Sushi, the appliances,
// the Fridge, the Shop Counter and the Picnic Blanket. The dishes made at appliances are cooked there (k6logic.js).
import { B } from './blocks.js';
import { I } from './items.js';
import { K6_I } from './k6items.js';
import { K6_B } from './k6blocks.js';

export const K6_RECIPES = [
  { station: 'hand', shapeless: [I.WHEAT], out: [K6_I.FLOUR, 1] },
  { station: 'hand', shapeless: [I.APPLE], out: [K6_I.SUGAR, 1] },
  { station: 'hand', shapeless: [I.HONEYCOMB], out: [K6_I.SUGAR, 3] },
  { station: 'hand', shapeless: [I.RAW_FISH, K6_I.RICE], out: [K6_I.SUSHI, 2] },
  { station: 'crafting', pattern: ['CCC', 'CFC', 'CCC'], key: { C: B.COBBLE, F: B.FURNACE }, out: [K6_B.PIZZA_OVEN, 1] },
  { station: 'crafting', pattern: ['III', 'ISI', 'III'], key: { I: I.IRON_INGOT, S: I.SNOWBALL }, out: [K6_B.ICE_CREAM_MACHINE, 1] },
  { station: 'crafting', pattern: ['III', '.C.', 'S.S'], key: { I: I.IRON_INGOT, C: I.COAL, S: I.STICK }, out: [K6_B.BBQ_GRILL, 1] },
  { station: 'crafting', pattern: ['III', 'IRI'], key: { I: I.IRON_INGOT, R: I.REDSTONE }, out: [K6_B.TOASTER, 1] },
  { station: 'crafting', pattern: ['III', 'IGR', 'III'], key: { I: I.IRON_INGOT, G: B.GLASS, R: I.REDSTONE }, out: [K6_B.MICROWAVE, 1] },
  { station: 'crafting', pattern: ['GGG', 'IRI', 'PPP'], key: { G: B.GLASS, I: I.IRON_INGOT, R: I.REDSTONE, P: B.PLANKS }, out: [K6_B.POPCORN_MAKER, 1] },
  { station: 'crafting', pattern: ['III', 'ICI', 'III'], key: { I: I.IRON_INGOT, C: B.CHEST }, out: [K6_B.FRIDGE, 1] },
  { station: 'crafting', pattern: ['PPP', 'WWW'], key: { W: B.WOOL, P: B.PLANKS }, out: [K6_B.SHOP_COUNTER, 1] },
  { station: 'crafting', pattern: ['WWW'], key: { W: B.WOOL }, out: [K6_B.PICNIC_BLANKET, 3] },
];
