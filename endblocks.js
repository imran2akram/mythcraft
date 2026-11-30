// Blocks and items for the outer End: purpur, chorus plants, the End Gateway, End City chests, Shulker Boxes.
// No imports (tests load it without Three.js). blocks.js adds these to B, BLOCKS, TILE_NAMES and the texture painter,
// and items.js adds the items. To renumber: change FIRST_ID / FIRST_ITEM and nothing else.

export const FIRST_ID = 167;        // after the world-feature blocks (see README, Ids)
export const FIRST_ITEM = 1094;     // after the rides and pets items

// [key, definition]: the order here is the order of the ids.
const LIST = [
  ['PURPUR_BLOCK',    { name: 'Purpur Block', hard: 1.5, all: 'purpur' }],
  ['PURPUR_PILLAR',   { name: 'Purpur Pillar', hard: 1.5, top: 'purpur_pillar_top', side: 'purpur_pillar', bottom: 'purpur_pillar_top' }],
  ['END_STONE_BRICKS', { name: 'End Stone Bricks', hard: 3, all: 'end_bricks' }],
  ['CHORUS_PLANT',    { name: 'Chorus Plant', hard: 0.4, all: 'chorus_plant' }],
  ['CHORUS_FLOWER',   { name: 'Chorus Flower', hard: 0.4, all: 'chorus_flower' }],
  ['END_GATEWAY',     { name: 'End Gateway', solid: false, hard: 0, all: 'end_gateway', mesh: 'glow' }],
  ['SHULKER_BOX',     { name: 'Shulker Box', hard: 2, top: 'shulker_top', side: 'shulker_side', bottom: 'shulker_top' }],
  ['DRAGON_HEAD',     { name: 'Dragon Head', hard: 1.5, top: 'dragon_head_top', side: 'dragon_head', bottom: 'dragon_head_top' }],
  ['END_CITY_CHEST',  { name: 'End City Chest', hard: 2.5, top: 'endchest_top', side: 'endchest', bottom: 'purpur' }],
  ['END_SHIP_CHEST',  { name: 'End Ship Chest', hard: 2.5, top: 'endchest_top', side: 'endchest', bottom: 'purpur' }],
];

export const EB = {};
export const END_BLOCKS = [];
LIST.forEach(([key, def], i) => { EB[key] = FIRST_ID + i; END_BLOCKS.push(def); });
export const LAST_ID = FIRST_ID + LIST.length - 1;

// Items: the Elytra (wings), Chorus Fruit, Firework Rocket and the Shulker Shell.
export const END_I = { ELYTRA: FIRST_ITEM, CHORUS_FRUIT: FIRST_ITEM + 1, FIREWORK_ROCKET: FIRST_ITEM + 2, SHULKER_SHELL: FIRST_ITEM + 3 };

// ---------- item drawings (32 x 32 canvas context) ----------
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
function poly(g, c, pts) {
  g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) g.lineTo(x, y);
  g.closePath(); g.fill();
}
export const END_ITEMS = {
  [END_I.ELYTRA]: { name: 'Elytra', draw: g => {            // two grey-purple wings
    poly(g, '#8a8aa0', [[16, 6], [3, 14], [5, 27], [15, 22]]);
    poly(g, '#8a8aa0', [[16, 6], [29, 14], [27, 27], [17, 22]]);
    poly(g, '#b4b4cc', [[16, 8], [7, 14], [8, 22], [15, 19]]);
    poly(g, '#b4b4cc', [[16, 8], [25, 14], [24, 22], [17, 19]]);
    rect(g, '#5a5a70', 15, 6, 2, 17);
  } },
  [END_I.CHORUS_FRUIT]: { name: 'Chorus Fruit', draw: g => {
    disc(g, '#8a5a98', 16, 17, 9); disc(g, '#b88ac4', 13, 14, 4); rect(g, '#5a3a68', 15, 5, 2, 5);
  } },
  [END_I.FIREWORK_ROCKET]: { name: 'Firework Rocket', draw: g => {
    rect(g, '#d8d0c0', 13, 11, 6, 14); rect(g, '#d92b3a', 13, 11, 6, 4); poly(g, '#d92b3a', [[13, 11], [19, 11], [16, 4]]);
    rect(g, '#8a5a2b', 15, 25, 2, 5); rect(g, '#f5c518', 13, 18, 6, 2);
  } },
  [END_I.SHULKER_SHELL]: { name: 'Shulker Shell', draw: g => {
    rect(g, '#7e4f8a', 5, 13, 22, 12); rect(g, '#9b6ba6', 5, 13, 22, 5); rect(g, '#d8c8e8', 5, 17, 22, 2);
    rect(g, '#5a3668', 5, 24, 22, 2);
  } },
};

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const END_TILE_NAMES = [
  'purpur', 'purpur_pillar', 'purpur_pillar_top', 'end_bricks', 'chorus_plant', 'chorus_flower', 'end_gateway',
  'shulker_top', 'shulker_side', 'dragon_head', 'dragon_head_top', 'endchest', 'endchest_top',
];
export const END_COLORS = {
  purpur: '#a97fb0', purpur_pillar: '#a57cab', purpur_pillar_top: '#b48cba', end_bricks: '#dde6a8', chorus_plant: '#7d4f8a',
  chorus_flower: '#d9c2e8', end_gateway: '#3a2a6a', shulker_top: '#8e5f99', shulker_side: '#8e5f99', dragon_head: '#2a2a30',
  dragon_head_top: '#3a3a42', endchest: '#7a4f86', endchest_top: '#8e5f99',
};
// Each painter gets the pixel (x, y) and a random function and returns [r, g, b].
export const END_TILES = {
  purpur: (x, y) => ((x % 8 === 0 || y % 8 === 0) ? rgb('#8f6597') : (x + y) % 8 === 4 ? rgb('#b992c0') : rgb('#a97fb0')),
  purpur_pillar: (x, y) => (x % 8 === 0 || x % 8 === 7 ? rgb('#8f6597') : y % 5 === 0 ? rgb('#b992c0') : rgb('#a57cab')),
  purpur_pillar_top: (x, y) => (Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) > 6 ? rgb('#8f6597') : rgb('#b48cba')),
  end_bricks: (x, y) => ((y % 8 === 0 || (x + (Math.floor(y / 8) % 2) * 4) % 8 === 0) ? rgb('#b8c07a') : rgb('#dde6a8')),
  chorus_plant: (x, y, r) => ((x + y) % 6 === 0 || r() < 0.05 ? rgb('#4a2a58') : (x * 3 + y) % 7 < 2 ? rgb('#9468a4') : rgb('#7d4f8a')),
  chorus_flower: (x, y) => ((x > 3 && x < 12 && y > 3 && y < 12) ? ((x + y) % 2 ? rgb('#efe0f8') : rgb('#d9c2e8')) : rgb('#b896c8')),
  end_gateway: (x, y, r) => (r() < 0.12 ? rgb('#7fe8ff') : ((x + y * 2) % 9 < 2 ? rgb('#6a3aa8') : rgb('#241848'))),
  shulker_top: (x, y) => (Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) > 6 ? rgb('#6e4678') : rgb('#8e5f99')),
  shulker_side: (x, y) => (y === 7 || y === 8 ? rgb('#d8c8e8') : y < 7 ? rgb('#9b6ba6') : rgb('#7e4f8a')),
  dragon_head: (x, y) => ((y > 4 && y < 8 && (x === 3 || x === 4 || x === 11 || x === 12)) ? rgb('#c35cff')
    : (y === 11 && x > 3 && x < 12 && x % 2 === 0) ? rgb('#e8e8e8') : rgb('#2a2a30')),
  dragon_head_top: (x, y) => ((x === 3 || x === 12) && y > 9 ? rgb('#d8d8d8') : rgb('#3a3a42')),
  endchest: (x, y) => ((y === 6 || y === 7) ? rgb('#d8c8e8') : (x === 7 || x === 8) && y > 4 && y < 10 ? rgb('#f0e0a8') : rgb('#7a4f86')),
  endchest_top: (x, y) => (x === 0 || x === 15 || y === 0 || y === 15 ? rgb('#5a3668') : rgb('#8e5f99')),
};

// Paint one tile at (ox, oy) of the atlas. Returns false if `name` is not an End tile.
export function paintEndTile(ctx, ox, oy, name, r) {
  const fn = END_TILES[name];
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
