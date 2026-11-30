// Blocks and items for the Minecraft-style structures (villages, outposts, monuments, temples, mansions, mineshafts...).
// Own file so the ids are easy to renumber: change FIRST_ID / FIRST_ITEM and nothing else.
// blocks.js adds these to B, BLOCKS, TILE_NAMES and the texture painter; items.js adds the items.
// No imports, so tests can load it without Three.js.

export const FIRST_ID = 167;       // after the world-feature blocks (worldblocks.js ends at 166)
export const FIRST_ITEM = 1094;    // after the rides and pets items (1093)

// [key, definition]: the order here is the order of the ids.
const LIST = [
  ['EMERALD_ORE',     { name: 'Emerald Ore', hard: 3.5, all: 'emerald_ore' }],
  ['EMERALD_BLOCK',   { name: 'Emerald Block', hard: 3, all: 'emerald_block' }],
  ['BELL',            { name: 'Village Bell', hard: 2, all: 'bell' }],
  ['DARK_PLANKS',     { name: 'Dark Planks', hard: 1.2, all: 'dark_planks' }],
  ['DARK_LOG',        { name: 'Dark Log', hard: 1.5, top: 'dark_log_top', side: 'dark_log', bottom: 'dark_log_top' }],
  ['PRISM_BRICKS',    { name: 'Prismarine Bricks', hard: 2, all: 'prism_bricks' }],
  ['SEA_LANTERN',     { name: 'Sea Lantern', hard: 0.8, all: 'sea_lantern', mesh: 'glow' }],
  ['MOSSY_COBBLE',    { name: 'Mossy Cobblestone', hard: 2, all: 'mossy_cobble' }],
  ['PUMPKIN',         { name: 'Pumpkin', hard: 0.8, top: 'pumpkin_top', side: 'pumpkin_side', bottom: 'pumpkin_top' }],
  ['CARVED_PUMPKIN',  { name: 'Carved Pumpkin', hard: 0.8, top: 'pumpkin_top', side: 'pumpkin_face', bottom: 'pumpkin_top' }],
  ['IRON_BLOCK',      { name: 'Iron Block', hard: 3, all: 'iron_block' }],
  ['PATH',            { name: 'Dirt Path', hard: 0.6, top: 'path_top', side: 'dirt', bottom: 'dirt' }],
  ['HAY',             { name: 'Hay Bale', hard: 0.5, top: 'hay_top', side: 'hay_side', bottom: 'hay_top' }],
  ['PLATE',           { name: 'Pressure Plate', solid: false, flat: 0.08, target: true, hard: 0.3, all: 'plate' }],
  ['TRIPWIRE',        { name: 'Tripwire', solid: false, flat: 0.05, target: true, hard: 0.1, all: 'tripwire' }],
  ['ARROW_DISPENSER', { name: 'Arrow Dispenser', hard: 2, all: 'arrow_dispenser' }],
  ['VAULT',           { name: 'Vault', hard: 6, top: 'vault_top', side: 'vault_side', bottom: 'vault_top' }],
  ['COBWEB',          { name: 'Cobweb', solid: false, pick: true, hard: 0.3, all: 'cobweb' }],
  // Loot chests: right click once for treasure, then they turn into an ordinary Chest. One per kind of place.
  ['CHEST_VILLAGE',   { name: 'Village Chest', hard: 2.5, top: 'sx_chest_top', side: 'sx_chest_village', bottom: 'planks' }],
  ['CHEST_SHIP',      { name: 'Shipwreck Chest', hard: 2.5, top: 'sx_chest_top', side: 'sx_chest_ship', bottom: 'planks' }],
  ['CHEST_TEMPLE',    { name: 'Temple Chest', hard: 2.5, top: 'sx_chest_top', side: 'sx_chest_temple', bottom: 'planks' }],
  ['CHEST_MANSION',   { name: 'Mansion Chest', hard: 2.5, top: 'sx_chest_top', side: 'sx_chest_mansion', bottom: 'planks' }],
  ['CHEST_MINE',      { name: 'Mineshaft Chest', hard: 2.5, top: 'sx_chest_top', side: 'sx_chest_mine', bottom: 'planks' }],
  ['CHEST_OUTPOST',   { name: 'Outpost Chest', hard: 2.5, top: 'sx_chest_top', side: 'sx_chest_outpost', bottom: 'planks' }],
  ['CHEST_BURIED',    { name: 'Buried Treasure', hard: 2.5, top: 'sx_chest_top', side: 'sx_chest_buried', bottom: 'planks' }],
  ['CHEST_MONUMENT',  { name: 'Monument Chest', hard: 2.5, top: 'sx_chest_top', side: 'sx_chest_monument', bottom: 'planks' }],
];

export const SB = {};
export const STRUCT_BLOCKS = [];
LIST.forEach(([key, def], i) => { SB[key] = FIRST_ID + i; STRUCT_BLOCKS.push(def); });
export const LAST_ID = FIRST_ID + LIST.length - 1;
// Every loot chest block (they all share one right-click rule).
export const LOOT_CHESTS = new Set([SB.CHEST_VILLAGE, SB.CHEST_SHIP, SB.CHEST_TEMPLE, SB.CHEST_MANSION, SB.CHEST_MINE,
  SB.CHEST_OUTPOST, SB.CHEST_BURIED, SB.CHEST_MONUMENT]);

// ---------- items ----------
export const SI = {
  EMERALD: FIRST_ITEM, TREASURE_MAP: FIRST_ITEM + 1, TRIAL_KEY: FIRST_ITEM + 2, HEART_OF_THE_SEA: FIRST_ITEM + 3,
  PRISMARINE_SHARD: FIRST_ITEM + 4, GOLDEN_CARROT: FIRST_ITEM + 5,
};
// `sx` names the little drawing used for the icon (drawStructItem below).
export const STRUCT_ITEMS = {
  [SI.EMERALD]: { name: 'Emerald', sx: 'emerald' },
  [SI.TREASURE_MAP]: { name: 'Treasure Map', sx: 'tmap' },
  [SI.TRIAL_KEY]: { name: 'Trial Key', sx: 'key' },
  [SI.HEART_OF_THE_SEA]: { name: 'Heart of the Sea', sx: 'heart' },
  [SI.PRISMARINE_SHARD]: { name: 'Prismarine Shard', sx: 'shard' },
  [SI.GOLDEN_CARROT]: { name: 'Golden Carrot', sx: 'gcarrot' },
};

// Draw a 32x32 icon on canvas context `g`.
export function drawStructItem(g, it) {
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  switch (it.sx) {
    case 'emerald':
      g.fillStyle = '#17c04f';
      g.beginPath(); g.moveTo(16, 4); g.lineTo(25, 10); g.lineTo(25, 21); g.lineTo(16, 28); g.lineTo(7, 21); g.lineTo(7, 10); g.closePath(); g.fill();
      g.fillStyle = '#7dffa8'; g.beginPath(); g.moveTo(16, 4); g.lineTo(25, 10); g.lineTo(16, 14); g.lineTo(7, 10); g.closePath(); g.fill();
      break;
    case 'tmap':
      rect('#e8d49a', 5, 5, 22, 22); rect('#c4a25a', 5, 12, 22, 2); rect('#c4a25a', 5, 20, 22, 2);
      g.strokeStyle = '#d02020'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(11, 10); g.lineTo(21, 22); g.moveTo(21, 10); g.lineTo(11, 22); g.stroke();
      break;
    case 'key':
      disc('#f2c230', 11, 11, 6); disc('#3a2a10', 11, 11, 2.5); rect('#f2c230', 15, 14, 12, 3); rect('#f2c230', 22, 17, 3, 5); rect('#f2c230', 26, 17, 3, 4);
      break;
    case 'heart':
      disc('#2a8fd8', 16, 17, 10); disc('#8fe0ff', 12, 13, 3.5); disc('#1a5a98', 20, 21, 3);
      break;
    case 'shard':
      g.fillStyle = '#5fd0c0';
      g.beginPath(); g.moveTo(16, 4); g.lineTo(24, 24); g.lineTo(16, 28); g.lineTo(8, 24); g.closePath(); g.fill();
      rect('#c8fff4', 15, 8, 2, 14);
      break;
    case 'gcarrot':
      g.fillStyle = '#f2c230';
      g.beginPath(); g.moveTo(8, 26); g.lineTo(11, 12); g.lineTo(20, 18); g.closePath(); g.fill();
      g.fillStyle = '#3fae46'; g.beginPath(); g.ellipse(21, 11, 5, 2.5, -0.6, 0, Math.PI * 2); g.fill();
      break;
    default:
      disc('#cccccc', 16, 16, 8);
  }
}

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const STONE = rgb('#7f7f7f');
const hot = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r;
// A chest side: dark wood with a gold band and lock, tinted per place (the band colour tells them apart).
const chestSide = (band, wood) => (x, y) => {
  if (x === 0 || x === 15 || y === 0 || y === 15) return rgb(wood).map(v => v * 0.6);
  if (y === 8 || ((x === 7 || x === 8) && y > 5 && y < 11)) return rgb(band);
  return y % 4 === 0 ? rgb(wood).map(v => v * 0.85) : rgb(wood);
};

export const STRUCT_TILES = {
  emerald_ore: (x, y, r) => (r() < 0.16 ? rgb('#17c04f') : STONE),
  emerald_block: (x, y) => (x % 8 === 0 || y % 8 === 0 ? rgb('#0f9a3e') : (x + y) % 6 === 0 ? rgb('#7dffa8') : rgb('#17c04f')),
  bell: (x, y) => (hot(x, y, 8, 7, 5) || (y > 10 && y < 14 && x > 2 && x < 13) ? rgb('#f2c230') : y === 14 && x > 6 && x < 10 ? rgb('#7a5a10') : rgb('#6b4a2b')),
  dark_planks: (x, y) => (y % 4 === 0 ? rgb('#2e2012') : rgb('#3e2b18')),
  dark_log: (x) => (x % 4 === 0 ? rgb('#22170d') : rgb('#33241a')),
  dark_log_top: (x, y) => (Math.floor(Math.hypot(x - 7.5, y - 7.5)) % 2 === 0 ? rgb('#4a3422') : rgb('#3a2a1a')),
  prism_bricks: (x, y) => (x % 8 === 0 || y % 8 === 0 || (y > 7 && x % 8 === 4) ? rgb('#3f8f8a') : rgb('#5fb8b0')),
  sea_lantern: (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? rgb('#9fd8d0') : (x + y) % 5 === 0 ? rgb('#ffffff') : rgb('#d8fff6')),
  mossy_cobble: (x, y, r) => (x % 8 === 0 || y % 8 === 0 ? rgb('#4a5a40') : r() < 0.3 ? rgb('#5a8a3a') : rgb('#7a8a6a')),
  pumpkin_top: (x, y) => (hot(x, y, 7.5, 7.5, 2) ? rgb('#4a6a1a') : x % 4 === 0 ? rgb('#c2661a') : rgb('#e0821f')),
  pumpkin_side: (x) => (x % 4 === 0 ? rgb('#c2661a') : rgb('#e0821f')),
  pumpkin_face: (x, y) => {
    const eye = (y >= 4 && y <= 6 && ((x >= 3 && x <= 5) || (x >= 10 && x <= 12)));
    const mouth = y >= 9 && y <= 12 && x >= 3 && x <= 12 && (y !== 9 || x % 2 === 1);
    if (eye || mouth) return rgb('#3a1a02');
    return x % 4 === 0 ? rgb('#c2661a') : rgb('#e0821f');
  },
  iron_block: (x, y) => (x % 8 === 0 || y % 8 === 0 ? rgb('#b8b8b8') : (x + y) % 7 === 0 ? rgb('#ffffff') : rgb('#dcdcdc')),
  path_top: (x, y, r) => (r() < 0.2 ? rgb('#a58a52') : rgb('#8f7640')),
  hay_top: (x, y) => (x % 4 === 0 || y % 4 === 0 ? rgb('#b8962a') : rgb('#d8b83a')),
  hay_side: (x, y) => (y % 5 === 0 ? rgb('#9a7a1e') : x % 3 === 0 ? rgb('#c8a630') : rgb('#e0c040')),
  plate: (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? rgb('#5a5a5a') : rgb('#8a8a8a')),
  tripwire: (x, y) => (y === 8 && x % 2 === 0 ? rgb('#e8e8e8') : y === 7 && x % 2 === 1 ? rgb('#cfcfcf') : null),
  arrow_dispenser: (x, y) => (hot(x, y, 7.5, 7.5, 3) ? rgb('#1a1a1a') : x % 8 === 0 || y % 8 === 0 ? rgb('#5a5a5a') : rgb('#7a7a7a')),
  vault_top: (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? rgb('#8a8a94') : (x + y) % 4 === 0 ? rgb('#4a5a7a') : rgb('#2e3a52')),
  vault_side: (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? rgb('#8a8a94') : hot(x, y, 7.5, 7.5, 3) ? rgb('#f2c230') : hot(x, y, 7.5, 7.5, 5) ? rgb('#1a2236') : rgb('#2e3a52')),
  cobweb: (x, y) => (x === y || x + y === 15 || x === 7 || x === 8 || y === 7 || y === 8 ? rgb('#eeeeee') : null),
  sx_chest_top: (x, y) => (x === 0 || x === 15 || y === 0 || y === 15 ? rgb('#3a2a1a') : rgb('#5a4228')),
  sx_chest_village: chestSide('#f2c230', '#8a5a2a'),
  sx_chest_ship: chestSide('#9a9aa6', '#5a4630'),
  sx_chest_temple: chestSide('#e8d49a', '#a08a50'),
  sx_chest_mansion: chestSide('#d03a3a', '#3a2418'),
  sx_chest_mine: chestSide('#b0b0b0', '#6a4a2a'),
  sx_chest_outpost: chestSide('#c8c8c8', '#2e2012'),
  sx_chest_buried: chestSide('#2ee66a', '#6a4a22'),
  sx_chest_monument: chestSide('#5fd8c8', '#2a6a68'),
};
export const STRUCT_TILE_NAMES = Object.keys(STRUCT_TILES);

// Average colour of each tile: used for the block in the player's hand and on maps.
export const STRUCT_COLORS = {
  emerald_ore: '#7f7f7f', emerald_block: '#17c04f', bell: '#f2c230', dark_planks: '#3e2b18', dark_log: '#33241a',
  dark_log_top: '#4a3422', prism_bricks: '#5fb8b0', sea_lantern: '#d8fff6', mossy_cobble: '#7a8a6a', pumpkin_top: '#e0821f',
  pumpkin_side: '#e0821f', pumpkin_face: '#e0821f', iron_block: '#dcdcdc', path_top: '#8f7640', hay_top: '#d8b83a', hay_side: '#e0c040',
  plate: '#8a8a8a', tripwire: '#e8e8e8', arrow_dispenser: '#7a7a7a', vault_top: '#2e3a52', vault_side: '#2e3a52', cobweb: '#eeeeee',
  sx_chest_top: '#5a4228', sx_chest_village: '#8a5a2a', sx_chest_ship: '#5a4630', sx_chest_temple: '#a08a50', sx_chest_mansion: '#3a2418',
  sx_chest_mine: '#6a4a2a', sx_chest_outpost: '#2e2012', sx_chest_buried: '#6a4a22', sx_chest_monument: '#2a6a68',
};

// Paint one tile if it is ours. Returns false for tiles that belong to blocks.js.
export function paintStructTile(ctx, ox, oy, name, r) {
  const fn = STRUCT_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    if (!base) continue;                         // a hole: the sky shows through (tripwire, cobweb)
    const k = 1 + (r() - 0.5) * 0.1;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
