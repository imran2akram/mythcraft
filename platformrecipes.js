// The Platform Portal Frame: gold and slime, so it is cheap and early. 3 crafts (6 gold, 6 slime) make the 12 frames a portal needs
// (a portal is a rectangle of at least 10 with an empty 2 x 3 inside, lit with Flint and Steel, like the other dimension portals).
import { B } from './blocks.js';
import { I } from './items.js';

export const PLATFORM_RECIPES = [
  { station: 'hand', pattern: ['GS', 'SG'], key: { G: I.GOLD_INGOT, S: I.SLIMEBALL }, out: [B.PLATFORM_FRAME, 4] },
  { station: 'hand', shapeless: [I.GOLD_INGOT], out: [B.GOLD_COIN, 4] },
  { station: 'hand', shapeless: [B.CONCRETE_RED, B.CONCRETE_WHITE], out: [B.OOPS_BLOCK, 2] },
];
