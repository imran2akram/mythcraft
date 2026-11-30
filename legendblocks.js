// Blocks for the Legends update: the Moon, the Ice Dragon's lair, pirate ships, haunted houses and the slime arena.
// Own file so the ids are easy to renumber: change FIRST_ID and nothing else. blocks.js adds these to B, BLOCKS,
// TILE_NAMES and the texture painter (the same way as worldblocks.js).

export const FIRST_ID = 167;       // after the world-feature blocks (see README, Ids)

// [key, definition]: the order here is the order of the ids.
const LIST = [
  ['MOON_ROCK',         { name: 'Moon Rock', hard: 1.5, all: 'moon_rock' }],
  ['MOON_DUST',         { name: 'Moon Dust', hard: 0.5, all: 'moon_dust' }],
  ['MOON_CHEESE_ORE',   { name: 'Moon Cheese Ore', hard: 2, all: 'moon_cheese' }],
  ['MOON_PANEL',        { name: 'Moon Base Panel', hard: 2, all: 'moon_panel' }],
  ['MOON_PORTAL_FRAME', { name: 'Moon Portal Frame', hard: 3, all: 'moon_frame' }],
  ['MOON_PORTAL',       { name: 'Moon Portal', solid: false, hard: 0, all: 'moon_portal', mesh: 'portal' }],
  ['SLIME_BLOCK',       { name: 'Slime Block', hard: 0.5, all: 'slime_block' }],
  ['ICE',               { name: 'Ice', hard: 0.5, all: 'ice' }],
  ['DARK_PLANKS',       { name: 'Dark Planks', hard: 2, all: 'dark_planks' }],
  ['SHIP_CANNON',       { name: 'Ship Cannon', hard: 3, top: 'cannon_top', side: 'cannon_side', bottom: 'cannon_top' }],
];

export const LB = {};
export const LEGEND_BLOCKS = [];
LIST.forEach(([key, def], i) => { LB[key] = FIRST_ID + i; LEGEND_BLOCKS.push(def); });
export const LAST_ID = FIRST_ID + LIST.length - 1;

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hot = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r;

// Each painter gets the pixel (x, y) and a random function, and returns [r, g, b].
export const LEGEND_TILES = {
  moon_rock: (x, y, r) => (hot(x, y, 5, 5, 2.5) || hot(x, y, 11, 10, 3) ? rgb('#74747c') : r() < 0.12 ? rgb('#a8a8b0') : rgb('#8e8e96')),
  moon_dust: (x, y, r) => (r() < 0.2 ? rgb('#c4c4c8') : r() < 0.1 ? rgb('#8a8a90') : rgb('#a8a8ae')),
  moon_cheese: (x, y, r) => {
    const hole = hot(x, y, 4, 4, 2) || hot(x, y, 11, 6, 2.4) || hot(x, y, 6, 12, 2.2) || hot(x, y, 13, 13, 1.5);
    return hole ? rgb('#d8a416') : r() < 0.25 ? rgb('#ffe566') : rgb('#8e8e96');
  },
  moon_panel: (x, y) => (x % 8 === 0 || y % 8 === 0 ? rgb('#8fa0b0') : (x + y) % 11 === 0 ? rgb('#ffffff') : rgb('#dfe6ee')),
  moon_frame: (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? rgb('#3a2a6a') : hot(x, y, 7.5, 7.5, 3.5) ? rgb('#c9b0ff') : rgb('#6a4fc0')),
  moon_portal: (x, y) => ((x + y) % 5 < 2 ? rgb('#cfd8ff') : rgb('#7a8cff')),
  slime_block: (x, y, r) => (x < 2 || y < 2 || x > 13 || y > 13 ? rgb('#4aa83a') : r() < 0.2 ? rgb('#b8ff8a') : rgb('#7ed957')),
  ice: (x, y, r) => ((x + y * 2) % 9 === 0 ? rgb('#e4f4ff') : r() < 0.08 ? rgb('#8cc4f0') : rgb('#b4dcfa')),
  dark_planks: (x, y) => (y % 4 === 0 ? rgb('#241a14') : x % 8 === 3 ? rgb('#2c2018') : rgb('#3a2a1e')),
  cannon_top: (x, y) => (hot(x, y, 7.5, 7.5, 4.5) ? rgb('#15151a') : rgb('#3a3a42')),
  cannon_side: (x, y) => (y > 5 && y < 11 && x > 2 && x < 13 ? rgb('#1c1c22') : y % 4 === 0 ? rgb('#4a4a54') : rgb('#34343c')),
};
export const LEGEND_TILE_NAMES = Object.keys(LEGEND_TILES);

// Average colour of each tile: used for the block in the player's hand and on maps.
export const LEGEND_COLORS = {
  moon_rock: '#8e8e96', moon_dust: '#a8a8ae', moon_cheese: '#d8b84a', moon_panel: '#dfe6ee', moon_frame: '#6a4fc0',
  moon_portal: '#a8b4ff', slime_block: '#7ed957', ice: '#b4dcfa', dark_planks: '#3a2a1e', cannon_top: '#3a3a42', cannon_side: '#34343c',
};

// Paint one tile if it is ours. Returns false for tiles that belong to blocks.js.
export function paintLegendTile(ctx, ox, oy, name, r) {
  const fn = LEGEND_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    const k = 1 + (r() - 0.5) * 0.1;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
