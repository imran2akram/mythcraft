// Blocks for Mythcraft places: the three new dimensions (Upside-down, Dream, Crystal) with their portal frames,
// and the beanstalk. Ids follow on from the creatures blocks (see README, Ids): change FIRST_ID and nothing else.
// blocks.js adds these to B, BLOCKS, TILE_NAMES and the texture painter. No imports, so tests can load it alone.

export const FIRST_ID = 423;       // after the Redstone 2 blocks

// [key, definition]: the order here is the order of the ids.
const LIST = [
  ['UPSIDE_FRAME',  { name: 'Upside-down Portal Frame', hard: 3, all: 'upside_frame' }],
  ['UPSIDE_PORTAL', { name: 'Upside-down Portal', solid: false, hard: 0, all: 'upside_portal', mesh: 'portal' }],
  ['DREAM_FRAME',   { name: 'Dream Portal Frame', hard: 3, all: 'dream_frame' }],
  ['DREAM_PORTAL',  { name: 'Dream Portal', solid: false, hard: 0, all: 'dream_portal', mesh: 'portal' }],
  ['CRYSTAL_FRAME', { name: 'Crystal Portal Frame', hard: 3, all: 'crystal_frame' }],
  ['CRYSTAL_PORTAL', { name: 'Crystal Portal', solid: false, hard: 0, all: 'crystal_portal', mesh: 'portal' }],
  ['DREAM_PINK',    { name: 'Dream Pink Rock', hard: 0.8, all: 'dream_pink' }],
  ['DREAM_BLUE',    { name: 'Dream Blue Rock', hard: 0.8, all: 'dream_blue' }],
  ['DREAM_MINT',    { name: 'Dream Mint Rock', hard: 0.8, all: 'dream_mint' }],
  ['GLOW_GROUND',   { name: 'Glowing Ground', hard: 1, all: 'glow_ground', mesh: 'glow' }],
  ['BEAN_STALK',    { name: 'Beanstalk', hard: 1, all: 'bean_stalk' }],
  ['BEAN_VINE',     { name: 'Beanstalk Vine', solid: false, hard: 0.2, all: 'bean_vine', mesh: 'crop', plant: true }],
  ['SKY_GRASS',     { name: 'Upside-down Grass', hard: 0.6, all: 'sky_grass' }],
];

export const MYTH_B = {};
export const MYTH_BLOCKS = [];
LIST.forEach(([key, def], i) => { MYTH_B[key] = FIRST_ID + i; MYTH_BLOCKS.push(def); });
export const LAST_ID = FIRST_ID + LIST.length - 1;

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hot = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r;
// A portal frame: a dark rim, a lit gem in the middle.
const frame = (rim, mid, gem) => (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? rgb(rim) : hot(x, y, 7.5, 7.5, 3.5) ? rgb(gem) : rgb(mid));
const swirl = (a, b) => (x, y) => ((x + y) % 5 < 2 ? rgb(a) : rgb(b));
const pastel = (base, spot) => (x, y, r) => (r() < 0.12 ? rgb(spot) : (x + y * 2) % 7 === 0 ? rgb(spot) : rgb(base));

export const MYTH_TILES = {
  upside_frame: frame('#3a1e1e', '#a84a3a', '#ffd070'),
  upside_portal: swirl('#ffd9a0', '#e0603a'),
  dream_frame: frame('#5a3a7a', '#e8a8d8', '#fff8c0'),
  dream_portal: swirl('#ffe0f4', '#b8a0ff'),
  crystal_frame: frame('#1e3a4a', '#3aa8c8', '#e8ffff'),
  crystal_portal: swirl('#c8fff4', '#40c8e0'),
  dream_pink: pastel('#f4b8d4', '#ffe0ee'),
  dream_blue: pastel('#a8cff4', '#d8ecff'),
  dream_mint: pastel('#a8e8c8', '#d8fff0'),
  glow_ground: (x, y, r) => (hot(x, y, 4, 4, 2.2) || hot(x, y, 11, 10, 2.8) ? rgb('#c8fff8') : r() < 0.2 ? rgb('#70e8e0') : rgb('#38b8c8')),
  bean_stalk: (x, y) => (x % 5 === 0 ? rgb('#2a7a2a') : (x + (y >> 2) * 3) % 7 === 0 ? rgb('#7ad45a') : rgb('#4aa83a')),
  bean_vine: (x, y) => {
    const stem = Math.abs(x - 7.5 - Math.sin(y * 0.8) * 1.5) < 1.2;
    const leaf = y % 5 === 2 && Math.abs(x - 7.5) < 5 && Math.abs(x - 7.5) > 1;
    return stem ? rgb('#2e8a2e') : leaf ? rgb('#6adc4a') : null;
  },
  sky_grass: (x, y, r) => (r() < 0.2 ? rgb('#9a6ad0') : (x + y) % 6 === 0 ? rgb('#c9a0f0') : rgb('#7a50b8')),
};
export const MYTH_TILE_NAMES = Object.keys(MYTH_TILES);

// Average colour of each tile: used for the block in the player's hand and on maps.
export const MYTH_COLORS = {
  upside_frame: '#a84a3a', upside_portal: '#f0a070', dream_frame: '#e8a8d8', dream_portal: '#d8c0ff', crystal_frame: '#3aa8c8',
  crystal_portal: '#78e0e8', dream_pink: '#f4b8d4', dream_blue: '#a8cff4', dream_mint: '#a8e8c8', glow_ground: '#38b8c8',
  bean_stalk: '#4aa83a', bean_vine: '#2e8a2e', sky_grass: '#7a50b8',
};

// Paint one tile if it is ours. Returns false for tiles that belong to other files.
export function paintMythTile(ctx, ox, oy, name, r) {
  const fn = MYTH_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    if (!base) continue;                         // a hole: see-through (the vine)
    const k = 1 + (r() - 0.5) * 0.1;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
