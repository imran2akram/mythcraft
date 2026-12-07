// K8 Magic and powers: crafting recipes (added to the list in recipes.js). Spell Scrolls come from the Spell Table, potions from the
// Potion Cauldron (k8logic.js lists those for the Recipe Book).
import { B } from './blocks.js';
import { I } from './items.js';
import { K8_B } from './k8blocks.js';
import { K8_I } from './k8items.js';

const sl = (out, list, n = 1) => ({ station: 'crafting', shapeless: list, out: [out, n] });
export const K8_RECIPES = [
  { station: 'crafting', pattern: ['CBC', 'PPP'], key: { C: I.CRYSTAL, B: I.BOOK, P: B.PLANKS }, out: [K8_B.SPELL_TABLE, 1] },
  sl(K8_I.RUNE_FIRE, [B.STONE, I.BLAZE_POWDER, I.CRYSTAL], 2),
  sl(K8_I.RUNE_WATER, [B.STONE, I.RAW_FISH, I.CRYSTAL], 2),
  sl(K8_I.RUNE_EARTH, [B.STONE, B.DIRT, I.CRYSTAL], 2),
  sl(K8_I.RUNE_AIR, [B.STONE, I.FEATHER, I.CRYSTAL], 2),
  { station: 'crafting', pattern: ['I.I', 'IGI', 'III'], key: { I: I.IRON_INGOT, G: I.GLASS_BOTTLE }, out: [K8_B.POTION_CAULDRON, 1] },
  { station: 'crafting', pattern: ['CEC', 'SSS'], key: { C: I.CRYSTAL, E: I.ENDER_PEARL, S: B.STONE }, out: [K8_B.TELEPORT_CIRCLE, 2] },
  { station: 'crafting', pattern: ['CBC', 'SSS'], key: { C: I.CRYSTAL, B: I.BLAZE_POWDER, S: B.STONE }, out: [K8_B.SUMMON_CIRCLE, 1] },
  { station: 'crafting', pattern: ['CCC', 'CGC', '.S.'], key: { C: I.CRYSTAL, G: B.GLASS, S: B.STONE }, out: [K8_B.CRYSTAL_BALL, 1] },
  { station: 'crafting', pattern: ['CCC', 'CWC', 'CCC'], key: { C: B.COBBLE, W: I.WATER_BUCKET }, out: [K8_B.WISHING_WELL, 1] },
  sl(K8_B.FAIRY_RING, [B.MUSH_RED, B.MUSH_RED, B.MUSH_RED, B.MUSH_BROWN]),
  sl(K8_B.RUNE_SPEED, [K8_I.RUNE_AIR, B.STONE, B.STONE, I.REDSTONE]),
  sl(K8_B.RUNE_REGEN, [K8_I.RUNE_EARTH, B.STONE, B.STONE, I.APPLE]),
  sl(K8_B.RUNE_JUMP, [K8_I.RUNE_FIRE, B.STONE, B.STONE, I.FEATHER]),
  sl(K8_I.BOOK_GRAVITY, [I.BOOK, I.FEATHER, I.CRYSTAL]),
  { station: 'crafting', pattern: ['..W', '.S.', 'S..'], key: { W: I.WHEAT, S: I.STICK }, out: [K8_I.BROOMSTICK, 1] },
  { station: 'crafting', pattern: ['GSG', 'SCS', 'GSG'], key: { G: I.GOLD_INGOT, S: B.STONE, C: I.CRYSTAL }, out: [K8_B.TIME_FRAME, 4] },
];
