// Crafting recipes for the gadgets (added to the list in recipes.js).
import { B } from './blocks.js';
import { I } from './items.js';

const G = I;       // gadget ids live on I (items.js merges them in)
const IR = I.IRON_INGOT, CR = I.CRYSTAL, ST = I.STICK, GO = I.GOLD_INGOT, RS = I.REDSTONE, LE = I.LEATHER;
const r = (pattern, key, out) => ({ station: 'crafting', pattern, key, out: [out, 1] });

export const GADGET_RECIPES = [
  r(['.W.', '.S.', '.S.'], { W: B.WOOL, S: ST }, G.PAINTBRUSH),
  r(['ICI', '.R.', '.S.'], { I: IR, C: CR, R: RS, S: ST }, G.SHRINK_RAY),
  r(['ICI', '.G.', '.S.'], { I: IR, C: CR, G: GO, S: ST }, G.GROW_RAY),
  r(['L.L', 'C.C'], { L: LE, C: CR }, G.GRAVITY_BOOTS),
  r(['L.L', 'I.I', 'B.B'], { L: LE, I: IR, B: I.BLAZE_POWDER }, G.ROCKET_BOOTS),
  r(['AAA', 'WWW', 'W.W'], { A: I.AMETHYST_SHARD, W: B.WOOL }, G.INVIS_CLOAK),
  r(['.C.', 'GKG', '.C.'], { C: CR, G: GO, K: I.CLOCK }, G.TIME_CLOCK),   // built from a Clock (the plain gold-and-redstone ring is the Clock)
  r(['IG.', '.F.'], { I: IR, G: GO, F: I.FEATHER }, G.PET_WHISTLE),
  r(['.I.', 'IXI', '.S.'], { I: IR, X: B.GLASS, S: ST }, G.MAGIC_MIRROR),
  r(['IEI', 'ICI', '.S.'], { I: IR, E: I.ENDER_PEARL, C: CR, S: ST }, G.PORTAL_GUN),
  r(['.X.', 'XTX', '.S.'], { X: B.GLASS, T: I.STRING, S: ST }, G.BUBBLE_WAND),
  r(['HC.', '.S.', '.S.'], { H: I.HONEYCOMB, C: CR, S: ST }, G.CANDY_WAND),
  r(['PC.', '.S.', '.S.'], { P: I.COPPER_INGOT, C: CR, S: ST }, G.BUILDER_WAND),
  r(['LLL', 'XDX'], { L: LE, X: B.GLASS, D: I.DIAMOND }, G.XRAY_GOGGLES),
  r(['I.I', 'III', 'R.R'], { I: IR, R: RS }, G.ITEM_MAGNET),
  r(['I.I', 'I.I', 'III'], { I: IR }, G.COOKING_POT),
  r(['L.L', 'LIL', '.I.'], { L: LE, I: IR }, G.ICE_SKATES),
  r(['WWW', 'S.S', '.S.'], { W: B.WOOL, S: ST }, G.UMBRELLA),
  r(['..I', 'IRI', 'SI.'], { I: IR, R: RS, S: ST }, G.MEGAPHONE),
  r(['III', 'IXI', 'IRI'], { I: IR, X: B.GLASS, R: RS }, G.CAMERA),
  { station: 'hand', shapeless: [I.BOOK, B.GLASS], out: [G.PHOTO_ALBUM, 1] },
];
