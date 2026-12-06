// K4 Creatures recipes: the Fish Bowl = 5 Glass round a Raw Fish (a goldfish). The Hamster and Guinea Pig are pets (seeds or a carrot).
import { B } from './blocks.js';
import { I } from './items.js';
import { K4_B } from './k4blocks.js';

export const K4_RECIPES = [
  { station: 'crafting', pattern: ['G.G', 'GFG', '.G.'], key: { G: B.GLASS, F: I.RAW_FISH }, out: [K4_B.FISH_BOWL, 1] },
];
