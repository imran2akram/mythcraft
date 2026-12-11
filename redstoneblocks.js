// Redstone 2 blocks and items: observers, repeaters, comparators, sensors, honey, magma, crafter, dispenser,
// armour stand, clock, tripwire hook, plates, hopper/TNT minecarts. Ids follow on from the creatures blocks (README, Ids).
// No imports, so tests can load it alone. blocks.js adds these to B, BLOCKS, TILE_NAMES and the texture painter.
export const FIRST_ID = 400;
export const FIRST_ITEM = 1196;

const LIST = [
  ['OBSERVER',        { name: 'Observer', hard: 2, all: 'observer' }],
  ['OBSERVER_ON',     { name: 'Observer (on)', hard: 2, all: 'observer_on' }],
  ['REPEATER',        { name: 'Repeater', solid: false, flat: 0.12, target: true, hard: 0.2, all: 'repeater' }],
  ['REPEATER_ON',     { name: 'Repeater (on)', solid: false, flat: 0.12, target: true, hard: 0.2, all: 'repeater_on' }],
  ['COMPARATOR',      { name: 'Comparator', solid: false, flat: 0.12, target: true, hard: 0.2, all: 'comparator' }],
  ['COMPARATOR_ON',   { name: 'Comparator (on)', solid: false, flat: 0.12, target: true, hard: 0.2, all: 'comparator_on' }],
  ['DAYLIGHT',        { name: 'Daylight Sensor', solid: false, flat: 0.3, target: true, hard: 0.3, all: 'daylight' }],
  ['DAYLIGHT_ON',     { name: 'Daylight Sensor (on)', solid: false, flat: 0.3, target: true, hard: 0.3, all: 'daylight_on' }],
  ['TARGET',          { name: 'Target Block', hard: 0.5, all: 'target' }],
  ['TARGET_ON',       { name: 'Target Block (hit)', hard: 0.5, all: 'target_on' }],
  ['HONEY_BLOCK',     { name: 'Honey Block', hard: 0.5, all: 'honey_block' }],
  ['MAGMA_BLOCK',     { name: 'Magma Block', hard: 0.5, all: 'magma' }],
  ['CRAFTER',         { name: 'Crafter', hard: 1.5, top: 'crafter_top', side: 'crafter_side', bottom: 'crafter_side' }],
  ['DISPENSER',       { name: 'Dispenser', hard: 2, all: 'dispenser' }],
  ['TRAPPED_CHEST',   { name: 'Trapped Chest', hard: 1, all: 'trapped_chest' }],
  ['TRAPPED_CHEST_ON', { name: 'Trapped Chest (open)', hard: 1, all: 'trapped_chest' }],
  ['ARMOR_STAND',     { name: 'Armour Stand', solid: false, target: true, hard: 0.4, all: 'armor_stand' }],
  ['CLOCK',           { name: 'Redstone Clock', hard: 1, all: 'clock' }],
  ['CLOCK_ON',        { name: 'Redstone Clock (on)', hard: 1, all: 'clock_on' }],
  ['TRIPWIRE_HOOK',   { name: 'Tripwire Hook', solid: false, flat: 0.25, target: true, hard: 0.2, all: 'hook' }],
  ['TRIPWIRE_HOOK_ON', { name: 'Tripwire Hook (on)', solid: false, flat: 0.25, target: true, hard: 0.2, all: 'hook_on' }],
  ['STONE_PLATE',     { name: 'Stone Pressure Plate', solid: false, flat: 0.08, target: true, hard: 0.3, all: 'plate' }],
  ['STONE_PLATE_ON',  { name: 'Stone Pressure Plate (on)', solid: false, flat: 0.04, target: true, hard: 0.3, all: 'plate_on' }],
];
export const RB = {};
export const RS_BLOCKS = [];
LIST.forEach(([key, def], i) => { RB[key] = FIRST_ID + i; RS_BLOCKS.push(def); });

export const RI = { HOPPER_MINECART: FIRST_ITEM, TNT_MINECART: FIRST_ITEM + 1 };
export const RS_ITEMS = {
  [RI.HOPPER_MINECART]: { name: 'Hopper Minecart', rs: 'cart', color: '#4a4a52' },
  [RI.TNT_MINECART]: { name: 'TNT Minecart', rs: 'cart', color: '#c0392b' },
};

const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const edge = (x, y) => x === 0 || y === 0 || x === 15 || y === 15;
const mid = (x, y) => Math.abs(x - 7.5) + Math.abs(y - 7.5);
const slab = (on, base) => (x, y) => {                       // a flat redstone part on a stone slab
  if (x < 1 || x > 14 || y < 1 || y > 14) return null;
  return edge(x - 1, y - 1) || x === 14 || y === 14 ? rgb('#6a6a70') : base(x, y, on);
};
const torch = (x, y, cx, cy, on) => (Math.hypot(x - cx, y - cy) < 1.8 ? rgb(on ? '#ff4030' : '#5a1810') : null);

export const RS_TILES = {
  observer: (x, y) => (edge(x, y) ? rgb('#444') : Math.hypot(x - 7.5, y - 5) < 2.5 ? rgb('#222') : y > 11 ? rgb('#7a2a2a') : rgb('#777')),
  observer_on: (x, y) => (edge(x, y) ? rgb('#444') : Math.hypot(x - 7.5, y - 5) < 2.5 ? rgb('#ff3a2a') : y > 11 ? rgb('#ff5a40') : rgb('#777')),
  repeater: slab(false, (x, y) => torch(x, y, 5, 5, false) || torch(x, y, 10, 11, false) || rgb('#9a9a9e')),
  repeater_on: slab(true, (x, y) => torch(x, y, 5, 5, true) || torch(x, y, 10, 11, true) || rgb('#b0a0a0')),
  comparator: slab(false, (x, y) => torch(x, y, 4, 11, false) || torch(x, y, 11, 11, false) || torch(x, y, 8, 5, false) || rgb('#9a9a9e')),
  comparator_on: slab(true, (x, y) => torch(x, y, 4, 11, true) || torch(x, y, 11, 11, true) || torch(x, y, 8, 5, true) || rgb('#b0a0a0')),
  daylight: (x, y) => (edge(x, y) ? rgb('#6a4a28') : Math.hypot(x - 7.5, y - 7.5) < 4 ? rgb('#3a60a8') : rgb('#a07840')),
  daylight_on: (x, y) => (edge(x, y) ? rgb('#6a4a28') : Math.hypot(x - 7.5, y - 7.5) < 4 ? rgb('#ffe070') : rgb('#a07840')),
  target: (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d < 2 ? rgb('#e03030') : d < 4 ? rgb('#f0f0f0') : d < 6 ? rgb('#e03030') : rgb('#f0f0f0'); },
  target_on: (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d < 2 ? rgb('#ffd040') : d < 4 ? rgb('#fff8e0') : d < 6 ? rgb('#ff8040') : rgb('#fff0d8'); },
  honey_block: (x, y) => (edge(x, y) ? rgb('#e09a20') : (x + y) % 6 === 0 ? rgb('#ffc850') : rgb('#f2ae30')),
  magma: (x, y, r) => ((x * 3 + y * 5) % 7 < 2 ? rgb('#ffb030') : r() < 0.3 ? rgb('#c04010') : rgb('#4a1c10')),
  crafter_top: (x, y) => (edge(x, y) ? rgb('#555') : (x % 5 === 0 || y % 5 === 0) ? rgb('#777') : rgb('#a07840')),
  crafter_side: (x, y) => (edge(x, y) ? rgb('#444') : mid(x, y) < 4 ? rgb('#ff6a30') : (x + y) % 4 === 0 ? rgb('#8a8a90') : rgb('#a0a0a8')),
  dispenser: (x, y) => (edge(x, y) ? rgb('#555') : Math.hypot(x - 7.5, y - 7.5) < 3 ? rgb('#181818') : Math.hypot(x - 7.5, y - 7.5) < 4.5 ? rgb('#c04040') : rgb('#808080')),
  trapped_chest: (x, y) => (edge(x, y) ? rgb('#4a2a10') : y === 7 || y === 8 ? rgb('#c0382a') : (x === 7 || x === 8) && y > 5 && y < 11 ? rgb('#d0d0d0') : rgb('#a0682c')),
  armor_stand: (x, y) => (x >= 7 && x <= 8 ? rgb('#a07840') : y > 12 && x > 3 && x < 12 ? rgb('#8a8a90') : y > 3 && y < 6 && x > 2 && x < 13 ? rgb('#a07840') : null),
  clock: (x, y) => (edge(x, y) ? rgb('#333') : Math.hypot(x - 7.5, y - 7.5) < 5 ? rgb('#e8e0d0') : rgb('#7a2a2a')),
  clock_on: (x, y) => (edge(x, y) ? rgb('#333') : Math.hypot(x - 7.5, y - 7.5) < 5 ? rgb('#ffe9a0') : rgb('#ff4030')),
  hook: (x, y) => (x >= 6 && x <= 9 && y >= 2 && y <= 12 ? rgb('#a07840') : x >= 4 && x <= 11 && y === 2 ? rgb('#c0c0c8') : null),
  hook_on: (x, y) => (x >= 6 && x <= 9 && y >= 2 && y <= 12 ? rgb('#b08850') : x >= 4 && x <= 11 && y === 2 ? rgb('#ff4030') : null),
  plate: (x, y) => (x < 1 || x > 14 || y < 1 || y > 14 ? null : edge(x - 1, y - 1) ? rgb('#707074') : rgb('#9a9a9e')),
  plate_on: (x, y) => (x < 1 || x > 14 || y < 1 || y > 14 ? null : edge(x - 1, y - 1) ? rgb('#707074') : rgb('#8a8a8e')),
};
export const RS_TILE_NAMES = Object.keys(RS_TILES);
export const RS_COLORS = {
  observer: '#777777', observer_on: '#a05050', repeater: '#9a9a9e', repeater_on: '#b0a0a0', comparator: '#9a9a9e', comparator_on: '#b0a0a0',
  daylight: '#7a6a40', daylight_on: '#c8b060', target: '#e8a0a0', target_on: '#ffc080', honey_block: '#f2ae30', magma: '#8a3010',
  crafter_top: '#a07840', crafter_side: '#a0a0a8', dispenser: '#808080', trapped_chest: '#a0682c', armor_stand: '#a07840',
  clock: '#b0a090', clock_on: '#ffc080', hook: '#a07840', hook_on: '#b08850', plate: '#9a9a9e', plate_on: '#8a8a8e',
};

export function paintRsTile(ctx, ox, oy, name, r) {
  const fn = RS_TILES[name];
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

// 32x32 icon for the two minecart items.
export function drawRsItem(g, it) {
  g.fillStyle = '#6a6a74'; g.fillRect(5, 14, 22, 10);
  g.fillStyle = '#3a3a42'; g.fillRect(7, 24, 5, 4); g.fillRect(20, 24, 5, 4);
  g.fillStyle = it.color; g.fillRect(8, 8, 16, 7);
  g.fillStyle = '#000'; g.fillRect(12, 10, 8, 2);
}
