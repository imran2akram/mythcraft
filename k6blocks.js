// Blocks for Food and cooking (ideas 401-420): kitchen appliances, the Fridge, the Shop Counter and the Picnic Blanket.
// Ids follow the other features (see README, Ids): change FIRST_ID and nothing else. No imports, so tests can load it alone.
// blocks.js adds these to B, BLOCKS, TILE_NAMES and the texture painter.

export const FIRST_ID = 567;

// [key, definition]: the order here is the order of the ids.
const LIST = [
  ['PIZZA_OVEN',        { name: 'Pizza Oven', hard: 2, top: 'k6_oven_top', side: 'k6_oven_side', bottom: 'k6_oven_top' }],
  ['ICE_CREAM_MACHINE', { name: 'Ice Cream Machine', hard: 2, top: 'k6_ice_top', side: 'k6_ice_side', bottom: 'k6_ice_top' }],
  ['BBQ_GRILL',         { name: 'BBQ Grill', hard: 2, top: 'k6_bbq_top', side: 'k6_bbq_side', bottom: 'k6_bbq_top' }],
  ['TOASTER',           { name: 'Toaster', hard: 1.5, top: 'k6_toast_top', side: 'k6_toast_side', bottom: 'k6_toast_top' }],
  ['MICROWAVE',         { name: 'Microwave', hard: 1.5, top: 'k6_micro_top', side: 'k6_micro_side', bottom: 'k6_micro_top' }],
  ['POPCORN_MAKER',     { name: 'Popcorn Maker', hard: 1.5, top: 'k6_pop_top', side: 'k6_pop_side', bottom: 'k6_pop_top' }],
  ['FRIDGE',            { name: 'Fridge', hard: 2, top: 'k6_fridge_top', side: 'k6_fridge_side', bottom: 'k6_fridge_top' }],
  ['SHOP_COUNTER',      { name: 'Shop Counter', hard: 1.5, top: 'k6_counter_top', side: 'k6_counter_side', bottom: 'planks' }],
  // a flat blanket you can walk over (like a carpet)
  ['PICNIC_BLANKET',    { name: 'Picnic Blanket', hard: 0.1, solid: false, pick: true, shape: 'box', box: [[0, 0, 0, 1, 0.0625, 1]], all: 'k6_picnic' }],
];

export const K6_B = {};
export const K6_BLOCKS = [];
LIST.forEach(([key, def], i) => { K6_B[key] = FIRST_ID + i; K6_BLOCKS.push(def); });
export const LAST_ID = FIRST_ID + LIST.length - 1;
export const K6_APPLIANCES = ['PIZZA_OVEN', 'ICE_CREAM_MACHINE', 'BBQ_GRILL', 'TOASTER', 'MICROWAVE', 'POPCORN_MAKER'].map(k => K6_B[k]);

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const box = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const speck = (a, b) => (x, y, r) => (r() < 0.2 ? rgb(b) : rgb(a));
// A front with a window: frame colour, glass colour, body colour.
const windowed = (body, frame, glass) => (x, y) => (box(x, y, 4, 4, 11, 11) ? rgb(glass) : box(x, y, 3, 3, 12, 12) ? rgb(frame) : rgb(body));

export const K6_TILES = {
  k6_oven_top: speck('#8a5a3a', '#9a6a46'),
  k6_oven_side: (x, y) => (box(x, y, 4, 7, 11, 12) ? rgb('#ff8a1a') : box(x, y, 3, 6, 12, 13) ? rgb('#3a2418') : (x + y) % 4 === 0 ? rgb('#a86a44') : rgb('#b87a52')),
  k6_ice_top: speck('#f2c8e0', '#ffe0f0'),
  k6_ice_side: (x, y) => (box(x, y, 6, 3, 9, 6) ? rgb('#ffffff') : box(x, y, 5, 7, 10, 12) ? rgb('#e05a9a') : y > 13 ? rgb('#8a8a96') : rgb('#f6b6d6')),
  k6_bbq_top: (x, y) => (y % 3 === 0 ? rgb('#2a2a2e') : rgb('#4a4a50')),
  k6_bbq_side: (x, y) => (y < 4 ? rgb('#d8d8dc') : box(x, y, 2, 6, 13, 12) ? (x % 2 ? rgb('#ff6a1a') : rgb('#2a2a2e')) : rgb('#3a3a40')),
  k6_toast_top: speck('#c8c8d0', '#dcdce4'),
  k6_toast_side: (x, y) => (box(x, y, 3, 2, 5, 3) || box(x, y, 10, 2, 12, 3) ? rgb('#d8a860') : box(x, y, 12, 9, 13, 10) ? rgb('#e03030') : rgb('#b8b8c0')),
  k6_micro_top: speck('#e4e4ea', '#f2f2f8'),
  k6_micro_side: (x, y) => (box(x, y, 11, 4, 13, 11) ? rgb('#3a3a46') : box(x, y, 3, 4, 10, 11) ? rgb('#4a6a7a') : rgb('#d4d4dc')),
  k6_pop_top: (x, y) => (box(x, y, 3, 3, 12, 12) ? rgb('#fff6d8') : rgb('#d83030')),
  k6_pop_side: (x, y) => (y < 8 ? ((x >> 1) % 2 ? rgb('#fff6d8') : rgb('#e8e0c8')) : (x >> 1) % 2 ? rgb('#e03030') : rgb('#fff')),
  k6_fridge_top: speck('#e8f0f4', '#f4fafc'),
  k6_fridge_side: (x, y) => (y === 7 ? rgb('#8a9aa4') : box(x, y, 12, 2, 13, 5) || box(x, y, 12, 9, 13, 13) ? rgb('#5a6a74') : rgb('#dce8ee')),
  k6_counter_top: (x, y) => (y % 8 === 0 ? rgb('#6a4a28') : rgb('#a67c42')),
  k6_counter_side: (x, y) => (y < 5 ? ((x >> 2) % 2 ? rgb('#e03030') : rgb('#fff')) : box(x, y, 3, 7, 12, 12) ? rgb('#f4e8c8') : rgb('#b58a4e')),
  k6_picnic: (x, y) => (((x >> 2) + (y >> 2)) % 2 ? rgb('#ffffff') : rgb('#e04040')),
};
export const K6_TILE_NAMES = Object.keys(K6_TILES);

export const K6_COLORS = {
  k6_oven_top: '#8a5a3a', k6_oven_side: '#b87a52', k6_ice_top: '#f2c8e0', k6_ice_side: '#f6b6d6', k6_bbq_top: '#4a4a50',
  k6_bbq_side: '#3a3a40', k6_toast_top: '#c8c8d0', k6_toast_side: '#b8b8c0', k6_micro_top: '#e4e4ea', k6_micro_side: '#d4d4dc',
  k6_pop_top: '#d83030', k6_pop_side: '#fff6d8', k6_fridge_top: '#e8f0f4', k6_fridge_side: '#dce8ee', k6_counter_top: '#a67c42',
  k6_counter_side: '#b58a4e', k6_picnic: '#e04040',
};

// Paint one tile if it is ours. Returns false for tiles that belong to other files.
export function paintK6Tile(ctx, ox, oy, name, r) {
  const fn = K6_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    if (!base) continue;
    const k = 1 + (r() - 0.5) * 0.08;
    ctx.fillStyle = `rgb(${Math.min(255, base[0] * k) | 0},${Math.min(255, base[1] * k) | 0},${Math.min(255, base[2] * k) | 0})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
