// Recipes for K3 Weapons and armour (added to the list in recipes.js). All use things you can find or smelt early.
// Armour sets use the usual armour shapes, with one different middle ingredient so no set gets mixed up with another.
import { B } from './blocks.js';
import { I } from './items.js';
import { K3_I as K } from './k3items.js';

const c = (pattern, key, out, n = 1) => ({ station: 'crafting', pattern, key, out: [out, n] });
const IR = I.IRON_INGOT, S = I.STICK, T = I.STRING, L = I.LEATHER, W = B.WOOL, A = I.AMETHYST_SHARD, G = B.GLASS, F = I.FEATHER, R = I.REDSTONE, C = I.CRYSTAL;
// the four armour shapes (helmet, chestplate, leggings, boots) with a 'm' main material and an 'x' accent
const shapes = {
  helmet: ['mxm', 'm.m'], chestplate: ['m.m', 'mxm', 'mmm'], leggings: ['mmm', 'mxm', 'm.m'], boots: ['m.m', 'mxm'],
};
const piece = (shape, m, x, out) => c(shapes[shape], { m, x }, out);

export const K3_RECIPES = [
  // ---- weapons ----
  c(['PP.', 'P..', 'PP.'], { P: B.PLANKS }, K.BOOMERANG),
  c(['STS', '.S.', '.S.'], { S, T }, K.SLINGSHOT),
  c(['III', '.GB', '..I'], { I: IR, G, B: I.WATER_BOTTLE }, K.WATER_GUN),
  c(['I.I', 'ISI', 'CCC'], { I: IR, S: I.SNOWBALL, C: B.COBBLE }, K.SNOWBALL_CANNON),
  c(['.I.', 'IFI', '.I.'], { I: IR, F: I.FLINT }, K.NINJA_STAR, 4),
  c(['LT.', '.LT', 'S.L'], { L, T, S }, K.WHIP),
  c(['..I', '.SI', 'S..'], { I: IR, S }, K.LANCE),
  c(['IBI', 'ISI', '.S.'], { I: IR, B: I.BLAZE_POWDER, S }, K.SHOCKWAVE_HAMMER),
  { station: 'crafting', shapeless: [I.IRON_SWORD, I.ICE_WAND], out: [K.ICE_SWORD, 1] },
  c(['.CI', '.SC', 'S..'], { C, I: IR, S }, K.LIGHTNING_SPEAR),
  // ---- invisibility set: Amethyst Shards ----
  c(['AAA', 'A.A'], { A }, K.INVIS_HOOD),
  c(['A.A', 'AAA', 'AAA'], { A }, K.INVIS_COAT),
  c(['AAA', 'A.A', 'A.A'], { A }, K.INVIS_TROUSERS),
  c(['A.A', 'A.A'], { A }, K.INVIS_SHOES),
  // ---- jetpack armour: a Jetpack and an Iron Chestplate ----
  { station: 'crafting', shapeless: [I.JETPACK, I.IRON_CHESTPLATE], out: [K.JETPACK_ARMOUR, 1] },
  // ---- diving suit: iron with glass and leather ----
  c(['III', 'IGI'], { I: IR, G }, K.DIVING_HELMET),
  c(['I.I', 'ILI', 'III'], { I: IR, L }, K.DIVING_SUIT),
  c(['L.L', 'LIL'], { L, I: IR }, K.DIVING_FLIPPERS),
  // ---- space suit: iron with glass and redstone ----
  c(['III', 'IGI', 'III'], { I: IR, G }, K.SPACE_HELMET),
  c(['I.I', 'IRI', 'III'], { I: IR, R }, K.SPACE_SUIT),
  c(['I.I', 'IRI'], { I: IR, R }, K.SPACE_BOOTS),
  // ---- knight: iron with a feather plume ----
  piece('helmet', IR, F, K.KNIGHT_HELMET), piece('chestplate', IR, F, K.KNIGHT_CHESTPLATE),
  piece('leggings', IR, F, K.KNIGHT_LEGGINGS), piece('boots', IR, F, K.KNIGHT_BOOTS),
  // ---- samurai: leather with iron plates ----
  c(['LIL', 'L.L'], { L, I: IR }, K.SAMURAI_HELMET),
  c(['L.L', 'LIL', 'LLL'], { L, I: IR }, K.SAMURAI_CHESTPLATE),
  c(['LIL', 'L.L', 'L.L'], { L, I: IR }, K.SAMURAI_LEGGINGS),
  c(['L.L', 'I.I'], { L, I: IR }, K.SAMURAI_BOOTS),
  // ---- costumes ----
  c(['Q.Q', 'III', 'I.I'], { Q: I.QUARTZ, I: IR }, K.VIKING_HELMET),
  c(['.W.', 'LLL'], { W, L }, K.PIRATE_HAT),
  c(['.C.', 'WWW', 'W.W'], { C, W }, K.WIZARD_HAT),
  c(['W.W', 'WCW', 'WWW'], { C, W }, K.WIZARD_ROBE),
  c(['G.G', 'WWW', 'WWW'], { G: I.GOLD_INGOT, W }, K.SUPERHERO_CAPE),
];
