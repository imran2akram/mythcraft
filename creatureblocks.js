// Blocks for the creatures feature: bee homes, the mermaid kingdom's coral, sea lanterns and kelp,
// and the sniffer's ancient flowers. Ids follow on from worldblocks.js (see README, Ids): change FIRST_ID and nothing else.
// blocks.js adds these to B, BLOCKS, TILE_NAMES and the texture painter. No imports, so tests can load it alone.

import { SB } from './structblocks.js';

export const FIRST_ID = 215;       // after the structure blocks (see README, Ids)

// [key, definition]: the order here is the order of the ids.
const LIST = [
  ['BEEHIVE',      { name: 'Beehive', hard: 0.6, top: 'hive_top', side: 'hive_side', bottom: 'hive_top' }],
  ['BEE_NEST',     { name: 'Bee Nest', hard: 0.5, top: 'nest_top', side: 'nest_side', bottom: 'nest_top' }],
  ['CORAL_PINK',   { name: 'Pink Coral Block', hard: 1, all: 'coral_pink' }],
  ['CORAL_BLUE',   { name: 'Blue Coral Block', hard: 1, all: 'coral_blue' }],
  ['CORAL_ORANGE', { name: 'Orange Coral Block', hard: 1, all: 'coral_orange' }],
  ['CORAL_PURPLE', { name: 'Purple Coral Block', hard: 1, all: 'coral_purple' }],
  ['KELP',         { name: 'Kelp', solid: false, hard: 0.05, all: 'kelp', mesh: 'crop', plant: true }],
  ['TORCHFLOWER',  { name: 'Torchflower', solid: false, hard: 0.05, all: 'torchflower', mesh: 'crop', plant: true }],
  ['PITCHER_PLANT', { name: 'Pitcher Plant', solid: false, hard: 0.05, all: 'pitcher', mesh: 'crop', plant: true }],
];

export const CREATURE_B = {};
export const CREATURE_BLOCKS = [];
LIST.forEach(([key, def], i) => { CREATURE_B[key] = FIRST_ID + i; CREATURE_BLOCKS.push(def); });
export const LAST_ID = FIRST_ID + LIST.length - 1;
CREATURE_B.SEA_LANTERN = SB.SEA_LANTERN;      // one Sea Lantern for everyone: the Structures block (same id, so Object.assign into B is harmless)

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hot = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r;
// A coral block: a base colour with lighter bumps in rows.
const coral = (base, bump) => (x, y) => (((x + (y >> 2) * 3) % 5 === 0 && y % 4 < 2) ? rgb(bump) : rgb(base));

export const CREATURE_TILES = {
  hive_top: (x, y) => (Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) < 5 ? rgb('#c9964a') : rgb('#a87a38')),
  hive_side: (x, y) => (y % 5 === 0 ? rgb('#8a6228') : (x + (y >> 2) * 2) % 6 === 0 ? rgb('#e0b060') : rgb('#c9964a')),
  nest_top: (x, y, r) => (hot(x, y, 8, 8, 3) ? rgb('#4a3a28') : r() < 0.2 ? rgb('#b89060') : rgb('#a07848')),
  nest_side: (x, y, r) => (hot(x, y, 8, 11, 2.6) ? rgb('#2a2018') : y % 6 === 0 ? rgb('#8a6a40') : r() < 0.2 ? rgb('#c0a070') : rgb('#a98450')),
  coral_pink: coral('#e8609a', '#ff9cc8'),
  coral_blue: coral('#3a7ae0', '#78b4ff'),
  coral_orange: coral('#f08a2a', '#ffbe6a'),
  coral_purple: coral('#9a4ad0', '#c890f0'),
  kelp: (x, y) => {
    const sway = Math.round(Math.sin(y / 3) * 1.5);
    const stem = Math.abs(x - 8 - sway) <= 0;
    const leaf = (y % 5 === 2 && (x === 8 + sway + 1 || x === 8 + sway + 2)) || (y % 5 === 4 && (x === 8 + sway - 1 || x === 8 + sway - 2));
    return stem ? rgb('#2e6b2a') : leaf ? rgb('#4a9a3a') : null;
  },
  torchflower: (x, y) => {
    if (x >= 7 && x <= 8 && y >= 6) return rgb('#3f7a2a');
    if (hot(x, y, 7.5, 4, 3.2)) return y < 4 ? rgb('#ffd24a') : rgb('#ff7a1a');
    if (hot(x, y, 7.5, 4, 4.4)) return rgb('#e0501a');
    if (y > 10 && (x === 5 || x === 10)) return rgb('#4a8a32');
    return null;
  },
  pitcher: (x, y) => {
    if (x >= 7 && x <= 8 && y >= 9) return rgb('#3f7a2a');
    const w = 3 + (y - 2) * 0.35;
    if (y >= 2 && y <= 9 && Math.abs(x - 7.5) <= w) return y < 4 ? rgb('#7ad0f0') : Math.abs(x - 7.5) > w - 1 ? rgb('#3a90c8') : rgb('#5ab4e0');
    if (y >= 11 && (x === 4 || x === 11)) return rgb('#4a8a32');
    return null;
  },
};
export const CREATURE_TILE_NAMES = Object.keys(CREATURE_TILES);

export const CREATURE_COLORS = {
  hive_top: '#c9964a', hive_side: '#c9964a', nest_top: '#a07848', nest_side: '#a98450',
  coral_pink: '#e8609a', coral_blue: '#3a7ae0', coral_orange: '#f08a2a', coral_purple: '#9a4ad0',
  kelp: '#2e6b2a', torchflower: '#e0501a', pitcher: '#5ab4e0',
};

// Paint one tile if it is ours. Returns false for tiles that belong to other files.
export function paintCreatureTile(ctx, ox, oy, name, r) {
  const fn = CREATURE_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    if (!base) continue;                         // a hole: see-through (kelp, flowers)
    const k = 1 + (r() - 0.5) * 0.1;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
