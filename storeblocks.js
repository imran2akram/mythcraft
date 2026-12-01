// Blocks and items of the Coin Store update: furniture and TVs (normal game), vehicles (normal game) and the
// things that belong to store mods (More Ores gems, Mega Tools, Tech Pack...). Ids follow on from the creatures
// feature (see README, Ids): change FIRST_ID / FIRST_ITEM_ID and nothing else. No imports, so tests load it alone.
// blocks.js and items.js add these to B, BLOCKS, ITEMS and the texture painter.

export const FIRST_ID = 224;
export const FIRST_ITEM_ID = 1160;

// ---------- furniture (deco blocks: drawn as small box models by furniture.js, with facing in blockData) ----------
// solid: you can't walk through it (but it never hides the blocks next to it). sit: right-click sits on it.
export const FURNITURE = [
  ['CHAIR',          { name: 'Chair',           fur: 'chair', sit: 0.45 }],
  ['TABLE',          { name: 'Table',           fur: 'table', solid: true }],
  ['SOFA',           { name: 'Sofa',            fur: 'sofa', sit: 0.45, solid: true }],
  ['SOFA_BLUE',      { name: 'Blue Sofa',       fur: 'sofa_blue', sit: 0.45, solid: true }],
  ['LAMP',           { name: 'Lamp',            fur: 'lamp' }],
  ['SHELF',          { name: 'Shelf',           fur: 'shelf' }],
  ['TV',             { name: 'TV',              fur: 'tv', solid: true }],
  ['LOG_CHAIR',      { name: 'Log Chair',       fur: 'log_chair', sit: 0.45 }],
  ['STONE_TABLE',    { name: 'Stone Table',     fur: 'stone_table', solid: true }],
  ['MUSHROOM_STOOL', { name: 'Mushroom Stool',  fur: 'stool', sit: 0.4 }],
  ['SHELL_LAMP',     { name: 'Shell Lamp',      fur: 'shell_lamp' }],
  ['BAMBOO_CHAIR',   { name: 'Bamboo Chair',    fur: 'bamboo_chair', sit: 0.45 }],
  ['BAMBOO_TABLE',   { name: 'Bamboo Table',    fur: 'bamboo_table', solid: true }],
  ['FLOWER_VASE',    { name: 'Flower Vase',     fur: 'vase' }],
  ['LEAF_BUSH',      { name: 'Leaf Bush',       fur: 'bush' }],
  ['TELEPORT_STONE', { name: 'Teleport Stone',  fur: 'tele', solid: true }],
];

// Other blocks: a Wardrobe (27 slots like a chest), and the Tech Pack machines.
const OTHER = [
  ['WARDROBE',         { name: 'Wardrobe', hard: 1.5, top: 'wardrobe_top', side: 'wardrobe_side', bottom: 'wardrobe_top' }],
  ['SOLAR_PANEL',      { name: 'Solar Panel', hard: 1, top: 'solar_top', side: 'solar_side', bottom: 'solar_side' }],
  ['BATTERY',          { name: 'Battery', hard: 1, top: 'battery_top', side: 'battery_side', bottom: 'battery_top' }],
  ['ELECTRIC_FURNACE', { name: 'Electric Furnace', hard: 2, top: 'efurnace_top', side: 'efurnace_side', bottom: 'efurnace_top' }],
];

export const STORE_B = {};
export const STORE_BLOCKS = [];
let n = FIRST_ID;
for (const [key, f] of FURNITURE) {
  STORE_B[key] = n++;
  STORE_BLOCKS.push({ name: f.name, hard: 0.5, solid: !!f.solid, clear: !!f.solid, pick: true, deco: true, all: 'planks', fur: f.fur, sit: f.sit });
}
for (const [key, def] of OTHER) { STORE_B[key] = n++; STORE_BLOCKS.push(def); }
export const LAST_ID = n - 1;
export const FURNITURE_IDS = FURNITURE.map(([k]) => STORE_B[k]);
export const isFurniture = id => id >= FIRST_ID && id < FIRST_ID + FURNITURE.length;

// ---------- the TV ----------
export const TV_CHANNELS = ['Color Bars', 'Dragon Flight', 'Bouncing Slime', 'Night Sky', 'Soup Bubbles', 'Snowy Screen'];

// ---------- items ----------
// Vehicles (rides, see vehicles.js), then store-mod things.
const ITEM_KEYS = [
  'CAR_RED', 'CAR_BLUE', 'CAR_GREEN', 'CAR_YELLOW', 'BUS', 'TRUCK', 'TRACTOR', 'MOTORBIKE', 'TRAIN', 'PLANE', 'HELICOPTER',
  'MEGA_HAMMER', 'EXCAVATOR', 'RUBY', 'SAPPHIRE', 'TOPAZ',
  'RUBY_PICKAXE', 'RUBY_SWORD', 'SAPPHIRE_PICKAXE', 'SAPPHIRE_SWORD', 'TOPAZ_PICKAXE', 'TOPAZ_SWORD',
  'BACKPACK', 'PIZZA', 'HEARTY_STEW', 'APPLE_PIE', 'HONEY_COOKIE',
  'LIGHTNING_WAND', 'LEAP_WAND', 'SUN_WAND', 'PET_TREAT', 'PET_WHISTLE', 'CANDY_SEED', 'CRYSTAL_SEED', 'FROST_SEED',
];
export const STORE_I = {};
ITEM_KEYS.forEach((k, i) => { STORE_I[k] = FIRST_ITEM_ID + i; });
export const LAST_ITEM_ID = FIRST_ITEM_ID + ITEM_KEYS.length - 1;
export const VEHICLE_ITEM_KEYS = ITEM_KEYS.slice(0, 11);

// Tools of the store mods: [kind, tier]. (items.js registers them as tools.)
export const STORE_TOOLS = {
  [STORE_I.MEGA_HAMMER]: ['pickaxe', 4], [STORE_I.EXCAVATOR]: ['shovel', 4],
  [STORE_I.RUBY_PICKAXE]: ['pickaxe', 4], [STORE_I.RUBY_SWORD]: ['sword', 4],
  [STORE_I.SAPPHIRE_PICKAXE]: ['pickaxe', 4], [STORE_I.SAPPHIRE_SWORD]: ['sword', 4],
  [STORE_I.TOPAZ_PICKAXE]: ['pickaxe', 4], [STORE_I.TOPAZ_SWORD]: ['sword', 4],
};

// Food points of the Cooking Plus dishes (main.js adds them to survival.js FOODS).
export const STORE_FOOD_POINTS = { PIZZA: 9, HEARTY_STEW: 10, APPLE_PIE: 7, HONEY_COOKIE: 4 };

const CAR_COLORS = { CAR_RED: '#d83a3a', CAR_BLUE: '#3a6ad8', CAR_GREEN: '#3aa84a', CAR_YELLOW: '#e8c42a' };
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const wheels = (g, xs, y) => { for (const x of xs) { disc(g, '#222', x, y, 3.2); disc(g, '#aaa', x, y, 1.2); } };
const gem = (color) => g => {
  g.fillStyle = color;
  g.beginPath(); g.moveTo(16, 5); g.lineTo(27, 14); g.lineTo(16, 27); g.lineTo(5, 14); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.5)';
  g.beginPath(); g.moveTo(16, 5); g.lineTo(21, 12); g.lineTo(11, 12); g.closePath(); g.fill();
};
const wand = (color, tip) => g => {
  g.strokeStyle = '#6b4a2b'; g.lineWidth = 4; g.beginPath(); g.moveTo(7, 26); g.lineTo(22, 11); g.stroke();
  disc(g, color, 24, 9, 5); disc(g, tip, 24, 9, 2);
};
const seed = color => g => { for (const [x, y] of [[10, 12], [18, 10], [14, 18], [22, 18], [11, 23]]) disc(g, color, x, y, 3.4); };

export const STORE_ITEM_DEFS = {
  CAR_RED: { name: 'Red Car' }, CAR_BLUE: { name: 'Blue Car' }, CAR_GREEN: { name: 'Green Car' }, CAR_YELLOW: { name: 'Yellow Car' },
  BUS: { name: 'Bus', draw: g => { rect(g, '#f0b020', 3, 10, 26, 12); rect(g, '#bfe4ff', 5, 12, 5, 5); rect(g, '#bfe4ff', 12, 12, 5, 5); rect(g, '#bfe4ff', 19, 12, 5, 5); wheels(g, [9, 23], 23); } },
  TRUCK: { name: 'Truck', draw: g => { rect(g, '#7a8a9a', 3, 9, 16, 13); rect(g, '#d83a3a', 19, 13, 9, 9); rect(g, '#bfe4ff', 22, 14, 4, 4); wheels(g, [8, 15, 24], 23); } },
  TRACTOR: { name: 'Tractor', draw: g => { rect(g, '#3aa84a', 6, 12, 14, 8); rect(g, '#3aa84a', 8, 7, 7, 6); disc(g, '#222', 9, 22, 6); disc(g, '#888', 9, 22, 2.5); disc(g, '#222', 23, 24, 4); } },
  MOTORBIKE: { name: 'Motorbike', draw: g => { disc(g, '#222', 8, 23, 5); disc(g, '#222', 24, 23, 5); disc(g, '#aaa', 8, 23, 2); disc(g, '#aaa', 24, 23, 2); rect(g, '#d83a3a', 10, 14, 12, 5); rect(g, '#555', 20, 9, 3, 7); rect(g, '#555', 17, 8, 7, 2); } },
  TRAIN: { name: 'Train', draw: g => { rect(g, '#3a5a8a', 4, 11, 22, 11); rect(g, '#d83a3a', 20, 6, 7, 6); rect(g, '#222', 6, 6, 5, 5); rect(g, '#ffe14a', 23, 14, 3, 3); wheels(g, [9, 16, 23], 24); } },
  PLANE: { name: 'Plane', draw: g => { rect(g, '#f2f2f2', 4, 14, 24, 5); rect(g, '#d83a3a', 2, 8, 4, 8); rect(g, '#cfd6dc', 12, 7, 6, 18); rect(g, '#7ac0ff', 22, 14, 4, 3); } },
  HELICOPTER: { name: 'Helicopter', draw: g => { rect(g, '#555', 4, 6, 24, 2); rect(g, '#d83a3a', 8, 11, 14, 9); rect(g, '#bfe4ff', 18, 12, 4, 5); rect(g, '#d83a3a', 2, 13, 7, 3); rect(g, '#333', 10, 23, 14, 2); } },
  MEGA_HAMMER: { name: 'Mega Hammer', draw: g => { g.strokeStyle = '#6b4a2b'; g.lineWidth = 4; g.beginPath(); g.moveTo(9, 27); g.lineTo(21, 11); g.stroke(); rect(g, '#5ee6e6', 12, 4, 16, 9); rect(g, '#2fb8b8', 12, 10, 16, 3); } },
  EXCAVATOR: { name: 'Excavator', draw: g => { g.strokeStyle = '#6b4a2b'; g.lineWidth = 4; g.beginPath(); g.moveTo(8, 27); g.lineTo(22, 12); g.stroke(); g.fillStyle = '#5ee6e6'; g.beginPath(); g.moveTo(18, 4); g.lineTo(29, 10); g.lineTo(23, 17); g.lineTo(15, 10); g.closePath(); g.fill(); } },
  RUBY: { name: 'Ruby', draw: gem('#e0204a') }, SAPPHIRE: { name: 'Sapphire', draw: gem('#2a56e0') }, TOPAZ: { name: 'Topaz', draw: gem('#f0a020') },
  RUBY_PICKAXE: { name: 'Ruby Pickaxe', shape: 'pickaxe', color: '#e0204a' }, RUBY_SWORD: { name: 'Ruby Sword', shape: 'sword', color: '#e0204a' },
  SAPPHIRE_PICKAXE: { name: 'Sapphire Pickaxe', shape: 'pickaxe', color: '#2a56e0' }, SAPPHIRE_SWORD: { name: 'Sapphire Sword', shape: 'sword', color: '#2a56e0' },
  TOPAZ_PICKAXE: { name: 'Topaz Pickaxe', shape: 'pickaxe', color: '#f0a020' }, TOPAZ_SWORD: { name: 'Topaz Sword', shape: 'sword', color: '#f0a020' },
  BACKPACK: { name: 'Backpack', draw: g => { rect(g, '#b5651d', 7, 8, 18, 19); rect(g, '#8a4a12', 7, 8, 18, 5); rect(g, '#d8a060', 11, 17, 10, 7); rect(g, '#e8d040', 14, 14, 4, 3); } },
  PIZZA: { name: 'Pizza', draw: g => { disc(g, '#e8b040', 16, 17, 11); disc(g, '#d8402a', 16, 17, 9); for (const [x, y] of [[12, 14], [19, 13], [15, 20], [21, 20]]) disc(g, '#f0e0a0', x, y, 2); disc(g, '#3a8a2a', 11, 20, 1.5); } },
  HEARTY_STEW: { name: 'Hearty Stew', draw: g => { rect(g, '#6a4a2a', 5, 15, 22, 11); rect(g, '#b8742a', 7, 12, 18, 5); disc(g, '#f08a2a', 12, 13, 2); disc(g, '#e8d070', 18, 13, 2); } },
  APPLE_PIE: { name: 'Apple Pie', draw: g => { rect(g, '#c89a50', 4, 17, 24, 9); rect(g, '#e8b860', 4, 13, 24, 6); g.strokeStyle = '#a07830'; g.lineWidth = 2; for (const x of [10, 16, 22]) { g.beginPath(); g.moveTo(x, 13); g.lineTo(x + 2, 19); g.stroke(); } } },
  HONEY_COOKIE: { name: 'Honey Cookie', draw: g => { disc(g, '#d8a040', 16, 17, 10); disc(g, '#f0c060', 16, 17, 7); for (const [x, y] of [[13, 14], [19, 16], [14, 20]]) disc(g, '#8a5a20', x, y, 1.5); } },
  LIGHTNING_WAND: { name: 'Lightning Wand', draw: wand('#ffe14a', '#ffffff') },
  LEAP_WAND: { name: 'Leap Wand', draw: wand('#4bd16a', '#d8ffd8') },
  SUN_WAND: { name: 'Sun Wand', draw: wand('#ffb020', '#fff4b0') },
  PET_TREAT: { name: 'Pet Treat', draw: g => { rect(g, '#c8884a', 7, 13, 18, 7); disc(g, '#c8884a', 7, 16, 4); disc(g, '#c8884a', 25, 16, 4); rect(g, '#e8b070', 9, 14, 14, 2); } },
  PET_WHISTLE: { name: 'Pet Whistle', draw: g => { rect(g, '#d8d8e0', 6, 14, 18, 7); disc(g, '#d8d8e0', 24, 17, 5); rect(g, '#555', 22, 15, 4, 4); rect(g, '#d83a3a', 6, 11, 4, 3); } },
  CANDY_SEED: { name: 'Candy Seeds', draw: seed('#ff7bc8') },
  CRYSTAL_SEED: { name: 'Crystal Seeds', draw: seed('#b48be8') },
  FROST_SEED: { name: 'Frost Seeds', draw: seed('#9adcf8') },
};
for (const [k, color] of Object.entries(CAR_COLORS)) {
  STORE_ITEM_DEFS[k].draw = g => { rect(g, color, 3, 14, 26, 8); rect(g, color, 9, 9, 14, 6); rect(g, '#bfe4ff', 11, 10, 4, 4); rect(g, '#bfe4ff', 17, 10, 4, 4); wheels(g, [9, 23], 23); };
}
export const STORE_ITEMS = {};
ITEM_KEYS.forEach(k => { STORE_ITEMS[STORE_I[k]] = STORE_ITEM_DEFS[k]; });

// ---------- icons of the furniture blocks (drawn on a 32 x 32 canvas) ----------
export const FURNITURE_ICONS = {
  CHAIR: g => { rect(g, '#8a5a2b', 9, 4, 3, 22); rect(g, '#a8693a', 9, 4, 14, 3); rect(g, '#a8693a', 9, 16, 15, 4); rect(g, '#8a5a2b', 21, 20, 3, 8); },
  TABLE: g => { rect(g, '#a8693a', 3, 10, 26, 5); rect(g, '#8a5a2b', 5, 15, 3, 13); rect(g, '#8a5a2b', 24, 15, 3, 13); },
  SOFA: g => { rect(g, '#c83a3a', 3, 9, 26, 9); rect(g, '#e05a5a', 5, 17, 22, 7); rect(g, '#a82a2a', 2, 13, 5, 12); rect(g, '#a82a2a', 25, 13, 5, 12); },
  SOFA_BLUE: g => { rect(g, '#3a5ac8', 3, 9, 26, 9); rect(g, '#5a7ae0', 5, 17, 22, 7); rect(g, '#2a4aa8', 2, 13, 5, 12); rect(g, '#2a4aa8', 25, 13, 5, 12); },
  LAMP: g => { rect(g, '#555', 11, 26, 10, 3); rect(g, '#777', 15, 12, 2, 15); g.fillStyle = '#ffe580'; g.beginPath(); g.moveTo(8, 12); g.lineTo(24, 12); g.lineTo(20, 4); g.lineTo(12, 4); g.closePath(); g.fill(); },
  SHELF: g => { rect(g, '#8a5a2b', 4, 3, 24, 26); rect(g, '#d8c090', 6, 5, 20, 7); rect(g, '#d8c090', 6, 14, 20, 7); rect(g, '#d83a3a', 8, 6, 3, 6); rect(g, '#3a6ad8', 12, 7, 3, 5); rect(g, '#3aa84a', 17, 15, 4, 6); rect(g, '#e8c42a', 22, 16, 3, 5); },
  TV: g => { rect(g, '#2a2a30', 3, 6, 26, 17); rect(g, '#5ab0f0', 5, 8, 22, 13); rect(g, '#f0f0f0', 7, 10, 6, 3); rect(g, '#444', 12, 23, 8, 2); rect(g, '#444', 9, 25, 14, 2); },
  LOG_CHAIR: g => { rect(g, '#6b4a2b', 6, 15, 20, 11); rect(g, '#b08d57', 8, 17, 6, 7); rect(g, '#6b4a2b', 6, 4, 8, 12); rect(g, '#b08d57', 8, 5, 4, 3); },
  STONE_TABLE: g => { rect(g, '#9a9a9a', 3, 9, 26, 6); rect(g, '#7a7a7a', 12, 15, 8, 13); rect(g, '#b8b8b8', 4, 10, 10, 2); },
  MUSHROOM_STOOL: g => { rect(g, '#f0e4c8', 12, 15, 8, 12); rect(g, '#d83a3a', 5, 9, 22, 7); rect(g, '#d83a3a', 8, 6, 16, 4); disc(g, '#f8f8f8', 11, 10, 2); disc(g, '#f8f8f8', 20, 9, 2); },
  SHELL_LAMP: g => { g.fillStyle = '#f0a0c0'; g.beginPath(); g.moveTo(16, 26); g.lineTo(4, 10); g.quadraticCurveTo(16, 0, 28, 10); g.closePath(); g.fill(); g.strokeStyle = '#d878a0'; g.lineWidth = 1.5; for (const x of [10, 16, 22]) { g.beginPath(); g.moveTo(16, 26); g.lineTo(x, 7); g.stroke(); } disc(g, '#fff4b0', 16, 14, 3); },
  BAMBOO_CHAIR: g => { rect(g, '#7ab648', 8, 4, 3, 24); rect(g, '#7ab648', 8, 4, 15, 3); rect(g, '#9ad060', 8, 16, 16, 3); rect(g, '#7ab648', 21, 19, 3, 9); rect(g, '#5a8a30', 8, 10, 3, 1); rect(g, '#5a8a30', 8, 22, 3, 1); },
  BAMBOO_TABLE: g => { rect(g, '#9ad060', 3, 10, 26, 4); rect(g, '#7ab648', 5, 14, 3, 14); rect(g, '#7ab648', 24, 14, 3, 14); rect(g, '#5a8a30', 5, 20, 3, 1); rect(g, '#5a8a30', 24, 20, 3, 1); },
  FLOWER_VASE: g => { rect(g, '#3a7ad8', 11, 16, 10, 11); rect(g, '#5a9af0', 13, 14, 6, 3); rect(g, '#3aa84a', 15, 7, 2, 8); disc(g, '#ff5a8a', 11, 7, 3.5); disc(g, '#ffd030', 20, 6, 3.5); disc(g, '#f8f8f8', 16, 4, 3); },
  LEAF_BUSH: g => { disc(g, '#3a8a2a', 10, 19, 8); disc(g, '#4aa83a', 21, 19, 8); disc(g, '#5ac04a', 16, 13, 8); disc(g, '#ff5a8a', 11, 17, 2); disc(g, '#ffd030', 20, 12, 2); disc(g, '#f8f8f8', 22, 21, 2); },
  TELEPORT_STONE: g => { rect(g, '#5a4a7a', 8, 6, 16, 22); rect(g, '#7a6aa0', 10, 8, 12, 4); disc(g, '#c06bff', 16, 18, 4); disc(g, '#f0d8ff', 16, 18, 2); },
};

// ---------- textures of the other blocks ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const STORE_TILES = {
  wardrobe_top: (x, y, r) => (x === 0 || y === 0 || x === 15 || y === 15 ? rgb('#6b4a2b') : r() < 0.15 ? rgb('#9a7240') : rgb('#a67c44')),
  wardrobe_side: (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return rgb('#6b4a2b');
    if (x === 7 || x === 8) return rgb('#4a3018');
    if ((x === 5 || x === 10) && y >= 6 && y <= 9) return rgb('#e8c860');          // two knobs
    return (y % 5 === 0) ? rgb('#9a7240') : rgb('#b58a4e');
  },
  solar_top: (x, y) => (x % 4 === 0 || y % 4 === 0 ? rgb('#aab4c0') : (x + y) % 7 === 0 ? rgb('#3a64b8') : rgb('#1f3a78')),
  solar_side: (x, y, r) => (y < 3 ? rgb('#aab4c0') : r() < 0.1 ? rgb('#707882') : rgb('#858d98')),
  battery_top: (x, y) => (Math.hypot(x - 7.5, y - 7.5) < 3 ? rgb('#d8d8d8') : rgb('#3a3f46')),
  battery_side: (x, y) => (y < 3 || y > 12 ? rgb('#2a2e34') : y >= 5 && y <= 10 && x >= 3 && x <= 12 ? (y % 2 ? rgb('#4ad060') : rgb('#2aa040')) : rgb('#3a3f46')),
  efurnace_top: (x, y, r) => (r() < 0.12 ? rgb('#8a9098') : rgb('#a0a8b0')),
  efurnace_side: (x, y, r) => {
    if (x >= 4 && x <= 11 && y >= 7 && y <= 12) return y % 2 ? rgb('#ffb02a') : rgb('#ff7a1a');     // glowing slot
    if (y < 3 && x % 3 === 0) return rgb('#4a90e8');                                               // coils
    return r() < 0.1 ? rgb('#7a828a') : rgb('#90989f');
  },
};
export const STORE_TILE_NAMES = Object.keys(STORE_TILES);
export const STORE_COLORS = {
  wardrobe_top: '#a67c44', wardrobe_side: '#b58a4e', solar_top: '#1f3a78', solar_side: '#858d98',
  battery_top: '#3a3f46', battery_side: '#3a3f46', efurnace_top: '#a0a8b0', efurnace_side: '#90989f',
};

// Paint one tile if it is ours. Returns false for tiles that belong to other files.
export function paintStoreTile(ctx, ox, oy, name, r) {
  const fn = STORE_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    const k = 1 + (r() - 0.5) * 0.08;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
