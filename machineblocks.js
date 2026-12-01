// Redstone machine blocks and items: ids, block definitions, and the code that paints their textures.
// Kept in its own file so blocks.js and items.js only need one line each to include them.
// Ids are appended after the other features' ids (see README, Ids): blocks 108-133, items 1079-1080.
export const MB = {
  REDSTONE_WIRE: 108, REDSTONE_WIRE_ON: 109, BUTTON: 110, BUTTON_ON: 111, REDSTONE_BLOCK: 112,
  NOTE_BLOCK: 113, PISTON: 114, STICKY_PISTON: 115, PISTON_HEAD: 116, TNT: 117, CANNON: 118,
  HOPPER: 119, DROPPER: 120,
  RAIL_NS: 121, RAIL_EW: 122, RAIL_NE: 123, RAIL_SE: 124, RAIL_SW: 125, RAIL_NW: 126,
  POWERED_RAIL_NS: 127, POWERED_RAIL_NS_ON: 128, POWERED_RAIL_EW: 129, POWERED_RAIL_EW_ON: 130,
  TELEPAD: 131, PASSWORD_DOOR: 132, PASSWORD_DOOR_OPEN: 133,
};
export const MI = { MINECART: 1079, JETPACK: 1080 };

// flat: the block is a thin slab this tall (you walk through it); target: you can still aim at it.
export const MACHINE_BLOCKS = [
  { name: 'Redstone Dust', solid: false, flat: 0.06, target: true, hard: 0.1, all: 'dust_off' },
  { name: 'Redstone Dust (on)', solid: false, flat: 0.06, target: true, hard: 0.1, all: 'dust_on' },
  { name: 'Button', solid: false, flat: 0.18, target: true, hard: 0.3, all: 'button_off' },
  { name: 'Button (on)', solid: false, flat: 0.08, target: true, hard: 0.3, all: 'button_on' },
  { name: 'Redstone Block', hard: 3, all: 'redstone_block' },
  { name: 'Note Block', hard: 1, top: 'note_top', side: 'note_side', bottom: 'note_side' },
  { name: 'Piston', hard: 1.5, all: 'piston' },
  { name: 'Sticky Piston', hard: 1.5, all: 'sticky' },
  { name: 'Piston Arm', hard: 1.5, all: 'piston_head' },
  { name: 'TNT', hard: 0.2, top: 'tnt_top', side: 'tnt_side', bottom: 'tnt_top' },
  { name: 'Cannon', hard: 2.5, all: 'cannon' },
  { name: 'Hopper', hard: 2, all: 'hopper' },
  { name: 'Dropper', hard: 2, all: 'dropper' },
  { name: 'Rail', solid: false, flat: 0.1, target: true, hard: 0.5, all: 'rail_ns' },
  { name: 'Rail (east-west)', solid: false, flat: 0.1, target: true, hard: 0.5, all: 'rail_ew' },
  { name: 'Rail (curve NE)', solid: false, flat: 0.1, target: true, hard: 0.5, all: 'rail_ne' },
  { name: 'Rail (curve SE)', solid: false, flat: 0.1, target: true, hard: 0.5, all: 'rail_se' },
  { name: 'Rail (curve SW)', solid: false, flat: 0.1, target: true, hard: 0.5, all: 'rail_sw' },
  { name: 'Rail (curve NW)', solid: false, flat: 0.1, target: true, hard: 0.5, all: 'rail_nw' },
  { name: 'Powered Rail', solid: false, flat: 0.1, target: true, hard: 0.5, all: 'prail_ns_off' },
  { name: 'Powered Rail (on)', solid: false, flat: 0.1, target: true, hard: 0.5, all: 'prail_ns_on' },
  { name: 'Powered Rail (east-west)', solid: false, flat: 0.1, target: true, hard: 0.5, all: 'prail_ew_off' },
  { name: 'Powered Rail (east-west on)', solid: false, flat: 0.1, target: true, hard: 0.5, all: 'prail_ew_on' },
  { name: 'Teleporter Pad', solid: false, flat: 0.2, target: true, hard: 1, all: 'telepad' },
  { name: 'Password Door', hard: 3, all: 'door_closed' },
  { name: 'Password Door (open)', solid: false, target: true, hard: 3, all: 'door_open' },
];

export const MACHINE_TILES = [
  'dust_off', 'dust_on', 'button_off', 'button_on', 'redstone_block', 'note_top', 'note_side',
  'piston', 'sticky', 'piston_head', 'tnt_top', 'tnt_side', 'cannon', 'hopper', 'dropper',
  'rail_ns', 'rail_ew', 'rail_ne', 'rail_se', 'rail_sw', 'rail_nw',
  'prail_ns_off', 'prail_ns_on', 'prail_ew_off', 'prail_ew_on', 'telepad', 'door_closed', 'door_open',
];

// Average colour of each tile (used for the block in your hand).
export const MACHINE_COLORS = {
  dust_off: '#7a1a1a', dust_on: '#ff3a2a', button_off: '#8a8a8a', button_on: '#c04040', redstone_block: '#b8201c',
  note_top: '#b58a4e', note_side: '#a57b3f', piston: '#b58a4e', sticky: '#7aa84a', piston_head: '#c9a060',
  tnt_top: '#c0392b', tnt_side: '#c0392b', cannon: '#3a3a40', hopper: '#4a4a52', dropper: '#7a7a7a',
  rail_ns: '#9a9a9a', rail_ew: '#9a9a9a', rail_ne: '#9a9a9a', rail_se: '#9a9a9a', rail_sw: '#9a9a9a', rail_nw: '#9a9a9a',
  prail_ns_off: '#a08040', prail_ns_on: '#ffb030', prail_ew_off: '#a08040', prail_ew_on: '#ffb030',
  telepad: '#7a3adf', door_closed: '#a07a40', door_open: '#a07a40',
};

const PLANK = [181, 138, 78];
const IRON = [200, 200, 205];
const DARK = [50, 50, 58];

// Distance from a pixel to the quarter-circle rails of a curved piece, drawn around a corner of the tile.
const CURVE_CORNER = { ne: [16, 16], se: [16, 0], sw: [0, 0], nw: [0, 16] };

// Pixel colour of a straight/curved rail tile, or null for see-through. `tint` colours the rails.
function railPixel(shape, x, y, tint) {
  const wood = [120, 84, 48];
  if (shape === 'ns' || shape === 'ew') {
    const u = shape === 'ns' ? x : y, v = shape === 'ns' ? y : x;      // u across the track, v along it
    if (u === 3 || u === 4 || u === 11 || u === 12) return tint;
    if (v % 4 === 1 && u >= 2 && u <= 13) return wood;
    return null;
  }
  const [cx, cy] = CURVE_CORNER[shape];
  const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
  const d = Math.hypot(dx, dy);
  if (Math.abs(d - 4.5) < 1 || Math.abs(d - 11.5) < 1) return tint;
  const bin = Math.floor(Math.atan2(dy, dx) / (Math.PI / 12));
  if (d > 3 && d < 13 && ((bin % 2) + 2) % 2 === 0) return wood;
  return null;
}

// Paint one pixel of one of our tiles. Returns [r, g, b], or null for a see-through pixel.
// `r` is the tile's random number generator, for a little speckle.
export function paintMachineTile(name, x, y, r) {
  const n = 0.92 + r() * 0.16;
  const speck = c => c.map(v => Math.max(0, Math.min(255, Math.round(v * n))));
  const edge = x === 0 || y === 0 || x === 15 || y === 15;
  const mid = Math.abs(x - 7.5) + Math.abs(y - 7.5);
  switch (name) {
    case 'dust_off': case 'dust_on': {
      const on = name === 'dust_on';
      const dot = Math.abs(x - 7.5) < 2.5 && Math.abs(y - 7.5) < 2.5;
      const arm = (Math.abs(x - 7.5) < 1.5 || Math.abs(y - 7.5) < 1.5);
      if (!dot && !arm) return null;
      return speck(on ? [255, 60, 40] : [130, 25, 25]);
    }
    case 'button_off': case 'button_on': {
      const on = name === 'button_on';
      if (x < 3 || x > 12 || y < 3 || y > 12) return null;
      if (x < 5 || x > 10 || y < 5 || y > 10) return speck([90, 90, 95]);
      return speck(on ? [220, 70, 60] : [160, 160, 165]);
    }
    case 'redstone_block':
      return speck((x + y) % 5 === 0 ? [255, 80, 60] : [185, 30, 28]);
    case 'note_top': return speck(mid < 4 ? [30, 20, 20] : PLANK);
    case 'note_side': return speck((y % 4 === 0) ? PLANK.map(v => v * 0.8) : (x > 5 && x < 10 && y > 4 && y < 11 ? [40, 28, 24] : PLANK));
    case 'piston': case 'sticky': {
      if (edge) return speck(DARK);
      if (x < 3 || x > 12 || y < 3 || y > 12) return speck(PLANK);
      const bolt = (x === 4 || x === 11) && (y === 4 || y === 11);
      if (bolt) return speck(IRON);
      return speck(name === 'sticky' ? [110, 170, 70] : [150, 150, 156]);
    }
    case 'piston_head': return speck(edge ? DARK : (mid < 5 ? IRON : [201, 160, 96]));
    case 'tnt_top': return speck(Math.abs(x - 7.5) < 2 && Math.abs(y - 7.5) < 2 ? [60, 60, 60] : [190, 55, 45]);
    case 'tnt_side': {
      if (y >= 5 && y <= 10) {
        const letter = (y === 6 || y === 9) ? (x % 5 !== 4) : (x % 5 === 2);
        return speck(letter && x > 1 && x < 14 ? [40, 40, 40] : [235, 235, 235]);
      }
      return speck(x % 4 === 0 ? [150, 30, 25] : [200, 55, 45]);
    }
    case 'cannon': {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d < 3.5) return speck([15, 15, 18]);
      if (d < 5.5) return speck([110, 110, 118]);
      return speck(edge ? [30, 30, 34] : [62, 62, 70]);
    }
    case 'hopper': {
      if (edge) return speck([30, 30, 36]);
      const funnel = Math.abs(x - 7.5) + (y < 8 ? 0 : 0) < 8 - Math.abs(y - 7.5) * 0.5;
      return speck(mid < 3 ? [10, 10, 12] : funnel ? [85, 85, 94] : [60, 60, 68]);
    }
    case 'dropper': {
      const hole = x > 5 && x < 10 && y > 5 && y < 10;
      if (hole) return speck([20, 20, 22]);
      return speck(edge || (x % 8 === 0 || y % 8 === 0) ? [95, 95, 95] : [128, 128, 128]);
    }
    case 'telepad': {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 8) return null;
      if (d > 6.2) return speck([30, 20, 70]);
      const swirl = Math.sin(d * 1.6 + Math.atan2(y - 7.5, x - 7.5) * 2) > 0.3;
      return speck(swirl ? [170, 110, 255] : [90, 40, 190]);
    }
    case 'door_closed': {
      if (edge) return speck([110, 80, 45]);
      const pad = x >= 5 && x <= 10 && y >= 4 && y <= 11;
      if (pad) return speck((x - 5) % 2 === 0 && (y - 4) % 2 === 0 ? [235, 200, 80] : [70, 70, 78]);
      return speck(x === 7 || x === 8 ? [150, 110, 60] : [170, 128, 70]);
    }
    case 'door_open': return edge ? speck([110, 80, 45]) : null;
    default: break;
  }
  const m = /^(prail)_(ns|ew)_(on|off)$/.exec(name);
  if (m) return railPixel(m[2], x, y, m[3] === 'on' ? [255, 180, 50] : [165, 130, 60]);
  const rail = /^rail_(ns|ew|ne|se|sw|nw)$/.exec(name);
  if (rail) return railPixel(rail[1], x, y, [175, 175, 180]);
  return speck([128, 128, 128]);
}
