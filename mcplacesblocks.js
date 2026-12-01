// Blocks for the Minecraft places feature: new trees (birch, spruce, acacia, mangrove, pale oak), the pale garden,
// the Nether forests and the basalt deltas, and the bastion's blackstone. Ids follow on from creatureblocks.js (see
// README, Ids): change FIRST_ID and nothing else. blocks.js adds these to B, BLOCKS, TILE_NAMES and the texture painter.
// No imports, so tests can load it alone.

export const FIRST_ID = 224;       // after the creatures blocks (see README, Ids)

// [key, definition]: the order here is the order of the ids.
const LIST = [
  ['BIRCH_LOG',       { name: 'Birch Log', hard: 2, top: 'birch_log_top', side: 'birch_log', bottom: 'birch_log_top' }],
  ['SPRUCE_LOG',      { name: 'Spruce Log', hard: 2, top: 'spruce_log_top', side: 'spruce_log', bottom: 'spruce_log_top' }],
  ['ACACIA_LOG',      { name: 'Acacia Log', hard: 2, top: 'acacia_log_top', side: 'acacia_log', bottom: 'acacia_log_top' }],
  ['MANGROVE_LOG',    { name: 'Mangrove Log', hard: 2, top: 'mangrove_log_top', side: 'mangrove_log', bottom: 'mangrove_log_top' }],
  ['MANGROVE_ROOTS',  { name: 'Mangrove Roots', hard: 0.7, all: 'mangrove_roots' }],
  ['PALE_LOG',        { name: 'Pale Oak Log', hard: 2, top: 'pale_log_top', side: 'pale_log', bottom: 'pale_log_top' }],
  ['BIRCH_LEAVES',    { name: 'Birch Leaves', hard: 0.2, all: 'birch_leaves' }],
  ['ACACIA_LEAVES',   { name: 'Acacia Leaves', hard: 0.2, all: 'acacia_leaves' }],
  ['MANGROVE_LEAVES', { name: 'Mangrove Leaves', hard: 0.2, all: 'mangrove_leaves' }],
  ['PALE_LEAVES',     { name: 'Pale Oak Leaves', hard: 0.2, all: 'pale_leaves' }],
  ['PALE_MOSS',       { name: 'Pale Moss Block', hard: 0.1, all: 'pale_moss' }],
  ['MUD',             { name: 'Mud', hard: 0.5, all: 'mud' }],
  ['CRIMSON_NYLIUM',  { name: 'Crimson Nylium', hard: 0.8, top: 'crimson_nylium', side: 'crimson_nylium_side', bottom: 'netherrack' }],
  ['WARPED_NYLIUM',   { name: 'Warped Nylium', hard: 0.8, top: 'warped_nylium', side: 'warped_nylium_side', bottom: 'netherrack' }],
  ['CRIMSON_STEM',    { name: 'Crimson Stem', hard: 2, top: 'crimson_stem_top', side: 'crimson_stem', bottom: 'crimson_stem_top' }],
  ['WARPED_STEM',     { name: 'Warped Stem', hard: 2, top: 'warped_stem_top', side: 'warped_stem', bottom: 'warped_stem_top' }],
  ['NETHER_WART_BLOCK', { name: 'Nether Wart Block', hard: 0.4, all: 'wart_block' }],
  ['WARPED_WART_BLOCK', { name: 'Warped Wart Block', hard: 0.4, all: 'warped_wart_block' }],
  ['SHROOMLIGHT',     { name: 'Shroomlight', hard: 0.4, all: 'shroomlight', mesh: 'glow' }],
  ['BLACKSTONE',      { name: 'Blackstone', hard: 2, all: 'blackstone' }],
  ['GILDED_BLACKSTONE', { name: 'Gilded Blackstone', hard: 2, all: 'gilded_blackstone' }],
];

export const MCP_B = {};
export const MCP_BLOCKS = [];
LIST.forEach(([key, def], i) => { MCP_B[key] = FIRST_ID + i; MCP_BLOCKS.push(def); });
export const LAST_ID = FIRST_ID + LIST.length - 1;

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// A log side: vertical stripes (bark) with a few dark marks. `marks` gives the dark colour.
const bark = (base, dark) => (x, y, r) => (x % 4 === 0 || (x % 4 === 2 && y % 5 === 0) ? rgb(dark) : r() < 0.12 ? rgb(dark) : rgb(base));
// A log end: rings.
const rings = (a, b) => (x, y) => (Math.floor(Math.hypot(x - 7.5, y - 7.5)) % 3 === 0 ? rgb(a) : rgb(b));
// Leaves: a base colour, darker flecks and holes that show the sky.
const leaves = (base, dark) => (x, y, r) => (r() < 0.22 ? null : r() < 0.3 ? rgb(dark) : rgb(base));
// Nylium: the top is a coloured, bumpy layer; the side has that colour hanging down over netherrack.
const nyTop = (a, b) => (x, y, r) => (r() < 0.25 ? rgb(b) : rgb(a));
const nySide = (a, b) => (x, y, r) => (y < 4 + (x % 3 === 0 ? 1 : 0) ? (r() < 0.25 ? rgb(b) : rgb(a)) : r() < 0.2 ? rgb('#8c3a3a') : rgb('#6e2c2c'));

export const MCP_TILES = {
  birch_log: (x, y, r) => (r() < 0.14 && x % 3 !== 1 ? rgb('#2a2a2a') : y % 6 === 2 && x % 4 < 2 ? rgb('#3a3a3a') : rgb('#e6e2d6')),
  birch_log_top: rings('#c9b98a', '#d8cba0'),
  spruce_log: bark('#5a3f26', '#3a2816'),
  spruce_log_top: rings('#6a4e30', '#7e5e3c'),
  acacia_log: bark('#8a8a84', '#5a5a56'),
  acacia_log_top: rings('#c06a3a', '#d8844e'),
  mangrove_log: bark('#6a3030', '#4a2020'),
  mangrove_log_top: rings('#7a3a34', '#8e4a40'),
  mangrove_roots: (x, y, r) => ((x + y) % 4 === 0 || r() < 0.18 ? rgb('#3a2a1c') : (x * 3 + y) % 5 === 0 ? rgb('#5a4a32') : rgb('#4a3826')),
  pale_log: bark('#9a9890', '#6e6c66'),
  pale_log_top: rings('#cfcdc4', '#b8b6ac'),
  birch_leaves: leaves('#80a755', '#5a8a3a'),
  acacia_leaves: leaves('#6aa83a', '#4a8a28'),
  mangrove_leaves: leaves('#4a8a3a', '#2e6a2a'),
  pale_leaves: leaves('#b8c4b0', '#98a894'),
  pale_moss: (x, y, r) => (r() < 0.22 ? rgb('#c0cab8') : (x + y * 2) % 7 === 0 ? rgb('#8e9a88') : rgb('#a4b09c')),
  mud: (x, y, r) => (r() < 0.2 ? rgb('#4a3e3a') : rgb('#3c322e')),
  crimson_nylium: nyTop('#9a2a3a', '#c0404e'),
  warped_nylium: nyTop('#1a8a7a', '#2ab8a0'),
  crimson_nylium_side: nySide('#9a2a3a', '#c0404e'),
  warped_nylium_side: nySide('#1a8a7a', '#2ab8a0'),
  crimson_stem: bark('#7a2a4a', '#4a1630'),
  crimson_stem_top: rings('#a03a60', '#8a2a50'),
  warped_stem: bark('#2a6a68', '#164a4a'),
  warped_stem_top: rings('#3a9a8a', '#2a7a72'),
  wart_block: (x, y, r) => (r() < 0.22 ? rgb('#d05050') : (x + y) % 4 === 0 ? rgb('#8a1a1a') : rgb('#a82a2a')),
  warped_wart_block: (x, y, r) => (r() < 0.22 ? rgb('#2ab8a0') : (x + y) % 4 === 0 ? rgb('#0a6a60') : rgb('#118a7a')),
  shroomlight: (x, y, r) => (Math.hypot(x - 7.5, y - 7.5) < 4 ? rgb('#ffe0a0') : r() < 0.3 ? rgb('#f0a040') : rgb('#e88a30')),
  blackstone: (x, y, r) => (y % 8 === 0 || (x + (y >> 3) * 4) % 8 === 0 ? rgb('#1c181c') : r() < 0.2 ? rgb('#3a343a') : rgb('#2a252a')),
  gilded_blackstone: (x, y, r) => (r() < 0.12 ? rgb('#f2c230') : (x % 5 === 2 && y % 5 === 2) ? rgb('#ffe070') : y % 8 === 0 ? rgb('#1c181c') : rgb('#2a252a')),
};
export const MCP_TILE_NAMES = Object.keys(MCP_TILES);

export const MCP_COLORS = {
  birch_log: '#e6e2d6', birch_log_top: '#d8cba0', spruce_log: '#5a3f26', spruce_log_top: '#6a4e30', acacia_log: '#8a8a84',
  acacia_log_top: '#c06a3a', mangrove_log: '#6a3030', mangrove_log_top: '#7a3a34', mangrove_roots: '#4a3826', pale_log: '#9a9890',
  pale_log_top: '#cfcdc4', birch_leaves: '#80a755', acacia_leaves: '#6aa83a', mangrove_leaves: '#4a8a3a', pale_leaves: '#b8c4b0',
  pale_moss: '#a4b09c', mud: '#3c322e', crimson_nylium: '#9a2a3a', warped_nylium: '#1a8a7a', crimson_nylium_side: '#9a2a3a',
  warped_nylium_side: '#1a8a7a', crimson_stem: '#7a2a4a', crimson_stem_top: '#a03a60', warped_stem: '#2a6a68', warped_stem_top: '#3a9a8a',
  wart_block: '#a82a2a', warped_wart_block: '#118a7a', shroomlight: '#e88a30', blackstone: '#2a252a', gilded_blackstone: '#2a252a',
};

// Paint one tile if it is ours. Returns false for tiles that belong to other files.
export function paintMcpTile(ctx, ox, oy, name, r) {
  const fn = MCP_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    if (!base) continue;                         // a hole: the sky shows through the leaves
    const k = 1 + (r() - 0.5) * 0.1;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
