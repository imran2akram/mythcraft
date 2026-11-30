// Blocks for the world features: new biomes, caves, the sky kingdom and copper.
// They live in their own file so the ids are easy to renumber: change FIRST_ID and nothing else.
// blocks.js adds these to B, BLOCKS, TILE_NAMES and the texture painter.

export const FIRST_ID = 58;

// [key, definition]: the order here is the order of the ids.
const LIST = [
  ['MYCELIUM',          { name: 'Mycelium', hard: 0.6, top: 'mycelium_top', side: 'mycelium_side', bottom: 'dirt' }],
  ['MUSH_STEM',         { name: 'Mushroom Stem', hard: 0.5, all: 'mush_stem' }],
  ['MUSH_RED',          { name: 'Bouncy Mushroom', hard: 0.5, all: 'mush_red' }],
  ['MUSH_BROWN',        { name: 'Brown Mushroom Cap', hard: 0.5, all: 'mush_brown' }],
  ['PACKED_ICE',        { name: 'Packed Ice', hard: 0.7, all: 'packed_ice' }],
  ['TERRA_RED',         { name: 'Red Terracotta', hard: 1.2, all: 'terra_red' }],
  ['TERRA_ORANGE',      { name: 'Orange Terracotta', hard: 1.2, all: 'terra_orange' }],
  ['TERRA_YELLOW',      { name: 'Yellow Terracotta', hard: 1.2, all: 'terra_yellow' }],
  ['TERRA_WHITE',       { name: 'White Terracotta', hard: 1.2, all: 'terra_white' }],
  ['BAMBOO',            { name: 'Bamboo', hard: 0.2, all: 'bamboo' }],
  ['FROSTING',          { name: 'Frosting', hard: 0.5, top: 'frosting_top', side: 'frosting_side', bottom: 'chocolate' }],
  ['CHOCOLATE',         { name: 'Chocolate', hard: 0.5, all: 'chocolate' }],
  ['CANDY_STRIPE',      { name: 'Candy Cane Block', hard: 0.6, all: 'candy_stripe' }],
  ['LOLLIPOP_PINK',     { name: 'Pink Lollipop', hard: 0.5, all: 'lolli_pink' }],
  ['LOLLIPOP_BLUE',     { name: 'Blue Lollipop', hard: 0.5, all: 'lolli_blue' }],
  ['BASALT',            { name: 'Basalt', hard: 2, all: 'basalt' }],
  ['CRYSTAL_BLUE',      { name: 'Blue Crystal', hard: 1.5, all: 'crystal_blue', mesh: 'glow' }],
  ['CRYSTAL_PINK',      { name: 'Pink Crystal', hard: 1.5, all: 'crystal_pink', mesh: 'glow' }],
  ['CALCITE',           { name: 'Calcite', hard: 0.8, all: 'calcite' }],
  ['AMETHYST_BLOCK',    { name: 'Amethyst Block', hard: 1.5, all: 'amethyst' }],
  ['BUDDING_AMETHYST',  { name: 'Budding Amethyst', hard: 1.5, all: 'budding' }],
  ['AMETHYST_CLUSTER',  { name: 'Amethyst Cluster', hard: 1, all: 'cluster', mesh: 'glow' }],
  ['MOSS',              { name: 'Moss Block', hard: 0.1, all: 'moss' }],
  ['GLOW_BERRIES',      { name: 'Glow Berries', hard: 0.1, all: 'berries', mesh: 'glow' }],
  ['AZALEA',            { name: 'Azalea', hard: 0.1, all: 'azalea' }],
  ['DRIPSTONE',         { name: 'Dripstone Block', hard: 1.5, all: 'dripstone' }],
  ['STALAGMITE',        { name: 'Pointed Dripstone (up)', hard: 1, all: 'stalagmite' }],
  ['STALACTITE',        { name: 'Pointed Dripstone (down)', hard: 1, all: 'stalactite' }],
  ['COPPER_ORE',        { name: 'Copper Ore', hard: 3, all: 'copper_ore' }],
  ['COPPER_BLOCK',      { name: 'Copper Block', hard: 3, all: 'copper' }],
  ['COPPER_EXPOSED',    { name: 'Exposed Copper', hard: 3, all: 'copper_exposed' }],
  ['COPPER_WEATHERED',  { name: 'Weathered Copper', hard: 3, all: 'copper_weathered' }],
  ['COPPER_OXIDIZED',   { name: 'Oxidized Copper', hard: 3, all: 'copper_oxidized' }],
  ['CLOUD',             { name: 'Cloud', hard: 0.2, all: 'cloud', see: true }],
  ['RAINBOW',           { name: 'Rainbow Block', hard: 0.6, all: 'rainbow', mesh: 'glow' }],
];

export const NEW_B = {};
export const NEW_BLOCKS = [];
LIST.forEach(([key, def], i) => { NEW_B[key] = FIRST_ID + i; NEW_BLOCKS.push(def); });
export const LAST_ID = FIRST_ID + LIST.length - 1;

// Copper turns green in these steps.
export const COPPER_STAGES = ['COPPER_BLOCK', 'COPPER_EXPOSED', 'COPPER_WEATHERED', 'COPPER_OXIDIZED'].map(k => NEW_B[k]);

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const STONE = rgb('#7f7f7f');
const RAINBOW = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#5e35b1', '#d81b60'].map(rgb);
const hot = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r;

// Each painter gets the pixel (x, y) and a random function, and returns [r, g, b], or null to leave a hole.
const stripe = (x, y, a, b, w) => (Math.floor((x + y) / w) % 2 ? a : b);
export const WORLD_TILES = {
  mycelium_top: (x, y, r) => (r() < 0.25 ? rgb('#9a8aa8') : rgb('#7a6a84')),
  mycelium_side: (x, y, r) => (y < 4 + (x % 3 === 0 ? 1 : 0) ? rgb('#7a6a84') : rgb('#7a5230')),
  mush_stem: (x) => (x % 4 === 0 ? rgb('#cfc6ae') : rgb('#ebe4d0')),
  mush_red: (x, y) => (hot(x, y, 4, 4, 2.6) || hot(x, y, 11, 8, 3) || hot(x, y, 5, 12, 2) ? rgb('#f4f0e6') : rgb('#c8322d')),
  mush_brown: (x, y) => (hot(x, y, 10, 4, 2.4) || hot(x, y, 4, 10, 3) || hot(x, y, 12, 13, 1.8) ? rgb('#b78a62') : rgb('#8a5a3a')),
  packed_ice: (x, y, r) => ((x + y * 2) % 7 === 0 ? rgb('#c8e4ff') : r() < 0.1 ? rgb('#6a9ee0') : rgb('#8fb8f0')),
  terra_red: (x, y) => (y % 5 === 0 ? rgb('#913a27') : rgb('#a8452f')),
  terra_orange: (x, y) => (y % 5 === 0 ? rgb('#b05f22') : rgb('#c9702c')),
  terra_yellow: (x, y) => (y % 5 === 0 ? rgb('#b88e2e') : rgb('#d4a53a')),
  terra_white: (x, y) => (y % 5 === 0 ? rgb('#bfb0a2') : rgb('#d8c8b8')),
  bamboo: (x, y, r) => {
    if (x >= 6 && x <= 9) return y % 8 === 0 ? rgb('#3f6a1c') : x === 6 ? rgb('#5a8a28') : rgb('#79b035');
    const leaf = (y === 5 && (x === 10 || x === 11 || x === 12)) || (y === 11 && (x === 5 || x === 4 || x === 3));
    return leaf ? rgb('#5faa3a') : null;
  },
  frosting_top: (x, y, r) => (r() < 0.07 ? [rgb('#ffe066'), rgb('#7ad8ff'), rgb('#ffffff')][Math.floor(r() * 3)] : rgb('#f6a0c4')),
  frosting_side: (x, y) => (y < 5 + (x % 4 < 2 ? 3 : 0) ? rgb('#f6a0c4') : rgb('#5a3320')),
  chocolate: (x, y) => (x % 8 === 0 || y % 8 === 0 ? rgb('#3f220f') : rgb('#5a3320')),
  candy_stripe: (x, y) => stripe(x, y, rgb('#e8e8e8'), rgb('#d92b3a'), 4),
  lolli_pink: (x, y) => stripe(x, y, rgb('#ff9ccc'), rgb('#ffffff'), 3),
  lolli_blue: (x, y) => stripe(x, y, rgb('#5ec8ff'), rgb('#ffffff'), 3),
  basalt: (x, y, r) => (x % 5 === 0 ? rgb('#2a2a30') : r() < 0.1 ? rgb('#555560') : rgb('#3a3a40')),
  crystal_blue: (x, y) => (Math.abs(x - y) < 2 ? rgb('#d8f8ff') : (x + y) % 9 === 0 ? rgb('#2a9ad8') : rgb('#4fd6ff')),
  crystal_pink: (x, y) => (Math.abs(x - y) < 2 ? rgb('#ffe0f4') : (x + y) % 9 === 0 ? rgb('#c43aa0') : rgb('#ff6fd0')),
  calcite: (x, y, r) => (r() < 0.12 ? rgb('#d4d2c8') : rgb('#ecebe4')),
  amethyst: (x, y) => ((x + y) % 8 < 2 ? rgb('#b48be8') : rgb('#8a5fc9')),
  budding: (x, y) => (hot(x, y, 4, 4, 2) || hot(x, y, 11, 10, 2.4) || hot(x, y, 4, 12, 1.6) ? rgb('#c9a8f5') : rgb('#7a4fb8')),
  cluster: (x, y) => {
    const spike = (cx, top) => y >= top && Math.abs(x - cx) <= (y - top) / 3;
    return spike(4, 5) || spike(8, 1) || spike(12, 6) ? (x % 2 ? rgb('#c9a0ff') : rgb('#a070e8')) : null;
  },
  moss: (x, y, r) => (r() < 0.2 ? rgb('#6a9a38') : rgb('#4f7a2a')),
  berries: (x, y) => {
    if (x === 7 || x === 8) return rgb('#3f7a2a');
    return (hot(x, y, 4, 9, 1.6) || hot(x, y, 11, 6, 1.6) || hot(x, y, 4, 14, 1.4)) ? rgb('#ffb02e') : null;
  },
  azalea: (x, y, r) => {
    if (y < 4 + Math.abs(x - 8) * 0.4 && Math.abs(x - 8) > 3) return null;
    if (y < 2) return null;
    return r() < 0.14 ? rgb('#f58ac8') : r() < 0.5 ? rgb('#4a8a32') : rgb('#3a7a28');
  },
  dripstone: (x, y, r) => (y % 4 === 0 ? rgb('#7a6048') : r() < 0.15 ? rgb('#a08068') : rgb('#8a6f58')),
  stalagmite: (x, y) => (Math.abs(x - 7.5) <= (y + 1) / 2.4 ? (x < 8 ? rgb('#9a7e66') : rgb('#7a6048')) : null),
  stalactite: (x, y) => (Math.abs(x - 7.5) <= (16 - y) / 2.4 ? (x < 8 ? rgb('#9a7e66') : rgb('#7a6048')) : null),
  copper_ore: (x, y, r) => (r() < 0.16 ? rgb('#e0894a') : STONE),
  copper: (x, y) => (x % 8 === 0 || y % 8 === 0 ? rgb('#a85a35') : rgb('#c8764a')),
  copper_exposed: (x, y) => (x % 8 === 0 || y % 8 === 0 ? rgb('#8a7050') : rgb('#a8855a')),
  copper_weathered: (x, y, r) => (x % 8 === 0 || y % 8 === 0 ? rgb('#4a7a62') : r() < 0.2 ? rgb('#a8855a') : rgb('#5f9a7a')),
  copper_oxidized: (x, y) => (x % 8 === 0 || y % 8 === 0 ? rgb('#2f7a68') : rgb('#3fa088')),
  cloud: (x, y, r) => (r() < 0.15 ? rgb('#dde8f4') : rgb('#f6f9ff')),
  rainbow: (x, y) => RAINBOW[Math.floor(((x + y) / 30) * 7)],
};
export const WORLD_TILE_NAMES = Object.keys(WORLD_TILES);

// Average colour of each tile: used for the block in the player's hand and on maps.
export const WORLD_COLORS = {
  mycelium_top: '#7a6a84', mycelium_side: '#7a5230', mush_stem: '#ebe4d0', mush_red: '#c8322d', mush_brown: '#8a5a3a',
  packed_ice: '#8fb8f0', terra_red: '#a8452f', terra_orange: '#c9702c', terra_yellow: '#d4a53a', terra_white: '#d8c8b8',
  bamboo: '#79b035', frosting_top: '#f6a0c4', frosting_side: '#5a3320', chocolate: '#5a3320', candy_stripe: '#e8a0a8',
  lolli_pink: '#ff9ccc', lolli_blue: '#5ec8ff', basalt: '#3a3a40', crystal_blue: '#4fd6ff', crystal_pink: '#ff6fd0',
  calcite: '#ecebe4', amethyst: '#8a5fc9', budding: '#7a4fb8', cluster: '#a070e8', moss: '#4f7a2a', berries: '#ffb02e',
  azalea: '#3a7a28', dripstone: '#8a6f58', stalagmite: '#8a6f58', stalactite: '#8a6f58', copper_ore: '#7f7f7f',
  copper: '#c8764a', copper_exposed: '#a8855a', copper_weathered: '#5f9a7a', copper_oxidized: '#3fa088',
  cloud: '#f6f9ff', rainbow: '#fdd835',
};

// Paint one tile if it is ours. Returns false for tiles that belong to blocks.js.
export function paintWorldTile(ctx, ox, oy, name, r) {
  const fn = WORLD_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    if (!base) continue;                         // a hole: the sky shows through (bamboo, vines, crystals)
    const k = 1 + (r() - 0.5) * 0.12;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
