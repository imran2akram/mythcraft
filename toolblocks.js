// Blocks for the tools and workstations feature: jukebox, anvil, grindstone, smoker, blast furnace, stonecutter,
// loom, lectern, ender chest and the suspicious sand and gravel that the Brush cleans.
// Ids follow on from creatureblocks.js (see README, Ids): change FIRST_ID and nothing else.
// blocks.js adds these to B, BLOCKS, TILE_NAMES and the texture painter. No imports, so tests can load it alone.

export const FIRST_ID = 368;       // after the building blocks (see README, Ids)

// [key, definition]: the order here is the order of the ids.
const LIST = [
  ['JUKEBOX',      { name: 'Jukebox', hard: 1.5, top: 'jukebox_top', side: 'jukebox_side', bottom: 'planks' }],
  ['ANVIL',        { name: 'Anvil', hard: 3, top: 'anvil_top', side: 'anvil_side', bottom: 'anvil_top' }],
  ['GRINDSTONE',   { name: 'Grindstone', hard: 2, top: 'grind_top', side: 'grind_side', bottom: 'grind_top' }],
  ['SMOKER',       { name: 'Smoker', hard: 3, top: 'smoker_top', side: 'smoker_side', bottom: 'smoker_top' }],
  ['BLAST_FURNACE', { name: 'Blast Furnace', hard: 3, top: 'blast_top', side: 'blast_side', bottom: 'blast_top' }],
  ['STONECUTTER',  { name: 'Stonecutter', hard: 2, top: 'cutter_top', side: 'cutter_side', bottom: 'stone' }],
  ['LOOM',         { name: 'Loom', hard: 1.5, top: 'loom_top', side: 'loom_side', bottom: 'planks' }],
  ['LECTERN',      { name: 'Lectern', hard: 1.5, top: 'lectern_top', side: 'lectern_side', bottom: 'planks' }],
  ['ENDER_CHEST',  { name: 'Ender Chest', hard: 4, top: 'ender_top', side: 'ender_side', bottom: 'obsidian' }],
  ['SUSPICIOUS_SAND',   { name: 'Suspicious Sand', hard: 0.5, all: 'susp_sand' }],
  ['SUSPICIOUS_GRAVEL', { name: 'Suspicious Gravel', hard: 0.6, all: 'susp_gravel' }],
];

export const TOOL_B = {};
export const TOOL_BLOCKS = [];
LIST.forEach(([key, def], i) => { TOOL_B[key] = FIRST_ID + i; TOOL_BLOCKS.push(def); });
export const LAST_ID = FIRST_ID + LIST.length - 1;

// Blocks that need a pickaxe (tier 1 wood): see NEEDS_PICKAXE in main.js.
export const TOOL_NEEDS = {
  [TOOL_B.ANVIL]: 1, [TOOL_B.GRINDSTONE]: 1, [TOOL_B.SMOKER]: 1, [TOOL_B.BLAST_FURNACE]: 1,
  [TOOL_B.STONECUTTER]: 1, [TOOL_B.ENDER_CHEST]: 3,
};

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const box = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const planks = (x, y) => (y % 4 === 3 ? rgb('#8a6638') : rgb('#b58a4e'));
const speck = (a, b) => (x, y, r) => (r() < 0.25 ? rgb(b) : rgb(a));
// A furnace-like side with a dark mouth.
const mouth = (base, rim, fire) => (x, y) => (box(x, y, 4, 7, 11, 12) ? rgb(fire) : box(x, y, 3, 6, 12, 13) ? rgb(rim) : rgb(base));

export const TOOL_TILES = {
  jukebox_top: (x, y) => (box(x, y, 6, 6, 9, 9) ? rgb('#222222') : box(x, y, 2, 2, 13, 13) ? rgb('#6e4a28') : rgb('#8a6638')),
  jukebox_side: (x, y) => (box(x, y, 5, 4, 10, 6) ? rgb('#222222') : y % 4 === 3 ? rgb('#5a3c20') : rgb('#74502c')),
  anvil_top: (x, y) => (box(x, y, 3, 2, 12, 13) ? rgb('#4a4a50') : rgb('#34343a')),
  anvil_side: (x, y) => (y < 5 ? rgb('#55555c') : box(x, y, 6, 5, 9, 11) ? rgb('#44444a') : y > 11 ? rgb('#55555c') : rgb('#2a2a2e')),
  grind_top: (x, y) => (box(x, y, 6, 0, 9, 15) ? rgb('#8a6638') : rgb('#9a9a9a')),
  grind_side: (x, y, r) => (box(x, y, 3, 2, 12, 13) ? (r() < 0.3 ? rgb('#a8a8a8') : rgb('#8c8c8c')) : rgb('#7a5a30')),
  smoker_top: speck('#6a6a6a', '#7c7c7c'),
  smoker_side: mouth('#8a6a44', '#4a3a28', '#e0701a'),
  blast_top: speck('#585a62', '#6c6e78'),
  blast_side: mouth('#6c6e78', '#3a3a42', '#ff9a2a'),
  cutter_top: (x, y) => (box(x, y, 7, 3, 8, 12) ? rgb('#d8d8d8') : rgb('#8a8a8a')),
  cutter_side: (x, y) => (y < 6 && x % 3 !== 1 ? rgb('#d0d0d0') : y < 6 ? rgb('#9a9a9a') : rgb('#7a7a7a')),
  loom_top: (x, y) => (x % 3 === 0 ? rgb('#e8e0d0') : rgb('#c8a060')),
  loom_side: (x, y) => (y < 5 && x % 2 === 0 ? rgb('#e8e0d0') : planks(x, y)),
  lectern_top: (x, y) => (y < 8 ? rgb('#c8a060') : rgb('#a67c42')),
  lectern_side: (x, y) => (box(x, y, 3, 2, 12, 5) ? rgb('#f0e6c8') : planks(x, y)),
  ender_top: (x, y) => (box(x, y, 3, 3, 12, 12) ? rgb('#0e5c4e') : rgb('#1a1a24')),
  ender_side: (x, y) => (box(x, y, 7, 6, 8, 9) ? rgb('#7af0d0') : y % 8 === 0 || x % 8 === 0 ? rgb('#0a0a12') : rgb('#16384a')),
  susp_sand: (x, y, r) => ((x * 3 + y * 5) % 7 === 0 ? rgb('#b8a870') : r() < 0.3 ? rgb('#e6d8a0') : rgb('#dccb8c')),
  susp_gravel: (x, y, r) => ((x * 3 + y * 5) % 7 === 0 ? rgb('#6a6560') : r() < 0.35 ? rgb('#9a948c') : rgb('#857f78')),
};
export const TOOL_TILE_NAMES = Object.keys(TOOL_TILES);

export const TOOL_COLORS = {
  jukebox_top: '#8a6638', jukebox_side: '#74502c', anvil_top: '#44444a', anvil_side: '#44444a', grind_top: '#9a9a9a',
  grind_side: '#8c8c8c', smoker_top: '#6a6a6a', smoker_side: '#8a6a44', blast_top: '#585a62', blast_side: '#6c6e78',
  cutter_top: '#8a8a8a', cutter_side: '#9a9a9a', loom_top: '#c8a060', loom_side: '#b58a4e', lectern_top: '#a67c42',
  lectern_side: '#b58a4e', ender_top: '#1a1a24', ender_side: '#16384a', susp_sand: '#dccb8c', susp_gravel: '#857f78',
};

// Paint one tile if it is ours. Returns false for tiles that belong to other files.
export function paintToolTile(ctx, ox, oy, name, r) {
  const fn = TOOL_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    if (!base) continue;
    const k = 1 + (r() - 0.5) * 0.08;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
