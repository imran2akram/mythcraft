// Block Lab: the Mythcraft creature library for sprites. Pick one and the sprite becomes that creature in the real game
// (look = { kind: 'mob', mob: '<game name>', color? }). Each one also has a small picture so the 2D stage matches.
// PALETTE numbers: 1 black, 2 white, 3 red, 4 orange, 5 yellow, 6 light green, 7 green, 8 light blue, 9 blue, 10 purple,
// 11 pink, 12 brown, 13 tan, 14 grey, 15 dark grey.
import { PALETTE, blankCostume } from './spritedata.js';

// ASCII pictures: every letter is a colour slot filled in by the creature's own palette map.
const QUAD = [
  '................',
  '................',
  '................',
  '..........eh....',
  '..bbbbbbb.hhh...',
  '.bbbbbbbbbhhhh..',
  '.bbsbbbbbbhnhh..',
  '.bbbbbsbbb.hh...',
  '.bbbbbbbbb......',
  '..lbbbbbll......',
  '..l.l..l.l......',
  '..l.l..l.l......',
  '................',
  '................',
  '................',
  '................',
];
const BIPED = [
  '................',
  '......hhhh......',
  '.....hhhhhh.....',
  '.....ffffff.....',
  '.....fkffkf.....',
  '.....ffffff.....',
  '.....ffmmff.....',
  '......ffff......',
  '....bbbbbbbb....',
  '...fbbbbbbbbf...',
  '...fbbbbbbbbf...',
  '...fbbbbbbbbf...',
  '....bbbbbbbb....',
  '....llllllll....',
  '....lll..lll....',
  '....ggg..ggg....',
];
const BLOB = [
  '................',
  '................',
  '................',
  '................',
  '.....bbbbbb.....',
  '....bbbbbbbb....',
  '...bbbbbbbbbb...',
  '...bbkbbbbkbb...',
  '...bbkbbbbkbb...',
  '...bbbbbbbbbb...',
  '...bbbmmmmbbb...',
  '...bbbbbbbbbb...',
  '....bbbbbbbb....',
  '................',
  '................',
  '................',
];
const BIRD = [
  '................',
  '......hhhh......',
  '.....hhhhhh.....',
  '.....hkhhkh.....',
  '.....hhoohh.....',
  '....bbbbbbbb....',
  '...bbbbbbbbbb...',
  '..wbbbwwwwbbbw..',
  '..wbbbwwwwbbbw..',
  '..wbbbwwwwbbbw..',
  '...bbbwwwwbbb...',
  '....bbbbbbbb....',
  '.....oo..oo.....',
  '.....oo..oo.....',
  '................',
  '................',
];
const DRAGON = [
  '................',
  '.......g........',
  '......ggg..gg...',
  '..w..ggggg.ghg..',
  '.www.gbbbbgggg..',
  '.wwww.bbbbbbk...',
  '..wwwbbbbbbbbm..',
  '...bbbbbbbbbb.f.',
  '..bbbbbbbbbbb...',
  '.bbbbbbbbbbbb...',
  'tbbbbbbbbbb.....',
  '.tbbbl..lbbl....',
  '..tt.l..ll.l....',
  '................',
  '................',
  '................',
];
const SHAPES = { quad: QUAD, biped: BIPED, blob: BLOB, bird: BIRD, dragon: DRAGON };

// id: our name, mob: the game's name, shape + map: how to paint it (letter -> palette number)
export const CREATURES = [
  { id: 'cow', label: 'Cow', mob: 'cow', shape: 'quad', map: { b: 2, s: 1, h: 12, e: 13, l: 15, n: 11 } },
  { id: 'pig', label: 'Pig', mob: 'pig', shape: 'quad', map: { b: 11, s: 11, h: 11, e: 3, l: 3, n: 3 } },
  { id: 'sheep', label: 'Sheep', mob: 'sheep', shape: 'quad', map: { b: 2, s: 2, h: 13, e: 13, l: 15, n: 15 } },
  { id: 'wolf', label: 'Wolf', mob: 'wolf', shape: 'quad', map: { b: 14, s: 14, h: 14, e: 15, l: 15, n: 1 } },
  { id: 'cat', label: 'Cat', mob: 'cat', shape: 'quad', map: { b: 4, s: 4, h: 4, e: 4, l: 12, n: 11 } },
  { id: 'horse', label: 'Horse', mob: 'horse', shape: 'quad', map: { b: 12, s: 12, h: 12, e: 15, l: 15, n: 13 } },
  { id: 'elephant', label: 'Elephant', mob: 'elephant', shape: 'quad', map: { b: 14, s: 14, h: 14, e: 15, l: 15, n: 15 } },
  { id: 'chicken', label: 'Chicken', mob: 'chicken', shape: 'bird', map: { b: 2, w: 2, h: 2, k: 1, o: 4 } },
  { id: 'penguin', label: 'Penguin', mob: 'emperor_penguin', shape: 'bird', map: { b: 15, w: 2, h: 1, k: 2, o: 4 } },
  { id: 'dragon', label: 'Dragon', mob: 'pet_dragon', shape: 'dragon', map: { b: 7, g: 6, h: 6, w: 3, k: 1, m: 3, f: 4, l: 15, t: 7 } },
  { id: 'zombie', label: 'Zombie', mob: 'zombie', shape: 'biped', map: { h: 15, f: 6, k: 1, m: 1, b: 8, l: 9, g: 15 } },
  { id: 'skeleton', label: 'Skeleton', mob: 'skeleton', shape: 'biped', map: { h: 2, f: 2, k: 1, m: 1, b: 2, l: 14, g: 14 } },
  { id: 'creeper', label: 'Creeper', mob: 'creeper', shape: 'biped', map: { h: 7, f: 7, k: 1, m: 1, b: 7, l: 6, g: 6 } },
  { id: 'slime', label: 'Slime', mob: 'slime', shape: 'blob', map: { b: 6, k: 1, m: 1 } },
];
export const creatureById = (id) => CREATURES.find((c) => c.id === id) || null;
export const creatureByMob = (mob) => CREATURES.find((c) => c.mob === mob) || null;

// the 16 x 16 costume picture of a creature
export function creatureCostume(c) {
  const rows = SHAPES[c.shape] || QUAD;
  const px = rows.join('').split('').map((ch) => (ch === '.' ? 0 : c.map[ch] || 0));
  return { ...blankCostume(16, c.label.toLowerCase()), px };
}

const HEX = /^#[0-9a-f]{6}$/i;
// A sprite's look as stored in the project: { kind: 'mob', mob, color? } or null (null = its painted costume).
export function cleanLook(l) {
  if (!l || typeof l !== 'object' || Array.isArray(l)) return null;
  if (l.kind !== 'mob' || typeof l.mob !== 'string' || !/^[a-z][a-z0-9_]{0,39}$/.test(l.mob)) {
    return HEX.test(l.color || '') && l.kind === 'pixels' ? { kind: 'pixels', color: l.color.toLowerCase() } : null;
  }
  const out = { kind: 'mob', mob: l.mob };
  if (HEX.test(l.color || '')) out.color = l.color.toLowerCase();
  return out;
}
void PALETTE;
