// Building blocks (ideas 101-120): stairs and slabs, fences, doors, panes, 16 colours of wool, carpet, concrete,
// concrete powder, stained glass, glazed terracotta and coloured lights, lanterns, torches, campfires, chains,
// candles, flower pots, quartz, mud bricks, tuff, redstone lamps and copper bulbs, and the 16 dyes.
// No imports, so tests can load it alone. Ids follow on from the creatures feature (see README, Ids).
// blocks.js adds these to B, BLOCKS, TILE_NAMES and the texture painter.
//
// SHAPES: a block with a `shape` is not a cube. Its boxes come from shapeBoxes() below, in block units (0..1),
// and the same boxes are used for drawing (world.js) and for walking into it (collidesBox). Its details (kept in
// blockData with s: 1) are f (facing 0-3 = north, east, south, west), t (1 = upper half), o (1 = open),
// u (1 = upper half of a door).

export const FIRST_ID = 224;          // after the creatures blocks
export const FIRST_ITEM = 1160;       // after the creatures items
const WHITE_WOOL = 63;                // the survival wool block is the white one (one id per concept)

// The 16 dye colours, in order. `key` names blocks, `name` is shown to the player.
export const COLORS16 = [
  { key: 'WHITE', name: 'White', hex: '#f0f0f0' }, { key: 'ORANGE', name: 'Orange', hex: '#f07613' },
  { key: 'MAGENTA', name: 'Magenta', hex: '#bd44b3' }, { key: 'LIGHT_BLUE', name: 'Light Blue', hex: '#3aafd9' },
  { key: 'YELLOW', name: 'Yellow', hex: '#f8c627' }, { key: 'LIME', name: 'Lime', hex: '#70b919' },
  { key: 'PINK', name: 'Pink', hex: '#ed8dac' }, { key: 'GRAY', name: 'Gray', hex: '#3e4447' },
  { key: 'LIGHT_GRAY', name: 'Light Gray', hex: '#8e8e86' }, { key: 'CYAN', name: 'Cyan', hex: '#158991' },
  { key: 'PURPLE', name: 'Purple', hex: '#792aac' }, { key: 'BLUE', name: 'Blue', hex: '#35399d' },
  { key: 'BROWN', name: 'Brown', hex: '#724728' }, { key: 'GREEN', name: 'Green', hex: '#546d1b' },
  { key: 'RED', name: 'Red', hex: '#a12722' }, { key: 'BLACK', name: 'Black', hex: '#141519' },
];
const lower = key => key.toLowerCase();

// Stairs and slabs are made for these materials: [key, name, tile of the full block]. The first four exist
// already (planks, cobblestone, stone bricks, sandstone); quartz and mud bricks are new blocks below.
export const MATERIALS = [
  ['PLANKS', 'Plank', 'planks'], ['COBBLE', 'Cobblestone', 'cobble'], ['STONE_BRICKS', 'Stone Brick', 'stone_bricks'],
  ['SANDSTONE', 'Sandstone', 'sandstone'], ['QUARTZ_BLOCK', 'Quartz', 'quartz_block'], ['MUD_BRICKS', 'Mud Brick', 'mud_bricks'],
];

// ---------- the block list: the order here is the order of the ids ----------
const LIST = [];
const add = (key, def) => LIST.push([key, def]);

COLORS16.slice(1).forEach(c => add(`WOOL_${c.key}`, { name: `${c.name} Wool`, hard: 0.8, all: `wool_${lower(c.key)}` }));
COLORS16.forEach(c => add(`CARPET_${c.key}`, {
  name: `${c.name} Carpet`, hard: 0.1, solid: false, pick: true, shape: 'box', box: [[0, 0, 0, 1, 0.0625, 1]],
  all: c.key === 'WHITE' ? 'wool' : `wool_${lower(c.key)}`,
}));
COLORS16.forEach(c => add(`CONCRETE_${c.key}`, { name: `${c.name} Concrete`, hard: 1.8, all: `concrete_${lower(c.key)}` }));
COLORS16.forEach(c => add(`POWDER_${c.key}`, { name: `${c.name} Concrete Powder`, hard: 0.5, all: `powder_${lower(c.key)}`, powder: c.key }));
COLORS16.forEach(c => add(`STAINED_${c.key}`, { name: `${c.name} Stained Glass`, hard: 0.3, all: `stained_${lower(c.key)}`, clear: true }));
COLORS16.forEach(c => add(`GLAZED_${c.key}`, { name: `${c.name} Glazed Terracotta`, hard: 1.4, all: `glazed_${lower(c.key)}` }));
COLORS16.forEach(c => add(`LIGHT_${c.key}`, { name: `${c.name} Light`, hard: 0.5, all: `clight_${lower(c.key)}`, mesh: 'glow' }));

add('QUARTZ_BLOCK', { name: 'Quartz Block', hard: 1.5, all: 'quartz_block' });
add('QUARTZ_PILLAR', { name: 'Quartz Pillar', hard: 1.5, top: 'quartz_pillar_top', side: 'quartz_pillar', bottom: 'quartz_pillar_top' });
add('MUD_BRICKS', { name: 'Mud Bricks', hard: 1.5, all: 'mud_bricks' });
add('TUFF', { name: 'Tuff', hard: 1.5, all: 'tuff' });
add('TUFF_BRICKS', { name: 'Tuff Bricks', hard: 1.5, all: 'tuff_bricks' });

for (const [key, name, tile] of MATERIALS) {
  const hard = key === 'PLANKS' ? 2 : 1.5;
  add(`STAIRS_${key}`, { name: `${name} Stairs`, hard, all: tile, shape: 'stairs', clear: true });
  add(`SLAB_${key}`, { name: `${name} Slab`, hard, all: tile, shape: 'slab', clear: true });
}

add('FENCE', { name: 'Fence', hard: 2, all: 'planks', shape: 'fence', clear: true });
add('FENCE_GATE', { name: 'Fence Gate', hard: 2, all: 'planks', shape: 'gate', clear: true });
add('DOOR', { name: 'Wooden Door', hard: 2, all: 'door_lower', alt: 'door_upper', shape: 'door', clear: true });
add('TRAPDOOR', { name: 'Trapdoor', hard: 2, all: 'trapdoor', shape: 'trapdoor', clear: true });
add('GLASS_PANE', { name: 'Glass Pane', hard: 0.3, all: 'pane', shape: 'pane', clear: true });
add('TORCH', { name: 'Torch', hard: 0.05, solid: false, pick: true, all: 'torch', shape: 'box', mesh: 'glow', box: [[0.4375, 0, 0.4375, 0.5625, 0.625, 0.5625]] });
add('LANTERN', {
  name: 'Lantern', hard: 0.5, solid: false, pick: true, all: 'lantern', shape: 'box', mesh: 'glow',
  box: [[0.3125, 0, 0.3125, 0.6875, 0.4375, 0.6875], [0.375, 0.4375, 0.375, 0.625, 0.5625, 0.625]],
});
add('CAMPFIRE', {
  name: 'Campfire', hard: 1, top: 'campfire_top', side: 'campfire_side', bottom: 'campfire_side', shape: 'box', mesh: 'glow', clear: true,
  box: [[0, 0, 0, 1, 0.4375, 1]],
});
add('CHAIN', { name: 'Chain', hard: 0.5, solid: false, pick: true, all: 'chain', shape: 'box', box: [[0.40625, 0, 0.40625, 0.59375, 1, 0.59375]] });
add('CANDLE', { name: 'Candle', hard: 0.1, solid: false, pick: true, all: 'candle', shape: 'box', box: [[0.4375, 0, 0.4375, 0.5625, 0.4375, 0.5625]] });
add('CANDLE_LIT', {
  name: 'Lit Candle', hard: 0.1, solid: false, pick: true, all: 'candle', shape: 'box', mesh: 'glow',
  box: [[0.4375, 0, 0.4375, 0.5625, 0.4375, 0.5625], [0.46875, 0.4375, 0.46875, 0.53125, 0.5625, 0.53125]],
});
add('FLOWER_POT', {
  name: 'Flower Pot', hard: 0.2, solid: false, pick: true, top: 'pot_top', side: 'pot_side', bottom: 'pot_side', shape: 'box',
  box: [[0.3125, 0, 0.3125, 0.6875, 0.375, 0.6875], [0.4375, 0.375, 0.4375, 0.5625, 0.6875, 0.5625, 'pot_plant']],
});
add('REDSTONE_LAMP', { name: 'Redstone Lamp', hard: 0.5, all: 'lamp_off' });
add('REDSTONE_LAMP_ON', { name: 'Redstone Lamp (on)', hard: 0.5, all: 'lamp_on', mesh: 'glow' });
add('COPPER_BULB', { name: 'Copper Bulb', hard: 2, all: 'bulb_off' });
add('COPPER_BULB_ON', { name: 'Copper Bulb (on)', hard: 2, all: 'bulb_on', mesh: 'glow' });

export const BUILD_B = {};
export const BUILD_BLOCKS = [];
LIST.forEach(([key, def], i) => { BUILD_B[key] = FIRST_ID + i; BUILD_BLOCKS.push(def); });
export const LAST_ID = FIRST_ID + LIST.length - 1;
export const LAST_ITEM = FIRST_ITEM + 15;   // the 16 dyes (1160-1175)
BUILD_B.WOOL_WHITE = WHITE_WOOL;        // one white wool for everyone: the survival block (same id, so Object.assign into B is harmless)

// Block ids by kind, one per colour in COLORS16 order: BUILD_SETS.concrete[3] is Light Blue Concrete.
export const BUILD_SETS = {};
for (const kind of ['WOOL', 'CARPET', 'CONCRETE', 'POWDER', 'STAINED', 'GLAZED', 'LIGHT']) {
  BUILD_SETS[kind.toLowerCase()] = COLORS16.map(c => BUILD_B[`${kind}_${c.key}`]);
}

// Concrete powder id -> the concrete it hardens into when it touches water.
export const POWDER_TO_CONCRETE = {};
COLORS16.forEach((c, i) => { POWDER_TO_CONCRETE[BUILD_SETS.powder[i]] = BUILD_SETS.concrete[i]; });

// Lit twins: lamps and bulbs and candles switch between two ids.
export const LIT_PAIRS = [
  [BUILD_B.REDSTONE_LAMP, BUILD_B.REDSTONE_LAMP_ON], [BUILD_B.COPPER_BULB, BUILD_B.COPPER_BULB_ON], [BUILD_B.CANDLE, BUILD_B.CANDLE_LIT],
];

// ---------- dyes (items) ----------
export const BI = {};
COLORS16.forEach((c, i) => { BI[`DYE_${c.key}`] = FIRST_ITEM + i; });
export const DYE_IDS = COLORS16.map(c => BI[`DYE_${c.key}`]);
export const BUILD_ITEMS = {};
COLORS16.forEach(c => { BUILD_ITEMS[BI[`DYE_${c.key}`]] = { name: `${c.name} Dye`, shape: 'blob', color: c.hex }; });

// ---------- shapes ----------
export const DIR4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];     // north, east, south, west as [dx, dz]

// Which way (0-3) a look vector points mostly along.
export function facingOf(lx, lz) {
  if (Math.abs(lx) > Math.abs(lz)) return lx > 0 ? 1 : 3;
  return lz > 0 ? 2 : 0;
}

// Turn a box a quarter turn clockwise (seen from above) `f` times around the middle of the block.
function rot(b, f) {
  let [x0, y0, z0, x1, y1, z1] = b;
  for (let i = 0; i < ((f % 4) + 4) % 4; i++) [x0, z0, x1, z1] = [1 - z1, x0, 1 - z0, x1];
  return b.length > 6 ? [x0, y0, z0, x1, y1, z1, b[6]] : [x0, y0, z0, x1, y1, z1];
}
const flipY = b => (b.length > 6 ? [b[0], 1 - b[4], b[2], b[3], 1 - b[1], b[5], b[6]] : [b[0], 1 - b[4], b[2], b[3], 1 - b[1], b[5]]);

// The boxes of a shaped block, in block units. `d` is its blockData (or null), `conn` is [north, east, south, west]
// booleans for the shapes that join their neighbours (fence, pane), and `collide` asks for the walking boxes
// (a fence is 1.5 high to walk into, but 1 high to look at).
export function shapeBoxes(def, d, conn = [false, false, false, false], collide = false) {
  const f = d && d.f ? d.f : 0, top = !!(d && d.t), open = !!(d && d.o);
  switch (def.shape) {
    case 'slab': return [top ? [0, 0.5, 0, 1, 1, 1] : [0, 0, 0, 1, 0.5, 1]];
    case 'stairs': {
      const base = [0, 0, 0, 1, 0.5, 1], step = [0, 0.5, 0, 1, 1, 0.5];
      return [base, step].map(b => rot(top ? flipY(b) : b, f));
    }
    case 'fence': {
      const h = collide ? 1.5 : 1, out = [[0.375, 0, 0.375, 0.625, h, 0.625]];
      conn.forEach((on, dir) => {
        if (!on) return;
        if (collide) out.push(rot([0.4375, 0, 0, 0.5625, 1.5, 0.375], dir));
        else out.push(rot([0.4375, 0.375, 0, 0.5625, 0.5625, 0.375], dir), rot([0.4375, 0.75, 0, 0.5625, 0.9375, 0.375], dir));
      });
      return out;
    }
    case 'gate': {
      const h = collide ? 1.5 : 0.9375, y0 = collide ? 0 : 0.3125;
      const posts = [[0, y0, 0.4375, 0.125, h, 0.5625], [0.875, y0, 0.4375, 1, h, 0.5625]];
      if (open) return posts.map(b => rot(b, f));
      const bars = collide ? [[0.125, 0, 0.4375, 0.875, 1.5, 0.5625]]
        : [[0.125, 0.375, 0.4375, 0.875, 0.5625, 0.5625], [0.125, 0.6875, 0.4375, 0.875, 0.875, 0.5625]];
      return [...posts, ...bars].map(b => rot(b, f));
    }
    case 'pane': {
      const out = [[0.4375, 0, 0.4375, 0.5625, 1, 0.5625]];
      const none = !conn.some(Boolean);
      for (let dir = 0; dir < 4; dir++) if (none || conn[dir]) out.push(rot([0.4375, 0, 0, 0.5625, 1, 0.4375], dir));
      return out;
    }
    case 'door':
      if (def.slide) return [rot(open ? [0, 0, 0, 0.25, 1, 0.1875] : [0, 0, 0, 1, 1, 0.1875], f)];      // a sliding door (k1blocks.js) slides to the side
      return [rot(open ? [0, 0, 0, 0.1875, 1, 1] : [0, 0, 0, 1, 1, 0.1875], f)];
    case 'trapdoor': {
      if (open) return [rot([0, 0, 0, 1, 1, 0.1875], f)];
      return [top ? [0, 0.8125, 0, 1, 1, 1] : [0, 0, 0, 1, 0.1875, 1]];
    }
    case 'box': return def.box || [];
    case 'fbox': {            // a box shape that turns with the block (k1blocks.js); `rotTiles` picks a tile (an arrow) by facing
      const tile = def.rotTiles ? def.rotTiles[f] : null;
      return (def.box || []).map(b => { const r = rot(b, f); return tile && b.length <= 6 ? [...r.slice(0, 6), tile] : r; });
    }
    default: return [[0, 0, 0, 1, 1, 1]];
  }
}

// Does a box (block units) overlap a walking body? `ox, oy, oz` is the block's corner, the body is min/max numbers.
export function boxesHit(boxes, ox, oy, oz, minX, minY, minZ, maxX, maxY, maxZ) {
  for (const b of boxes) {
    if (minX < ox + b[3] && maxX > ox + b[0] && minY < oy + b[4] && maxY > oy + b[1] && minZ < oz + b[5] && maxZ > oz + b[2]) return true;
  }
  return false;
}

// Tidy details that came from another player or an old save.
export function cleanShape(d) {
  const n = (v, max) => Math.max(0, Math.min(max, Number(v) | 0));
  return { s: 1, f: n(d && d.f, 3), t: n(d && d.t, 1), o: n(d && d.o, 1), u: n(d && d.u, 1) };
}

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const shade = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
const mixc = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const edge = (x, y, n = 1) => x < n || y < n || x > 15 - n || y > 15 - n;

// A glazed terracotta pattern: 4 designs, picked by colour, in the colour and a lighter and darker tone.
function glazedPixel(i, x, y, base) {
  const hi = mixc(base, [255, 255, 255], 0.55), lo = shade(base, 0.65);
  if (edge(x, y)) return lo;
  const dx = Math.abs(x - 7.5), dy = Math.abs(y - 7.5);
  switch (i % 4) {
    case 0: return (x + y) % 8 < 3 ? hi : base;                       // diagonal stripes
    case 1: return dx + dy < 3 ? hi : dx + dy < 6 ? lo : base;        // diamonds
    case 2: return dx < 1.6 || dy < 1.6 ? hi : dx > 5 && dy > 5 ? lo : base;      // a cross
    default: return (y % 6 < 3) === ((x + (y >> 1)) % 8 < 4) ? hi : base;          // zigzag
  }
}

export const BUILD_TILES = {};
COLORS16.forEach((c, i) => {
  const base = rgb(c.hex), k = lower(c.key);
  BUILD_TILES[`wool_${k}`] = (x, y) => ((x + y) % 5 === 0 ? shade(base, 0.93) : base);
  BUILD_TILES[`concrete_${k}`] = (x, y) => (edge(x, y) ? shade(base, 0.96) : base);
  BUILD_TILES[`powder_${k}`] = (x, y, r) => (r() < 0.2 ? mixc(base, [255, 255, 255], 0.25) : mixc(base, [200, 200, 190], 0.12));
  BUILD_TILES[`stained_${k}`] = (x, y) => {                       // a frame, a shine and a sprinkle of colour; the rest is see-through
    if (edge(x, y)) return shade(base, 0.85);
    if ((x === y && x > 2 && x < 7) || (x === y + 1 && x > 2 && x < 6)) return [255, 255, 255];
    return (x + y) % 3 === 0 ? mixc(base, [255, 255, 255], 0.2) : null;
  };
  BUILD_TILES[`glazed_${k}`] = (x, y) => glazedPixel(i, x, y, base);
  BUILD_TILES[`clight_${k}`] = (x, y) => {
    const lit = mixc(base, [255, 255, 255], 0.5);
    if (edge(x, y, 2)) return mixc(base, [255, 255, 255], 0.15);
    return Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) < 3 ? [255, 255, 245] : lit;
  };
});

const brickLines = (x, y) => y % 4 === 0 || (x + (y >> 2) * 4) % 8 === 0;
Object.assign(BUILD_TILES, {
  quartz_block: (x, y) => (edge(x, y) ? [222, 218, 210] : (x + y * 2) % 13 === 0 ? [226, 222, 216] : [238, 235, 228]),
  quartz_pillar: x => (x % 8 === 0 ? [214, 210, 202] : [238, 235, 228]),
  quartz_pillar_top: (x, y) => (edge(x, y, 2) ? [220, 216, 208] : [238, 235, 228]),
  mud_bricks: (x, y, r) => (brickLines(x, y) ? [74, 54, 42] : r() < 0.2 ? [128, 100, 82] : [112, 86, 68]),
  tuff: (x, y, r) => (r() < 0.25 ? [110, 112, 100] : r() < 0.2 ? [140, 142, 128] : [124, 126, 114]),
  tuff_bricks: (x, y, r) => (brickLines(x, y) ? [92, 94, 84] : r() < 0.15 ? [138, 140, 126] : [122, 124, 112]),
  door_lower: (x, y) => {
    if (edge(x, y)) return [110, 78, 40];
    if ((x === 12 || x === 11) && y === 8) return [235, 200, 80];                                  // the handle
    return (x > 2 && x < 13 && y > 2 && y < 7) || (x > 2 && x < 13 && y > 9 && y < 14) ? [150, 112, 62] : [181, 138, 78];
  },
  door_upper: (x, y) => {
    if (edge(x, y)) return [110, 78, 40];
    if (x > 3 && x < 12 && y > 2 && y < 8) return x === 7 || y === 5 ? [120, 90, 50] : null;      // little windows
    return (x > 2 && x < 13 && y > 9 && y < 14) ? [150, 112, 62] : [181, 138, 78];
  },
  trapdoor: (x, y) => (edge(x, y) ? [110, 78, 40] : (x === 7 || x === 8) || y === 7 || y === 8 ? [120, 90, 50] : [181, 138, 78]),
  pane: (x, y) => {
    if (x === 7 || x === 8 || edge(x, y)) return [190, 225, 240];
    return (x === y && x > 2 && x < 6) ? [255, 255, 255] : null;
  },
  torch: (x, y) => {
    if (x < 7 || x > 8 || y < 6) return null;
    if (y < 8) return y === 6 ? [255, 222, 90] : [255, 150, 30];
    return [140, 100, 54];
  },
  lantern: (x, y) => {
    if (y >= 7 && y < 9) return x > 5 && x < 10 ? [58, 58, 66] : null;
    if (y < 9 || x < 5 || x > 10) return null;
    return x === 5 || x === 10 || y === 9 || y === 15 ? [58, 58, 66] : [255, 206, 90];
  },
  campfire_top: (x, y, r) => (Math.hypot(x - 7.5, y - 7.5) < 4 ? (r() < 0.5 ? [255, 190, 60] : [240, 100, 20]) : (x + y) % 5 === 0 ? [74, 50, 28] : [108, 76, 42]),
  campfire_side: (x, y) => (y % 4 === 0 ? [74, 50, 28] : x % 8 === 0 ? [60, 40, 22] : [108, 76, 42]),
  chain: (x, y) => (x < 6 || x > 9 ? null : (y % 4 < 2) === (x < 8) ? [96, 101, 112] : [58, 61, 68]),
  candle: (x, y) => {
    if (x < 7 || x > 8) return null;
    if (y >= 7 && y < 9) return [255, 208, 60];                                                      // the flame (only a lit candle draws it)
    return y >= 9 ? [240, 232, 200] : null;
  },
  pot_side: (x, y) => (y < 10 ? null : y === 10 ? [196, 110, 70] : [160, 80, 45]),
  pot_top: (x, y) => (Math.hypot(x - 7.5, y - 7.5) < 3.5 ? [84, 58, 36] : [196, 110, 70]),
  pot_plant: (x, y) => (y < 5 || y > 10 || x < 7 || x > 8 ? null : y < 7 ? [250, 130, 190] : [66, 150, 60]),
  lamp_off: (x, y) => (edge(x, y, 2) ? [92, 64, 48] : (x + y) % 4 === 0 ? [150, 110, 70] : [128, 92, 62]),
  lamp_on: (x, y) => (edge(x, y, 2) ? [255, 196, 90] : Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) < 4 ? [255, 250, 200] : [255, 224, 140]),
  bulb_off: (x, y) => (edge(x, y) ? [150, 80, 50] : Math.hypot(x - 7.5, y - 7.5) < 3 ? [110, 60, 40] : (x + y) % 6 < 2 ? [200, 120, 80] : [184, 104, 66]),
  bulb_on: (x, y) => (edge(x, y) ? [200, 120, 80] : Math.hypot(x - 7.5, y - 7.5) < 3.5 ? [255, 250, 210] : (x + y) % 6 < 2 ? [255, 214, 140] : [240, 190, 110]),
});
export const BUILD_TILE_NAMES = Object.keys(BUILD_TILES);

// One flat colour per tile (hand colour, particles).
export const BUILD_COLORS = {};
for (const name of BUILD_TILE_NAMES) {
  const c = BUILD_TILES[name](8, 8, () => 0.5) || BUILD_TILES[name](7, 9, () => 0.5) || [128, 128, 128];
  BUILD_COLORS[name] = '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}

// Paint one tile if it is ours. Returns false for tiles that belong to other files.
export function paintBuildTile(ctx, ox, oy, name, r) {
  const fn = BUILD_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    if (!base) continue;                         // a hole: see-through
    const k = 1 + (r() - 0.5) * 0.06;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
