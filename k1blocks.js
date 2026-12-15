// K1 Building and blocks (ideas 301-320): doors, lifts, belts, bridges, statues, switches, fans, fireplaces, pools...
// Ids, block definitions, items and textures. No imports except the colour list, so tests can load it alone.
// Ids follow on from the Material Forge (README, Ids): change FIRST_ID / FIRST_ITEM only.
// Shapes use the building shape system (buildblocks.js): `fbox` is a box shape that turns with the block's facing.
import { COLORS16 } from './buildblocks.js';

export const FIRST_ID = 465;
export const FIRST_ITEM = 1311;

const KEYS = [
  'GLASS_DOOR', 'SLIDING_DOOR', 'ELEVATOR', 'ESCALATOR', 'MOVING_PLATFORM', 'CONVEYOR', 'BRIDGE_STARTER', 'FOUNTAIN',
  'STATUE', 'LIGHT_SWITCH', 'LIGHT_SWITCH_ON', 'LANTERN_OFF', 'CEILING_FAN', 'FIREPLACE', 'BUNK_BED', 'POOL_TILE', 'HOT_TUB',
  'SLIDE', 'SECRET_SHELF', 'SECRET_SHELF_OPEN', 'TRAPDOOR_FLOOR', 'TRAPDOOR_FLOOR_OPEN', 'ROOM_LAMP', 'ROOM_LAMP_ON',
];
export const K1_B = {};
KEYS.forEach((k, i) => { K1_B[k] = FIRST_ID + i; });
COLORS16.forEach((c, i) => { K1_B[`PANE_${c.key}`] = FIRST_ID + KEYS.length + i; });     // 16 stained glass panes
export const LAST_ID = FIRST_ID + KEYS.length + 15;
export const PANE_IDS = COLORS16.map(c => K1_B[`PANE_${c.key}`]);

export const K1_I = { CHISEL: FIRST_ITEM, WALLPAPER_ROLL: FIRST_ITEM + 1 };
export const K1_ITEMS = {
  [K1_I.CHISEL]: { name: 'Sculptor Chisel', shape: 'pickaxe', color: '#c8c8d4' },
  [K1_I.WALLPAPER_ROLL]: { name: 'Wallpaper Roll', shape: 'scroll', color: '#e89ac0' },
};

const ARROW_TILES = ['n', 'e', 's', 'w'];       // a tile per facing for blocks with an arrow on top
const arrowTiles = base => ARROW_TILES.map(d => `${base}_${d}`);

// Boxes are in block units; the 7th number of a box (if any) is its own tile. `rotTiles` picks the tile by facing.
const def = (key, d) => ({ key, d });
const LIST = [
  def('GLASS_DOOR', { name: 'Glass Door', hard: 0.5, all: 'k1_gdoor_lo', alt: 'k1_gdoor_up', shape: 'door', clear: true }),
  def('SLIDING_DOOR', { name: 'Sliding Door', hard: 2, all: 'k1_sdoor_lo', alt: 'k1_sdoor_up', shape: 'door', slide: true, clear: true }),
  def('ELEVATOR', { name: 'Elevator Pad', hard: 2, top: 'k1_elev_top', side: 'k1_elev_side', bottom: 'k1_elev_side' }),
  def('ESCALATOR', { name: 'Escalator', hard: 2, top: 'k1_escal_top', side: 'k1_escal_side', bottom: 'k1_escal_side', shape: 'stairs', clear: true }),
  def('MOVING_PLATFORM', { name: 'Moving Platform', hard: 2, shape: 'fbox', clear: true, box: [[0, 0, 0, 1, 0.5, 1]], rotTiles: arrowTiles('k1_plat') }),
  def('CONVEYOR', { name: 'Conveyor Belt', hard: 1, shape: 'fbox', clear: true, box: [[0, 0, 0, 1, 0.25, 1]], rotTiles: arrowTiles('k1_conv') }),
  def('BRIDGE_STARTER', { name: 'Bridge Starter', hard: 2, shape: 'fbox', clear: true, box: [[0, 0, 0, 1, 1, 1]], rotTiles: arrowTiles('k1_bridge') }),
  def('FOUNTAIN', {
    name: 'Fountain', hard: 2, all: 'k1_fountain', shape: 'fbox', clear: true,
    box: [[0, 0, 0, 1, 0.3, 1], [0.1, 0.3, 0.1, 0.9, 0.5, 0.9, 'k1_fountain_water'], [0.4, 0.3, 0.4, 0.6, 1, 0.6]],
  }),
  def('STATUE', { name: 'Statue', hard: 3, all: 'k1_statue', shape: 'fbox', clear: true, box: [[0.05, 0, 0.05, 0.95, 0.15, 0.95]] }),
  def('LIGHT_SWITCH', { name: 'Light Switch', hard: 0.4, solid: false, pick: true, all: 'k1_switch_off', shape: 'box', box: [[0.3, 0, 0.3, 0.7, 0.2, 0.7], [0.45, 0.2, 0.45, 0.55, 0.45, 0.55]] }),
  def('LIGHT_SWITCH_ON', { name: 'Light Switch (on)', hard: 0.4, solid: false, pick: true, all: 'k1_switch_on', shape: 'box', box: [[0.3, 0, 0.3, 0.7, 0.2, 0.7], [0.45, 0.2, 0.45, 0.55, 0.45, 0.55]] }),
  def('LANTERN_OFF', {
    name: 'Lantern (off)', hard: 0.5, solid: false, pick: true, all: 'k1_lantern_off', shape: 'box',
    box: [[0.3125, 0, 0.3125, 0.6875, 0.4375, 0.6875], [0.375, 0.4375, 0.375, 0.625, 0.5625, 0.625]],
  }),
  def('CEILING_FAN', { name: 'Ceiling Fan', hard: 0.6, solid: false, pick: true, all: 'k1_fan', shape: 'box', box: [[0.46, 0.5, 0.46, 0.54, 1, 0.54], [0.38, 0.38, 0.38, 0.62, 0.5, 0.62]] }),
  def('FIREPLACE', { name: 'Fireplace', hard: 3, top: 'k1_fire_top', side: 'k1_fire_side', bottom: 'k1_fire_top', mesh: 'glow' }),
  def('BUNK_BED', {
    name: 'Bunk Bed', hard: 1, top: 'k1_bunk_top', side: 'k1_bunk_side', bottom: 'k1_bunk_side', shape: 'fbox', clear: true,
    box: [[0, 0.1, 0, 1, 0.35, 1], [0, 0.6, 0, 1, 0.85, 1], [0, 0, 0, 0.1, 1, 0.1, 'k1_bunk_side'], [0.9, 0, 0, 1, 1, 0.1, 'k1_bunk_side'],
      [0, 0, 0.9, 0.1, 1, 1, 'k1_bunk_side'], [0.9, 0, 0.9, 1, 1, 1, 'k1_bunk_side']],
  }),
  def('POOL_TILE', { name: 'Pool Tile', hard: 1.5, all: 'k1_pool' }),
  def('HOT_TUB', {
    name: 'Hot Tub', hard: 1.5, solid: false, pick: true, top: 'k1_tub_top', side: 'k1_tub_side', bottom: 'k1_tub_side', shape: 'box', clear: true,
    box: [[0, 0, 0, 1, 0.85, 1]],
  }),
  def('SLIDE', { name: 'House Slide', hard: 1.5, top: 'k1_slide', side: 'k1_slide_side', bottom: 'k1_slide_side', shape: 'stairs', clear: true }),
  def('SECRET_SHELF', { name: 'Secret Bookshelf Door', hard: 1.5, all: 'k1_shelf' }),
  def('SECRET_SHELF_OPEN', { name: 'Secret Bookshelf Door (open)', hard: 1.5, solid: false, pick: true, all: 'k1_shelf_open', shape: 'box', box: [[0, 0, 0, 0.2, 1, 1]] }),
  def('TRAPDOOR_FLOOR', { name: 'Trapdoor Floor', hard: 2, top: 'k1_hatch', side: 'k1_hatch_side', bottom: 'k1_hatch_side' }),
  def('TRAPDOOR_FLOOR_OPEN', {
    name: 'Trapdoor Floor (open)', hard: 2, solid: false, pick: true, all: 'k1_hatch_open', shape: 'box',
    box: [[0, 0.8, 0, 1, 1, 0.12], [0, 0.8, 0.88, 1, 1, 1], [0, 0.8, 0.12, 0.12, 1, 0.88], [0.88, 0.8, 0.12, 1, 1, 0.88]],
  }),
];
LIST.push(def('ROOM_LAMP', { name: 'Room Lamp', hard: 0.5, all: 'k1_lamp_off' }));
LIST.push(def('ROOM_LAMP_ON', { name: 'Room Lamp (on)', hard: 0.5, all: 'k1_lamp_on', mesh: 'glow' }));
COLORS16.forEach(c => LIST.push(def(`PANE_${c.key}`, { name: `${c.name} Stained Glass Pane`, hard: 0.3, all: `stained_${c.key.toLowerCase()}`, shape: 'pane', clear: true })));
export const K1_BLOCKS = LIST.map(e => e.d);

// Pairs that switch between two ids when used or powered.
export const REDSTONE_PAIRS = [
  [K1_B.SECRET_SHELF, K1_B.SECRET_SHELF_OPEN], [K1_B.TRAPDOOR_FLOOR, K1_B.TRAPDOOR_FLOOR_OPEN], [K1_B.ROOM_LAMP, K1_B.ROOM_LAMP_ON],
];
export const TOGGLE_PAIRS = [...REDSTONE_PAIRS, [K1_B.LIGHT_SWITCH, K1_B.LIGHT_SWITCH_ON]];
export const K1_NEEDS = {};        // breaks fast with any pickaxe (set by main.js like the other blocks): stone-like ones only
for (const k of ['FIREPLACE', 'POOL_TILE', 'STATUE', 'FOUNTAIN']) K1_NEEDS[K1_B[k]] = 1;

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const box = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const edge = (x, y, n = 1) => x < n || y < n || x > 15 - n || y > 15 - n;
const WOOD = rgb('#b58a4e'), WOOD_D = rgb('#8a6234'), STONE = rgb('#8a8a90'), STONE_D = rgb('#5e5e66'), IRON = rgb('#c8c8d0');

// An arrow in a belt-like tile: `f` is the facing (0 north .. 3 west); the arrow points that way.
function arrowPixel(f, x, y, bg, fg) {
  const dx = [0, 1, 0, -1][f], dz = [-1, 0, 1, 0][f];
  const a = dx * (x - 7.5) + dz * (y - 7.5);                  // along the arrow, positive is forward
  const c = Math.abs(-dz * (x - 7.5) + dx * (y - 7.5));        // across it
  if ((c < 1.6 && a > -5.5 && a < 3) || (a >= 3 && a < 7 && c < 7.5 - a)) return fg;
  return bg;
}
const arrowTile = (f, base, bg, fg) => (x, y) => (edge(x, y) ? base : arrowPixel(f, x, y, bg, fg));

const glassDoor = upper => (x, y) => {
  const frame = x < 2 || x > 13 || (upper ? y < 2 : y > 13);
  if (frame || (!upper && x > 11 && y > 6 && y < 9)) return frame ? IRON : rgb('#e8c050');           // handle
  if ((x + y) % 7 === 0 && x > 2 && x < 13) return [225, 245, 255];                                      // shine
  return null;
};
const slideDoor = upper => (x, y) => {
  if (edge(x, y, 1)) return STONE_D;
  if (upper ? y < 11 && x > 3 && x < 12 && y > 3 : false) return rgb('#bfe6f2');                        // little window
  if (x === 7 || x === 8) return STONE_D;                                                                // the two panels meet
  return (y % 4 === 0) ? rgb('#b4b4bc') : IRON;
};
const TILES = {
  k1_gdoor_lo: glassDoor(false), k1_gdoor_up: glassDoor(true),
  k1_sdoor_lo: slideDoor(false), k1_sdoor_up: slideDoor(true),
  k1_elev_top: (x, y) => (edge(x, y, 2) ? rgb('#e8c050') : box(x, y, 6, 3, 9, 7) && Math.abs(x - 7.5) < 5 - (y - 3) ? rgb('#3a3a40') : box(x, y, 6, 9, 9, 12) && y > 9 + Math.abs(x - 7.5) - 1 ? rgb('#3a3a40') : rgb('#7c7c86')),
  k1_elev_side: (x, y) => (y < 3 || y > 12 ? rgb('#e8c050') : (x + y) % 6 < 2 ? rgb('#686872') : rgb('#7c7c86')),
  k1_escal_top: (x, y) => (y % 4 === 0 ? rgb('#2a2a30') : x < 2 || x > 13 ? rgb('#d8a020') : rgb('#9a9aa4')),
  k1_escal_side: (x, y) => (edge(x, y) ? rgb('#d8a020') : (y % 4 === 0 ? STONE_D : rgb('#6a6a74'))),
  k1_fountain: (x, y) => (edge(x, y) ? STONE_D : (x + y * 2) % 9 === 0 ? rgb('#a8a8b0') : STONE),
  k1_fountain_water: (x, y) => ((x + y) % 5 === 0 ? rgb('#a8d8ff') : rgb('#4a90e0')),
  k1_statue: (x, y) => (edge(x, y) ? STONE_D : (x * 3 + y * 5) % 7 === 0 ? rgb('#b0b0b8') : rgb('#9a9aa2')),
  k1_switch_off: (x, y) => (box(x, y, 6, 2, 9, 7) ? rgb('#a03030') : box(x, y, 6, 8, 9, 13) ? rgb('#ececec') : edge(x, y) ? rgb('#8a8a90') : rgb('#dcdce0')),
  k1_switch_on: (x, y) => (box(x, y, 6, 8, 9, 13) ? rgb('#40d060') : box(x, y, 6, 2, 9, 7) ? rgb('#ececec') : edge(x, y) ? rgb('#8a8a90') : rgb('#dcdce0')),
  k1_lantern_off: (x, y) => (edge(x, y, 2) ? rgb('#2a2a30') : (x + y) % 4 === 0 ? rgb('#4a4a50') : rgb('#6a5a40')),
  k1_fan: (x, y) => (edge(x, y, 2) ? rgb('#5e4020') : rgb('#a07840')),
  k1_fire_top: (x, y) => (box(x, y, 4, 4, 11, 11) ? rgb('#2a2a2a') : edge(x, y) ? STONE_D : STONE),
  k1_fire_side: (x, y) => {
    if (box(x, y, 3, 5, 12, 14)) {
      if (y > 10 + Math.abs(x - 7.5) * 0.3 - 1) return (x + y) % 3 ? rgb('#ff9a1a') : rgb('#ffd040');
      return (x * 5 + y * 3) % 7 === 0 ? rgb('#ff6a10') : rgb('#1c1210');
    }
    return (y % 4 === 3 || (x + (y >> 2) * 4) % 8 === 0) ? rgb('#6a4a3a') : rgb('#a05a40');       // bricks
  },
  k1_bunk_top: (x, y) => (y < 4 ? rgb('#f4f4f4') : x % 8 < 4 ? rgb('#4a8ae0') : rgb('#3a78d0')),
  k1_bunk_side: (x, y) => (edge(x, y) ? WOOD_D : (y % 5 === 0 ? WOOD_D : WOOD)),
  k1_pool: (x, y) => (x % 8 === 0 || y % 8 === 0 ? rgb('#e8f6fa') : (x + y) % 5 === 0 ? rgb('#7ad0e8') : rgb('#4ab8d8')),
  k1_tub_top: (x, y) => (edge(x, y, 2) ? WOOD_D : ((x * 3 + y * 7) % 11 === 0 ? rgb('#e8f8ff') : (x + y) % 4 === 0 ? rgb('#6ac0f0') : rgb('#4aa8e8'))),
  k1_tub_side: (x, y) => (x % 4 === 0 ? WOOD_D : WOOD),
  k1_slide: (x, y) => (x < 2 || x > 13 ? rgb('#e03030') : y % 6 === 0 ? rgb('#ffe060') : rgb('#f0c020')),
  k1_slide_side: (x, y) => (edge(x, y) ? rgb('#b02020') : rgb('#e03030')),
  k1_shelf: (x, y) => {                                   // a bookshelf (the secret one looks just the same)
    if (y < 2 || y > 13 || y === 7 || y === 8) return WOOD;
    const cols = [rgb('#a03030'), rgb('#3060a0'), rgb('#40803a'), rgb('#c09030'), rgb('#703a90')];
    return x % 3 === 2 ? rgb('#2a1a10') : cols[(x * 7 + (y > 8 ? 3 : 0)) % 5];
  },
  k1_shelf_open: (x, y) => (y % 5 === 0 ? WOOD_D : x < 3 ? rgb('#2a1a10') : WOOD),
  k1_hatch: (x, y) => (edge(x, y) ? WOOD_D : box(x, y, 6, 1, 9, 3) ? IRON : (x % 5 === 0 ? WOOD_D : WOOD)),
  k1_hatch_side: (x, y) => (edge(x, y) ? WOOD_D : WOOD),
  k1_lamp_off: (x, y) => (edge(x, y, 2) ? rgb('#8a8a90') : (x + y) % 4 === 0 ? rgb('#d8d4c0') : rgb('#e8e4d0')),
  k1_lamp_on: (x, y) => (edge(x, y, 2) ? rgb('#b0a060') : (x + y) % 5 === 0 ? rgb('#fffbe0') : rgb('#ffe888')),
  k1_hatch_open: (x, y) => (edge(x, y, 2) ? WOOD_D : WOOD),
};
for (let f = 0; f < 4; f++) {
  TILES[`k1_plat_${ARROW_TILES[f]}`] = arrowTile(f, rgb('#506890'), rgb('#7a90b8'), rgb('#ffe060'));
  TILES[`k1_conv_${ARROW_TILES[f]}`] = arrowTile(f, rgb('#2a2a30'), rgb('#4a4a52'), rgb('#ffd030'));
  TILES[`k1_bridge_${ARROW_TILES[f]}`] = arrowTile(f, WOOD_D, WOOD, rgb('#fff0c0'));
}
export const K1_TILE_NAMES = Object.keys(TILES);
export const K1_COLORS = {};
for (const n of K1_TILE_NAMES) K1_COLORS[n] = '#9a9aa4';
Object.assign(K1_COLORS, {
  k1_gdoor_lo: '#bfe6f2', k1_gdoor_up: '#bfe6f2', k1_elev_top: '#7c7c86', k1_elev_side: '#7c7c86', k1_fountain_water: '#4a90e0',
  k1_fire_top: '#7a7a80', k1_fire_side: '#a05a40', k1_bunk_top: '#4a8ae0', k1_bunk_side: '#b58a4e', k1_pool: '#4ab8d8',
  k1_tub_top: '#4aa8e8', k1_tub_side: '#b58a4e', k1_slide: '#f0c020', k1_slide_side: '#e03030', k1_shelf: '#b58a4e', k1_shelf_open: '#b58a4e',
  k1_hatch: '#b58a4e', k1_hatch_side: '#b58a4e', k1_hatch_open: '#b58a4e', k1_fan: '#a07840', k1_switch_off: '#dcdce0', k1_switch_on: '#dcdce0',
});

// Paint one tile; transparent pixels (null) are left empty. Returns false for tiles that are not ours.
export function paintK1Tile(ctx, ox, oy, name, r) {
  const fn = TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y);
    if (!base) continue;
    const k = 1 + (r() - 0.5) * 0.08;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
