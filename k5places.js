import { B } from './blocks.js';
import { I } from './items.js';
import { rot } from './legends.js';

// K5 Places (ideas 381 to 400): twenty town and landmark structures found by /locate, in a data-driven blueprint style.
//   theme_park zoo aquarium museum library school hospital fire_station police_station train_station
//   airport harbour farm_village castle_town space_port bunker ancient_ruins cloud_temple crystal_palace haunted_mansion
// Same pattern as mythplaces.js: one site per kind in each 800 x 800 area (a 5 x 5 grid of slots), the same every time for a
// seed, only on flat dry land (the harbour on a shallow coast, the cloud temple in the sky). Every place is walkable, has a
// themed loot chest and is never a trap. The zoo and aquarium list their animals as `pens`: k5crit.js puts real animals in them.
// No Three.js here, so Node tests can use it.
const A = 0, SEA = 20, H = 48;
const GRID = 5, SLOT = 160, AREA = GRID * SLOT, TRIES = 16;
const SPIRAL = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]];

// ---------- building helpers (a place's own frame: u along its direction, v across, h above the ground) ----------
function frameOf(s, put) {
  const world = (u, v) => { const [a, b] = rot(s.dir, u, v); return [s.x + a, s.z + b]; };
  const at = (u, v, h, id) => { const [x, z] = world(u, v); put(x, s.y + h, z, id); };
  const box = (u0, u1, v0, v1, h0, h1, id) => { for (let h = h0; h <= h1; h++) for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) at(u, v, h, id); };
  const room = (u0, u1, v0, v1, h0, h1, wall, floor, roof) => {
    for (let h = h0; h <= h1; h++) for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) {
      const edge = u === u0 || u === u1 || v === v0 || v === v1;
      at(u, v, h, edge ? (typeof wall === 'function' ? wall(u, v, h) : wall) : A);
    }
    if (floor) box(u0, u1, v0, v1, h0 - 1, h0 - 1, floor);
    if (roof) box(u0, u1, v0, v1, h1 + 1, h1 + 1, roof);
  };
  return { at, box, room, world };
}
const disc = (f, cu, cv, r, h, id) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.hypot(a, b) <= r + 0.3) f.at(cu + a, cv + b, h, id); };
const ringPts = (r, n, fn) => { for (let k = 0; k < n; k++) fn(Math.round(r * Math.cos(k * 2 * Math.PI / n)), Math.round(r * Math.sin(k * 2 * Math.PI / n)), k); };
// A room with windows, ceiling lamps and a door in the wall at u1 (centre dv, half-width dw, height dh).
function hall(f, u0, u1, v0, v1, hh, wall, floor, roof, o = {}) {
  const { dv = 0, dw = 1, dh = 3, win = B.GLASS, lamp = B.GLOWSTONE } = o;
  f.room(u0, u1, v0, v1, 1, hh, (u, v, h) => (win && h === 2 && u !== u1 && (u + v) % 3 === 0 ? win : wall), floor, roof);
  f.box(u1, u1, dv - dw, dv + dw, 1, dh, A);
  if (lamp) for (let u = u0 + 2; u < u1; u += 4) for (const v of [v0 + 2, v1 - 2]) f.at(u, v, hh, lamp);
}
// A fence ring with a floor and a gate gap.
function pen(f, u0, u1, v0, v1, gate, floor) {
  f.box(u0, u1, v0, v1, 0, 0, floor);
  for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) if (u === u0 || u === u1 || v === v0 || v === v1) f.box(u, u, v, v, 1, 2, B.FENCE);
  f.box(gate[0], gate[0], gate[1], gate[1], 1, 2, A); f.at(gate[0], gate[1], 1, B.FENCE_GATE);
}
// A glass tank full of water.
function tank(f, u0, u1, v0, v1, hh) {
  for (let h = 1; h <= hh; h++) for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) f.at(u, v, h, u === u0 || u === u1 || v === v0 || v === v1 ? B.GLASS : B.WATER);
  f.box(u0, u1, v0, v1, hh + 1, hh + 1, B.GLASS);
}
const C = B;   // short alias for concrete and wool colours

// ---------- the blueprints ----------
// R: half size of the flat site. chest and loc: [u, v, h] of the loot chest and a spot to stand. pens: real animals
// [kind, count, u0, u1, v0, v1, h0, h1] (the cells they roam in; land animals h0 = h1 = 1).
const DEFS = {
  theme_park: {
    name: 'Theme Park', words: ['themepark', 'funfair'], R: 15, chest: [-11, 0, 1], loc: [-6, 0, 1], top: B.GRASS,
    build(f) {
      f.box(-6, 14, -1, 1, 0, 0, B.PATH);
      for (const v of [-3, 3]) f.box(14, 14, v, v, 1, 5, C.CONCRETE_RED);
      f.box(14, 14, -3, 3, 6, 6, C.CONCRETE_YELLOW); f.at(14, 0, 7, B.GLOWSTONE);              // the gate arch
      disc(f, 4, -7, 3, 0, C.CONCRETE_PINK);                                                  // the carousel
      ringPts(2, 4, (a, b, k) => f.box(4 + a, 4 + a, -7 + b, -7 + b, 1, 3, [C.WOOL_RED, C.WOOL_YELLOW, C.WOOL_LIGHT_BLUE, C.WOOL_LIME][k]));
      disc(f, 4, -7, 3, 4, C.WOOL_RED); f.at(4, -7, 5, B.GLOWSTONE);
      f.box(2, 2, 8, 8, 1, 9, B.IRON_BLOCK);                                                   // the Ferris wheel, standing across the path side
      ringPts(7, 24, (a, b, k) => { f.at(2, 8 + a, 9 + b, C.CONCRETE_WHITE); if (k % 3 === 0) f.at(2, 8 + a, 8 + b, [C.CONCRETE_RED, C.CONCRETE_BLUE, C.CONCRETE_YELLOW, C.CONCRETE_PINK][(k / 3) % 4]); });
      ringPts(7, 8, (a, b) => { for (let t = 1; t < 7; t++) f.at(2, 8 + Math.round(a * t / 7), 9 + Math.round(b * t / 7), B.IRON_BLOCK); });
      for (let u = -11; u <= -3; u++) f.at(u, -8, 3 + (u % 3 === 0 ? 1 : 0), B.COASTER_TRACK);   // a little roller coaster
      for (const u of [-10, -7, -4]) f.box(u, u, -8, -8, 1, 2, B.IRON_BLOCK);
      for (let v = 5; v <= 8; v += 3) f.at(-2, v, 1, B.ARCADE);
      f.at(8, 5, 1, B.TRAMPOLINE);
      hall(f, -12, -7, -3, 3, 4, C.CONCRETE_ORANGE, C.CONCRETE_YELLOW, C.CONCRETE_RED);       // the prize hut
      for (const v of [-2, 2]) f.at(-9, v, 1, B.SHELF);
    },
  },
  zoo: {
    name: 'Zoo', words: ['zoo'], R: 16, chest: [-14, 0, 1], loc: [-11, 0, 1], top: B.GRASS,
    pens: [['lion', 2, 3, 9, 4, 9, 1, 1], ['tiger', 1, 3, 9, 4, 9, 1, 1], ['giraffe', 2, 3, 9, -9, -4, 1, 1], ['rhino', 1, 3, 9, -9, -4, 1, 1],
      ['gorilla', 1, -8, -2, 4, 9, 1, 1], ['monkey', 2, -8, -2, 4, 9, 1, 1], ['emperor_penguin', 3, -8, -2, -9, -4, 1, 1], ['seal', 1, -8, -2, -9, -4, 1, 1]],
    build(f) {
      f.box(-9, 15, -2, 2, 0, 0, B.PATH);
      pen(f, 2, 10, 3, 10, [6, 3], B.SAND); pen(f, 2, 10, -10, -3, [6, -3], B.GRASS);
      pen(f, -9, -1, 3, 10, [-5, 3], B.MOSS); pen(f, -9, -1, -10, -3, [-5, -3], B.SNOW);
      for (const [u, v] of [[8, 9], [4, -9], [-8, 9]]) { f.box(u, u, v, v, 1, 3, B.WOOD); disc(f, u, v, 1, 4, B.LEAVES); }
      for (const v of [-3, 3]) f.box(15, 15, v, v, 1, 5, B.STONE_BRICKS);
      f.box(15, 15, -3, 3, 6, 6, B.WOOD);                                                      // the entrance arch
      hall(f, -15, -10, -3, 3, 4, B.PLANKS, B.WOOD, B.DARK_PLANKS);                              // the keeper's hut
      for (const v of [-2, 2]) f.at(-13, v, 1, B.BARREL);
    },
  },
  aquarium: {
    name: 'Aquarium', words: ['aquarium', 'fishtank', 'tanks'], R: 14, chest: [-11, 0, 1], loc: [10, 0, 1], top: B.SAND,
    pens: [['shark', 1, -9, -3, 4, 7, 2, 4], ['jellyfish', 3, -9, -3, 4, 7, 2, 4], ['octopus', 1, -9, -3, -7, -4, 1, 3], ['seahorse', 3, -9, -3, -7, -4, 1, 3],
      ['seahorse', 2, 3, 8, 4, 7, 1, 4], ['jellyfish', 2, 3, 8, 4, 7, 2, 4], ['shark', 1, 3, 8, -7, -4, 2, 4], ['octopus', 1, 3, 8, -7, -4, 1, 3]],
    build(f) {
      hall(f, -12, 12, -9, 9, 7, B.PRISM_BRICKS, B.PRISMARINE, B.STONE_BRICKS, { lamp: B.SEA_LANTERN });
      for (const [u0, u1, v0, v1] of [[-10, -2, 3, 8], [-10, -2, -8, -3], [2, 9, 3, 8], [2, 9, -8, -3]]) { f.box(u0, u1, v0, v1, 0, 0, B.SAND); tank(f, u0, u1, v0, v1, 5); }
      for (const [u, v] of [[-8, 5], [5, -5], [-6, -5], [6, 5]]) { f.at(u, v, 1, B.CORAL_PINK); f.at(u + 1, v, 1, B.CORAL_BLUE); f.at(u, v + 1, 1, B.KELP); }
    },
  },
  museum: {
    name: 'Museum', words: ['museum', 'statues', 'gallery'], R: 14, chest: [-11, 0, 1], loc: [10, 0, 1], top: B.GRASS,
    build(f) {
      hall(f, -12, 12, -9, 9, 7, B.QUARTZ_BLOCK, B.MARBLE, B.STONE_BRICKS);
      for (const v of [-8, -5, -2, 2, 5, 8]) f.box(13, 13, v, v, 1, 6, B.QUARTZ_PILLAR);       // the columns at the front
      f.box(13, 13, -8, 8, 7, 7, B.QUARTZ_BLOCK);
      f.box(-12, 14, -1, 1, 0, 0, B.MARBLE);
      for (const u of [-7, -3, 1, 5]) for (const v of [-5, 5]) { f.at(u, v, 1, B.MARBLE); f.at(u, v, 2, B.ARMOR_STAND); }   // statues
      for (const v of [-8, 8]) for (const u of [-9, -5, -1, 3, 7]) f.at(u, v, 3, B.PAINTING);
      for (const v of [-6, -4, 4, 6]) f.at(-11, v, 3, B.ITEM_FRAME);
      for (const v of [-5, 5]) { f.box(8, 10, v - 1, v + 1, 1, 2, B.GLASS); f.at(9, v, 1, B.GOLD_BLOCK); }              // display cases
    },
  },
  library: {
    name: 'Library', words: ['library', 'books', 'bookshop'], R: 13, chest: [-10, 0, 1], loc: [9, 0, 1], top: B.GRASS,
    build(f) {
      hall(f, -11, 11, -8, 8, 6, (u, v, h) => (h <= 3 && Math.abs(v) === 8 ? B.BOOKSHELF : B.PLANKS), B.DARK_PLANKS, B.DARK_PLANKS, { lamp: B.LANTERN });
      for (const u of [-7, -3, 1, 5]) for (const v of [-1, 1]) for (let k = 3; k <= 7; k++) { f.box(u, u, v * k, v * k, 1, 3, B.BOOKSHELF); }
      for (const v of [-3, 3]) { f.at(8, v, 1, B.TABLE); f.at(9, v, 1, B.CHAIR); f.at(7, v, 1, B.CHAIR); }
      for (const v of [-2, 2]) f.at(-9, v, 1, B.LECTERN);
      f.box(-11, 12, -1, 1, 0, 0, B.WOOL_RED);
    },
  },
  primary_school: {
    name: 'School', words: ['primaryschool', 'classroom', 'schoolhouse'], R: 14, chest: [-10, 0, 1], loc: [7, 0, 1], top: B.GRASS,
    build(f) {
      hall(f, -11, 9, -7, 7, 5, C.CONCRETE_YELLOW, C.CONCRETE_LIGHT_GRAY, C.CONCRETE_RED);
      for (const u of [-6, -3, 0, 3]) for (const v of [-4, 4]) { f.at(u, v, 1, B.TABLE); f.at(u + 1, v, 1, B.CHAIR); }
      for (const v of [-6, -5, -4, -3, 3, 4, 5, 6]) f.box(-10, -10, v, v, 2, 3, B.BLACK_BLOCK);       // blackboards
      f.box(12, 12, 4, 4, 1, 6, B.WOOD); f.at(12, 4, 7, B.BANNER); f.at(12, -4, 1, B.BELL);          // flag pole and school bell
      f.box(11, 13, -6, -5, 0, 0, B.TRAMPOLINE); f.box(13, 13, 7, 9, 1, 1, B.WATER_SLIDE);
      f.box(10, 14, -1, 1, 0, 0, B.PATH);
    },
  },
  hospital: {
    name: 'Hospital', words: ['hospital', 'clinic', 'doctor'], R: 14, chest: [-11, 0, 1], loc: [8, 0, 1], top: B.GRASS,
    build(f) {
      hall(f, -12, 10, -8, 8, 6, C.CONCRETE_WHITE, C.CONCRETE_LIGHT_BLUE, C.CONCRETE_WHITE);
      f.at(10, 0, 5, B.RED_BLOCK); f.at(10, 0, 4, B.RED_BLOCK); f.at(10, 0, 6, B.RED_BLOCK); f.at(10, 1, 5, B.RED_BLOCK); f.at(10, -1, 5, B.RED_BLOCK);   // the red cross
      for (const u of [-9, -6, -3, 0]) for (const v of [-7, 7]) { f.at(u, v, 1, B.BED); f.at(u + 1, v, 1, B.LAMP); }
      for (const v of [-3, 3]) f.box(-8, -4, v, v, 1, 1, B.TABLE);
      f.box(11, 13, 4, 5, 1, 2, C.CONCRETE_WHITE); f.box(11, 13, 4, 5, 2, 2, C.CONCRETE_RED); f.at(13, 4, 3, B.REDSTONE_LAMP_ON);   // an ambulance
      f.box(11, 14, -1, 1, 0, 0, B.PATH);
    },
  },
  fire_station: {
    name: 'Fire Station', words: ['firestation', 'firefighter'], R: 14, chest: [-11, 0, 1], loc: [8, 0, 1], top: B.GRASS,
    build(f) {
      hall(f, -12, 10, -8, 8, 6, C.CONCRETE_RED, C.CONCRETE_GRAY, C.CONCRETE_BLACK, { dw: 4, dh: 4 });
      f.box(10, 10, -4, 4, 5, 5, C.CONCRETE_WHITE);
      f.box(-2, 6, -6, -3, 1, 2, C.CONCRETE_RED); f.box(4, 6, -6, -3, 3, 3, B.GLASS);                                             // the fire engine
      for (let u = -2; u <= 3; u++) f.at(u, -5, 3, B.FENCE);                                                                      // its ladder
      for (const v of [4, 6]) f.at(-8, v, 1, B.BARREL);
      f.box(12, 14, 6, 8, 1, 12, C.CONCRETE_GRAY); f.box(12, 14, 6, 8, 12, 12, C.CONCRETE_RED); f.at(13, 7, 13, B.BELL);          // the hose tower
      for (let h = 2; h <= 11; h += 3) f.at(11, 7, h, B.CHAIN);
      f.box(11, 14, -1, 1, 0, 0, B.PATH);
    },
  },
  police_station: {
    name: 'Police Station', words: ['police', 'policestation'], R: 14, chest: [-11, 0, 1], loc: [8, 0, 1], top: B.GRASS,
    build(f) {
      hall(f, -12, 10, -8, 8, 5, C.CONCRETE_BLUE, C.CONCRETE_GRAY, C.CONCRETE_BLACK);
      for (let v = -7; v <= 7; v++) f.at(10, v, 5, (v & 1) ? C.CONCRETE_RED : C.CONCRETE_BLUE);                                  // flashing lights
      for (const sg of [-1, 1]) {                                                                                                // two cells, bars on the side facing the middle, the door open
        const bars = sg > 0 ? 3 : -3;
        f.room(-10, -6, sg > 0 ? 3 : -7, sg > 0 ? 7 : -3, 1, 3, (u, v) => (v === bars ? B.GLASS_PANE : B.CONCRETE_GRAY));
        f.box(-8, -8, bars, bars, 1, 3, A); f.at(-9, sg * 5, 1, B.BED);
      }
      for (const v of [-3, 3]) { f.at(2, v, 1, B.TABLE); f.at(3, v, 1, B.CHAIR); f.at(0, v, 1, B.TV); }
      f.box(11, 14, -1, 1, 0, 0, B.PATH);
    },
  },
  train_station: {
    name: 'Train Station', words: ['trainstation', 'railway'], R: 15, chest: [-5, -6, 1], loc: [4, -6, 1], top: B.GRAVEL,
    build(f, s) {
      const rail = s.dir % 2 === 0 ? B.RAIL_EW : B.RAIL_NS;
      f.box(-15, 15, 6, 8, 0, 0, B.GRAVEL);
      for (let u = -15; u <= 15; u++) { f.at(u, 7, 1, rail); f.box(u, u, 6, 8, 1, 3, A); f.at(u, 7, 1, rail); }          // the tracks leave both sides
      f.box(-15, 15, 2, 5, 0, 0, B.CONCRETE_LIGHT_GRAY); f.box(-15, 15, 5, 5, 0, 0, B.CONCRETE_YELLOW);
      for (const u of [-8, 0, 8]) f.box(u, u, 2, 2, 1, 4, B.IRON_BLOCK);
      f.box(-8, 8, 2, 5, 5, 5, B.CONCRETE_GRAY); f.box(-8, 8, 3, 4, 5, 5, B.GLASS);
      f.box(-3, 5, 6, 8, 1, 2, C.CONCRETE_BLACK); f.box(3, 5, 6, 8, 3, 4, C.CONCRETE_RED); f.box(-2, -1, 7, 7, 3, 4, C.CONCRETE_BLACK);   // the engine
      f.at(5, 7, 3, B.GLOWSTONE);
      hall(f, -6, 6, -9, -3, 5, B.CLAY_BRICK, B.STONE_BRICKS, C.CONCRETE_GRAY, { dv: -6, dw: 1 });
      f.box(0, 0, -3, -3, 1, 3, A); f.at(3, -3, 4, B.CLOCK);
      for (const u of [-3, 2]) { f.at(u, -8, 1, B.CHAIR); }
      f.box(7, 14, -9, -3, 0, 0, B.PATH);
    },
  },
  airport: {
    name: 'Airport', words: ['airport', 'airfield', 'runway'], R: 17, chest: [-9, -6, 1], loc: [2, -6, 1], top: B.CONCRETE_LIGHT_GRAY,
    build(f) {
      hall(f, -10, 4, -10, -2, 5, C.CONCRETE_WHITE, C.CONCRETE_LIGHT_GRAY, C.CONCRETE_GRAY, { dv: -6, dw: 1 });
      f.box(5, 16, -8, -4, 0, 0, C.CONCRETE_LIGHT_GRAY);
      f.box(-17, 17, 12, 16, 0, 0, C.CONCRETE_GRAY);                                                                          // the runway
      for (let u = -16; u <= 16; u += 4) f.box(u, u + 1, 14, 14, 0, 0, C.CONCRETE_WHITE);
      f.box(-4, 8, 5, 7, 2, 4, C.CONCRETE_WHITE); f.box(8, 8, 6, 6, 3, 3, B.GLASS); f.box(7, 7, 5, 7, 4, 4, B.GLASS);          // the parked plane
      f.box(0, 3, 0, 12, 3, 3, C.CONCRETE_WHITE); f.box(-4, -3, 6, 6, 5, 7, C.CONCRETE_RED); f.box(-4, -2, 1, 11, 4, 4, C.CONCRETE_WHITE);
      for (const [u, v] of [[6, 6], [-2, 6], [2, 3], [2, 9]]) f.box(u, u, v, v, 1, 1, B.BLACK_BLOCK);
      f.box(8, 10, -10, -8, 1, 9, C.CONCRETE_WHITE); f.box(7, 11, -11, -7, 10, 11, B.GLASS); f.box(7, 11, -11, -7, 12, 12, C.CONCRETE_GRAY);   // the tower
      for (let u = -16; u <= 16; u += 8) { f.at(u, 11, 1, B.GLOWSTONE); }
      for (const v of [-8, -4]) f.at(2, v, 1, B.CHAIR);
    },
  },
  harbour: {
    name: 'Harbour', words: ['harbour', 'harbor', 'docks'], R: 8, chest: [-6, -4, 1], loc: [0, 0, 1], noLevel: true, reach: 40, site: harbourSite,
    build(f, s, env, put) {
      const pile = (u, v) => { const [x, z] = f.world(u, v); for (let y = env.col(x, z).h + 1; y < s.y; y++) put(x, y, z, B.DARK_LOG); };
      for (let u = -8; u <= 8; u++) for (let v = -8; v <= 8; v++) { f.at(u, v, 0, B.PLANKS); f.box(u, u, v, v, 1, 8, A); if (u % 4 === 0 && v % 4 === 0) pile(u, v); }
      for (let u = 9; u <= s.D; u++) { f.box(u, u, -1, 1, 0, 0, B.PLANKS); f.box(u, u, -1, 1, 1, 3, A); if (u % 4 === 0) { pile(u, -1); pile(u, 1); } }
      hall(f, -7, -1, -7, -2, 5, B.PLANKS, B.DARK_PLANKS, B.DARK_PLANKS, { dv: -4, dw: 1, lamp: B.LANTERN });                // the harbour master's shed
      const boat = (uc, vc, sail) => {
        for (let u = -3; u <= 3; u++) for (let v = -1; v <= 1; v++) if (!(Math.abs(u) === 3 && v !== 0)) f.at(uc + u, vc + v, -1, B.PLANKS);
        for (let u = -2; u <= 2; u++) for (const v of [-1, 1]) f.at(uc + u, vc + v, 0, B.PLANKS);
        for (const u of [-3, 3]) f.at(uc + u, vc, 0, B.PLANKS);
        f.box(uc, uc, vc, vc, 0, 5, B.WOOD); f.box(uc + 1, uc + 2, vc, vc, 2, 5, sail);
        f.at(uc, 9, 0, B.PLANKS);
      };
      boat(-3, 11, B.WOOL_WHITE); boat(4, 11, B.WOOL_RED); boat(-3, -11, B.WOOL_LIGHT_BLUE);
      f.at(-3, -9, 0, B.PLANKS); f.at(-3, -10, 0, B.PLANKS);
      f.box(6, 6, 6, 6, 1, 8, B.IRON_BLOCK); f.box(3, 6, 6, 6, 8, 8, B.IRON_BLOCK); f.at(3, 6, 7, B.CHAIN);               // a crane
      for (const [u, v] of [[2, -5], [2, -4], [3, -5]]) f.at(u, v, 1, B.BARREL);
      f.box(7, 8, -8, -7, 1, 10, B.CONCRETE_WHITE); f.box(7, 8, -8, -7, 4, 4, B.CONCRETE_RED); f.box(7, 8, -8, -7, 8, 8, B.CONCRETE_RED); f.at(7, -8, 11, B.GLOWSTONE);   // the lighthouse
    },
  },
  farm_village: {
    name: 'Farm Village', words: ['farm', 'farmvillage', 'barn'], R: 17, chest: [-15, 0, 1], loc: [-10, 0, 1], top: B.GRASS,
    build(f) {
      f.box(-7, 17, -1, 1, 0, 0, B.PATH);
      hall(f, -16, -8, -4, 4, 6, B.PLANKS, B.HAY, B.DARK_PLANKS, { dw: 1, dh: 4 });                                              // the barn
      for (const v of [-3, 3]) f.box(-15, -13, v, v, 1, 2, B.HAY);
      for (const [u0, u1, v0, v1] of [[2, 7, 4, 9], [9, 14, 4, 9], [2, 7, -9, -4], [9, 14, -9, -4]]) hall(f, u0, u1, v0, v1, 4, B.COBBLE, B.PLANKS, B.DARK_PLANKS, { dv: Math.round((v0 + v1) / 2) });
      for (const [u0, u1] of [[-6, -1]]) for (let v = -13; v <= -6; v++) for (let u = u0; u <= u1; u++) { f.at(u, v, 0, u === -3 ? B.WATER : B.FARMLAND); if (u !== -3) f.at(u, v, 1, B.WHEAT_3); }
      for (let v = 6; v <= 13; v++) for (let u = -6; u <= -1; u++) { f.at(u, v, 0, u === -3 ? B.WATER : B.FARMLAND); if (u !== -3) f.at(u, v, 1, v % 2 ? B.CARROT_3 : B.POTATO_3); }
      f.box(-4, -4, -10, -10, 1, 2, B.FENCE); f.at(-4, -10, 3, B.CARVED_PUMPKIN);                                                // a scarecrow
      f.box(11, 13, -13, -11, 1, 7, B.CLAY_BRICK); f.box(10, 14, -14, -10, 8, 8, B.DARK_PLANKS);                                  // the windmill
      for (let h = 3; h <= 11; h++) f.at(15, -12, h, B.FENCE);
      for (let v = -16; v <= -8; v++) f.at(15, v, 7, B.FENCE);
      f.at(3, 2, 1, B.HAY); f.at(14, 2, 1, B.HAY);
    },
  },
  castle_town: {
    name: 'Castle Town', words: ['castletown', 'town', 'keep'], R: 16, chest: [-12, 0, 1], loc: [-3, 0, 1], top: B.STONE,
    build(f) {
      f.box(-14, 15, -2, 2, 0, 0, B.PATH);
      for (let k = -15; k <= 15; k++) for (const e of [-15, 15]) for (const [u, v] of [[k, e], [e, k]]) {
        if (u === 15 && Math.abs(v) <= 2) continue;
        f.box(u, u, v, v, 1, 5, B.STONE_BRICKS); if (k % 2 === 0) f.at(u, v, 6, B.STONE_BRICKS);
      }
      for (const [u, v] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) { f.box(u - 1, u + 1, v - 1, v + 1, 1, 8, B.STONE_BRICKS); f.box(u - 1, u + 1, v - 1, v + 1, 9, 9, B.PURPLE_ROOF); f.at(u, v, 10, B.BANNER); }
      for (const v of [-3, 3]) f.box(15, 15, v, v, 6, 8, B.STONE_BRICKS);
      f.box(15, 15, -2, 2, 5, 6, B.STONE_BRICKS);
      hall(f, -13, -5, -6, 6, 8, B.STONE_BRICKS, B.MARBLE, B.STONE_BRICKS, { lamp: B.LANTERN });                                    // the keep
      for (const v of [-3, 3]) f.box(-12, -12, v, v, 1, 2, B.BANNER);
      for (const [u0, u1, v0, v1] of [[2, 7, 4, 9], [9, 14, 4, 9], [2, 7, -9, -4], [9, 14, -9, -4]]) hall(f, u0, u1, v0, v1, 4, B.PLANKS, B.COBBLE, B.PURPLE_ROOF, { dv: Math.round((v0 + v1) / 2) });
      for (const [v, c] of [[5, B.WOOL_RED], [-5, B.WOOL_BLUE]]) { for (const [a, b] of [[-3, v - 1], [-1, v - 1], [-3, v + 1], [-1, v + 1]]) f.box(a, a, b, b, 1, 2, B.FENCE); f.box(-3, -1, v - 1, v + 1, 3, 3, c); }   // market stalls
    },
  },
  space_port: {
    name: 'Space Port', words: ['spaceport', 'launchpad'], R: 16, chest: [-12, 0, 1], loc: [-2, 0, 1], top: B.CONCRETE_LIGHT_GRAY,
    build(f) {
      hall(f, -13, -3, -6, 6, 5, C.CONCRETE_WHITE, C.CONCRETE_GRAY, C.CONCRETE_GRAY, { lamp: B.REDSTONE_LAMP_ON });
      f.box(-2, 15, -1, 1, 0, 0, C.CONCRETE_GRAY); for (let u = 0; u <= 14; u += 2) f.at(u, -2, 1, B.GLOWSTONE);
      disc(f, 5, -8, 6, 0, C.CONCRETE_GRAY); disc(f, 5, -8, 3, 0, C.CONCRETE_YELLOW);
      f.box(4, 6, -9, -7, 1, 11, C.CONCRETE_WHITE); f.box(4, 6, -9, -7, 4, 4, C.CONCRETE_RED); f.box(4, 6, -9, -7, 8, 8, C.CONCRETE_RED);    // the rocket
      f.box(5, 5, -8, -8, 12, 14, C.CONCRETE_RED); f.at(5, -8, 15, B.GLOWSTONE); f.at(4, -9, 6, B.GLASS); f.at(6, -7, 6, B.GLASS);
      for (const [u, v] of [[3, -8], [7, -8], [5, -10], [5, -6]]) f.box(u, u, v, v, 1, 3, C.CONCRETE_RED);
      f.box(9, 9, -8, -8, 1, 12, B.SCAFFOLDING); f.box(7, 9, -8, -8, 9, 9, B.IRON_BLOCK);                                                    // the launch tower
      f.box(9, 11, 8, 10, 1, 4, C.CONCRETE_GRAY); f.box(9, 11, 8, 10, 5, 5, B.SOLAR_PANEL); f.box(6, 8, 8, 10, 1, 1, B.SOLAR_PANEL);
      f.at(14, 8, 1, B.BATTERY);
    },
  },
  bunker: {
    name: 'Underground Bunker', words: ['bunker', 'shelter'], R: 8, chest: [-17, 0, -9], loc: [4, 0, 1], top: B.GRAVEL,
    build(f) {
      hall(f, -1, 6, -3, 3, 4, C.CONCRETE_GRAY, C.CONCRETE_GRAY, C.CONCRETE_GRAY, { win: 0 });                                       // the hut at the top
      f.room(-18, -7, -7, 7, -9, -6, C.CONCRETE_GRAY, C.CONCRETE_LIGHT_GRAY, C.CONCRETE_GRAY);                                       // the chamber, 10 down
      for (let k = 1; k <= 10; k++) { f.box(2 - k, 2 - k, -1, 1, -k + 1, -k + 3, A); f.box(2 - k, 2 - k, -1, 1, -k, -k, C.CONCRETE_GRAY); }   // the stair
      for (const u of [-16, -12, -9]) for (const v of [-5, 5]) f.at(u, v, -9, B.BED);
      for (const u of [-16, -13, -10]) f.at(u, 2, -9, B.TABLE);
      for (let u = -16; u <= -9; u += 3) for (const v of [-6, 6]) f.at(u, v, -6, B.REDSTONE_LAMP_ON);
      for (const v of [-3, 3]) { f.box(-17, -17, v, v, -9, -8, B.BARREL); f.at(-17, v + (v > 0 ? 1 : -1), -9, B.IRON_BLOCK); }
    },
  },
  ancient_ruins: {
    name: 'Ancient Ruins', words: ['ruins', 'ancientruins'], R: 14, chest: [0, 0, 2], loc: [10, 0, 1], top: B.MOSS,
    build(f, s, env) {
      const r = (u, v, k) => env.hash(s.x + u * 3 + k, s.z + v * 5, 4242);
      for (let u = -12; u <= 12; u++) for (let v = -12; v <= 12; v++) if (r(u, v, 1) < 0.7 && Math.hypot(u, v) < 12) f.at(u, v, 0, r(u, v, 2) < 0.4 ? B.MOSSY_BRICKS : B.STONE_BRICKS);
      ringPts(9, 16, (a, b, k) => { const h = 1 + Math.floor(r(a, b, 3) * 6); if (a === 9 && Math.abs(b) <= 1) return; f.box(a, a, b, b, 1, h, k % 3 ? B.MARBLE : B.MOSSY_BRICKS); });
      ringPts(12, 24, (a, b) => { if (a >= 11 && Math.abs(b) <= 2) return; f.box(a, a, b, b, 1, Math.floor(r(a, b, 4) * 4), B.MOSSY_COBBLE); });
      f.box(-2, 2, -2, 2, 1, 1, B.MOSSY_BRICKS);
      for (const [u, v] of [[-2, -2], [2, 2], [2, -2], [-2, 2]]) f.box(u, u, v, v, 2, 4, B.MARBLE);
      for (const [u, v] of [[4, 4], [-5, 5], [6, -5]]) f.box(u, u + 2, v, v, 1, 1, B.MARBLE);                                         // fallen columns
      f.at(0, 0, 2, B.LAIR_CHEST);
    },
  },
  cloud_temple: {
    name: 'Cloud Temple', words: ['cloudtemple', 'skytemple'], R: 10, chest: [-3, 0, 1], loc: [3, 0, 1], noLevel: true, reach: 15, site: cloudSite,
    build(f, s, env, put) {
      for (let u = -10; u <= 10; u++) for (let v = -10; v <= 10; v++) {
        const d = Math.hypot(u, v); if (d > 10) continue;
        f.at(u, v, 0, d <= 7 ? B.MARBLE : B.CLOUD);
        for (let k = 1; k <= 4; k++) if (d <= 10 - k * 2) f.at(u, v, -k, B.CLOUD);
        for (let h = 1; h <= 13; h++) f.at(u, v, h, A);
      }
      ringPts(6, 12, (a, b) => { if (a === 6 && b === 0) return; f.box(a, a, b, b, 1, 6, B.QUARTZ_PILLAR); });
      disc(f, 0, 0, 6, 7, B.QUARTZ_BLOCK); disc(f, 0, 0, 4, 8, B.MARBLE); disc(f, 0, 0, 2, 9, B.GOLD_BLOCK); f.at(0, 0, 10, B.GLOWSTONE);
      f.at(0, 0, 7, A); f.at(1, 0, 7, A); f.at(-1, 0, 7, A); f.at(0, 1, 7, A); f.at(0, -1, 7, A);
      for (const [u, v] of [[4, 4], [-4, 4], [4, -4], [-4, -4]]) { f.at(u, v, 1, B.GOLD_BLOCK); f.at(u, v, 2, B.GLOWSTONE); }
      f.at(0, 0, 1, B.GOLD_BLOCK);
      const [tx, tz] = f.world(12, 0), g = env.col(tx, tz).h;
      spiralUp(put, tx, tz, g + 1, s.y, cellToward(s.dir, -1, 0), B.CLOUD, B.MARBLE);
      f.box(11, 11, 0, 0, 0, 0, B.CLOUD);
    },
  },
  crystal_palace: {
    name: 'Crystal Palace', words: ['crystalpalace', 'palace'], R: 14, chest: [-10, 0, 2], loc: [9, 0, 1], top: B.CALCITE,
    build(f) {
      hall(f, -11, 11, -9, 9, 8, (u, v, h) => (h % 2 ? B.CRYSTAL_BLUE : B.GLASS), B.QUARTZ_BLOCK, B.GLASS, { win: 0, lamp: B.SEA_LANTERN });
      for (const [u, v] of [[-11, -9], [11, -9], [-11, 9], [11, 9]]) { f.box(u - 1, u + 1, v - 1, v + 1, 1, 12, B.CRYSTAL_PINK); f.box(u, u, v, v, 13, 14, B.AMETHYST_BLOCK); f.at(u, v, 15, B.AMETHYST_CLUSTER); }
      f.box(12, 14, -1, 1, 0, 0, B.QUARTZ_BLOCK);
      f.box(-11, -9, -2, 2, 1, 1, B.AMETHYST_BLOCK);                                                  // the throne dais
      for (const v of [-6, -3, 3, 6]) { f.at(-5, v, 1, B.CRYSTAL_PINK); f.at(-5, v, 2, B.AMETHYST_CLUSTER); }
      for (const [u, v] of [[13, -5], [13, 5], [-13, 0], [0, -11], [0, 11]]) { f.box(u, u, v, v, 1, 3, B.CRYSTAL_BLUE); f.at(u, v, 4, B.AMETHYST_CLUSTER); }
    },
  },
  haunted_mansion: {
    name: 'Haunted Mansion', words: ['hauntedmansion', 'ghosts'], R: 15, chest: [-10, 0, 7], loc: [8, 0, 1], top: B.MOSS,
    build(f) {
      hall(f, -12, 10, -8, 8, 5, B.DARK_PLANKS, B.DARK_PLANKS, null, { lamp: 0 });
      for (let u = -6; u <= 8; u += 4) for (const v of [-3, 3]) f.at(u, v, 5, B.SOUL_LANTERN);                                       // the ground floor
      f.room(-12, 10, -8, 8, 7, 11, (u, v, h) => (h === 9 && (u + v) % 4 === 0 ? B.GLASS : B.DARK_PLANKS), B.DARK_PLANKS, B.DARK_LOG);   // the top floor
      f.box(-9, -4, -6, -6, 6, 6, A);                                                                                                // a hole in its floor for the stair
      for (let j = 1; j <= 6; j++) f.box(-9 + j - 1, -9 + j - 1, -6, -6, 1, j, B.PLANKS);
      for (let u = 0; u <= 9; u += 3) for (const v of [-7, 7]) { f.at(u, v, 1, B.SOFA); f.at(u, v, 5, B.COBWEB); f.at(u, v, 11, B.COBWEB); }
      for (const [u, v] of [[-11, -7], [-11, 7], [9, -7], [9, 7]]) { f.at(u, v, 5, B.COBWEB); f.at(u, v, 9, B.COBWEB); }
      f.box(-8, -4, 5, 7, 1, 1, B.LOG_CHAIR); f.at(-11, 0, 1, B.FURNACE_LIT); f.at(-11, 3, 7, B.BOOKSHELF); f.at(-11, -3, 7, B.BOOKSHELF);
      for (const v of [-4, 4]) f.at(4, v, 7, B.CANDLE_LIT);
      for (const [u, v] of [[-12, -8], [-10, -8], [-12, -6], [-10, -6]]) f.box(u, u, v, v, 13, 15, B.DARK_LOG);                         // the bell tower
      f.box(-12, -10, -8, -6, 16, 16, B.DARK_PLANKS); f.at(-11, -7, 15, B.BELL);
      for (const v of [-3, 3]) { f.box(11, 11, v, v, 1, 1, B.CARVED_PUMPKIN); f.at(12, v, 1, B.SOUL_LANTERN); }
      for (let u = 12; u <= 14; u++) f.box(u, u, -1, 1, 0, 0, B.PATH);
      for (let u = -9; u <= 3; u += 3) for (const v of [11, 13]) { f.box(u, u, v, v, 1, 1, B.STONE_BRICKS); f.at(u, v - 1, 0, B.COBBLE); }   // the graveyard
      for (let u = -10; u <= 4; u++) for (const v of [10, 14]) f.at(u, v, 1, B.FENCE);
      f.box(-3, -1, 10, 10, 1, 1, A);
      for (const v of [11, 12, 13]) { f.at(-10, v, 1, B.FENCE); f.at(4, v, 1, B.FENCE); }
      f.box(7, 7, 12, 12, 1, 4, B.DARK_LOG); f.at(8, 12, 3, B.DARK_LOG); f.at(6, 12, 4, B.DARK_LOG);                                // a dead tree
    },
  },
};

// ---------- special sites ----------
function flatSite(env, x, z, R, tol, maxH = 28, minH = SEA + 2) {
  const h = env.col(x, z).h;
  if (h < minH || h > maxH) return -1;
  for (let a = -R; a <= R; a += 3) for (let b = -R; b <= R; b += 3) {
    const g = env.col(x + a, z + b).h;
    if (Math.abs(g - h) > tol || g < SEA + 1) return -1;
  }
  return h;
}
function harbourSite(env, x, z, dir) {
  const s = { x, z, y: SEA + 1, dir }, f = frameOf(s, () => {});
  for (let u = -9; u <= 9; u += 3) for (let v = -14; v <= 14; v += 4) {              // shallow sea under the dock and the boats
    const [wx, wz] = f.world(u, v), h = env.col(wx, wz).h;
    if (h > SEA - 1 || h < SEA - 9) return null;
  }
  for (let u = 10; u <= 36; u++) {                                                   // the coast along the causeway
    const [wx, wz] = f.world(u, 0), h = env.col(wx, wz).h;
    if (h >= SEA + 1) return h <= SEA + 2 ? { ...s, D: u } : null;
  }
  return null;
}
function cloudSite(env, x, z, dir) {
  const s = { x, z, y: 34, dir }, f = frameOf(s, () => {});
  for (let u = -10; u <= 14; u += 4) for (let v = -10; v <= 10; v += 4) { const [wx, wz] = f.world(u, v); if (env.col(wx, wz).h > 27) return null; }
  const [tx, tz] = f.world(12, 0);
  return stairGround(env, tx, tz) < 0 ? null : s;
}
// A spiral stair round a 3 x 3 pillar from y0 up to y1 (see mythplaces.js).
function spiralUp(put, cx, cz, y0, y1, toward, mat, pillar) {
  const top = y1 - y0, shift = ((toward - top) % 8 + 8) % 8;
  for (let n = 0; n <= top + 4; n++) {
    put(cx, y0 + n, cz, n <= top ? pillar : A);
    SPIRAL.forEach(([a, b], k) => put(cx + a, y0 + n, cz + b, n <= top && (n + shift) % 8 === k ? mat : A));
  }
}
function stairGround(env, x, z) {
  const g = env.col(x, z).h;
  if (g < SEA + 1) return -1;
  for (const [a, b] of SPIRAL) if (Math.abs(env.col(x + a, z + b).h - g) > 1) return -1;
  return g;
}
const cellToward = (dir, u, v) => { const [a, b] = rot(dir, u, v); return SPIRAL.findIndex(c => c[0] === a && c[1] === b); };
// Level the ground: a square to s.y, `top` on the surface, dirt under it, clear air above.
function levelGround(s, put, env, R, top) {
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    const x = s.x + dx, z = s.z + dz, g = env.col(x, z).h;
    for (let y = g; y < s.y; y++) put(x, y, z, B.DIRT);
    put(x, s.y, z, top);
    for (let y = s.y + 1; y <= s.y + 16 && y < 47; y++) put(x, y, z, A);
  }
}

// ---------- ids, names, words ----------
export const K5_IDS = Object.keys(DEFS);
export const K5_NAMES = Object.fromEntries(K5_IDS.map(id => [id, DEFS[id].name]));
export const K5_WORDS = Object.fromEntries(K5_IDS.map(id => [id, DEFS[id].words]));
export function k5Id(word) {
  const w = String(word).replace(/[_-]/g, '');
  return K5_IDS.find(id => id.replace(/_/g, '') === w) || K5_IDS.find(id => K5_WORDS[id].includes(w)) || null;
}
export const k5Reach = kind => DEFS[kind].reach || DEFS[kind].R + 3;

// ---------- the loot chests ----------
export const K5_CHEST_TITLE = {
  theme_park: '🎡 The prize hut!', zoo: '🦁 The keeper\'s chest!', aquarium: '🐠 The aquarium treasure!', museum: '🏛️ The museum vault!',
  library: '📚 The library chest!', primary_school: '🏫 The teacher\'s chest!', hospital: '🏥 The medicine cabinet!', fire_station: '🚒 The firefighters\' locker!',
  police_station: '🚓 The evidence room!', train_station: '🚂 The station chest!', airport: '✈️ The airport lost property!', harbour: '⚓ The harbour master\'s chest!',
  farm_village: '🌾 The barn chest!', castle_town: '🏰 The castle treasury!', space_port: '🚀 Space port supplies!', bunker: '🔦 The bunker supplies!',
  ancient_ruins: '🗿 The ancient treasure!', cloud_temple: '☁️ The cloud temple treasure!', crystal_palace: '💎 The crystal treasure!', haunted_mansion: '👻 The ghosts\' treasure!',
};
const roll = (x, y, z, n) => { const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + n * 4.1) * 43758.5453; return h - Math.floor(h); };
const LOOT = {
  theme_park: [[I.GO_KART, 1], [I.COASTER_CART, 1], [B.BIRTHDAY_CAKE, 2], [I.FIREWORK_ROCKET, 8], [B.TRAMPOLINE, 2]],
  zoo: [[I.LEAD, 2], [I.NAME_TAG, 2], [I.PET_TREAT, 6], [I.SADDLE, 1], [I.SPYGLASS, 1], [I.RAW_BEEF, 6]],
  aquarium: [[I.WATER_BUCKET, 1], [I.TROPICAL_BUCKET, 2], [I.PEARL, 4], [I.HEART_OF_THE_SEA, 1], [B.SEA_LANTERN, 6], [I.POTION_WATER_BREATHING, 2]],
  museum: [[I.MAP, 1], [I.BRUSH, 1], [B.PAINTING, 4], [B.ITEM_FRAME, 6], [B.ARMOR_STAND, 2], [I.GOLD_INGOT, 8]],
  library: [[I.BOOK, 6], [I.BOOK_LEVITATE, 1], [I.BOOK_NIGHT, 1], [I.BOOK_SPEED, 1], [B.BOOKSHELF, 8], [B.LECTERN, 2], [I.JOKE_BOOK, 1]],
  primary_school: [[I.BOOK, 4], [I.CLOCK, 1], [B.BELL, 1], [I.PAINTBRUSH, 1], [I.APPLE, 6], [B.TABLE, 4], [B.CHAIR, 4]],
  hospital: [[I.POTION_HEALING, 4], [I.HEAL_WAND, 1], [I.GOLDEN_CARROT, 4], [I.GOLDEN_APPLE, 2], [B.BED, 2], [I.HONEY_BOTTLE, 2]],
  fire_station: [[I.WATER_BUCKET, 2], [I.IRON_HELMET, 1], [I.POTION_FIRE_RESISTANCE, 3], [I.IRON_AXE, 1], [B.LADDER, 12], [B.BELL, 1]],
  police_station: [[I.MEGAPHONE, 1], [I.IRON_CHESTPLATE, 1], [I.IRON_HELMET, 1], [I.SPYGLASS, 1], [I.LEAD, 3], [I.CLUE_SCROLL, 2]],
  train_station: [[I.MINECART, 2], [B.RAIL_EW, 24], [B.POWERED_RAIL_EW, 6], [I.CLOCK, 1], [I.COMPASS, 1], [I.MAP, 1]],
  airport: [[I.PLANE, 1], [I.FIREWORK_ROCKET, 12], [I.MAP, 2], [I.COMPASS, 1], [I.SPYGLASS, 1]],
  harbour: [[I.BOAT, 2], [I.FISHING_ROD, 1], [I.COOKED_FISH, 10], [I.SPYGLASS, 1], [B.BARREL, 4], [I.PEARL, 2]],
  farm_village: [[I.WHEAT_SEEDS, 16], [I.CARROT, 12], [I.POTATO, 12], [I.IRON_HOE, 1], [I.BREAD, 8], [B.HAY, 8], [I.HONEYCOMB, 2]],
  castle_town: [[I.DIAMOND_SWORD, 1], [I.BATTLE_SHIELD, 1], [I.IRON_CHESTPLATE, 1], [B.BANNER, 3], [I.GOLD_INGOT, 8], [I.BOW, 1], [I.ARROW, 24]],
  space_port: [[I.ROCKET_SHIP, 1], [I.MOON_CHEESE, 4], [I.IRON_INGOT, 10], [I.JETPACK, 1], [B.SOLAR_PANEL, 2], [I.DIAMOND, 2]],
  bunker: [[I.COOKED_BEEF, 12], [B.TORCH, 16], [I.IRON_INGOT, 8], [I.POTION_NIGHT_VISION, 2], [I.COAL, 12], [B.BATTERY, 1]],
  ancient_ruins: [[I.BRUSH, 1], [I.SHERD_ARROW, 1], [I.SHERD_SUN, 1], [I.GOLD_INGOT, 6], [B.MOSSY_BRICKS, 12], [I.CLUE_SCROLL, 1]],
  cloud_temple: [[I.PHOENIX_FEATHER, 1], [I.FEATHER, 8], [B.CLOUD, 16], [I.GOLDEN_APPLE, 2], [I.MAGIC_CARPET, 1], [B.GOLD_BLOCK, 4]],
  crystal_palace: [[I.CRYSTAL, 6], [I.AMETHYST_SHARD, 8], [B.CRYSTAL_BLUE, 8], [B.CRYSTAL_PINK, 8], [I.MAGIC_MIRROR, 1]],
  haunted_mansion: [[I.BONE, 8], [B.CARVED_PUMPKIN, 4], [I.INVIS_CLOAK, 1], [B.SOUL_LANTERN, 4], [I.POTION_NIGHT_VISION, 2], [I.GOLD_INGOT, 6]],
};
// The items in the chest of this kind at x, y, z: [[id, count], ...] (always a diamond or two as well).
export const k5Loot = (kind, x, y, z) => [...LOOT[kind], [I.DIAMOND, 1 + Math.floor(roll(x, y, z, 1) * 3)]];

// ---------- where they go ----------
const finish = (kind, s, env) => {
  const d = DEFS[kind], f = frameOf(s, () => {}), w = (u, v, h) => { const [x, z] = f.world(u, v); return [x, s.y + h, z]; };
  const [lx, ly, lz] = w(...d.loc), id = `${kind}@${s.x},${s.z}`, critters = [];
  (d.pens || []).forEach(([animal, n, u0, u1, v0, v1, h0, h1], pi) => {
    const [xa, , za] = w(u0, v0, 0), [xb, , zb] = w(u1, v1, 0);
    const box = { x0: Math.min(xa, xb), x1: Math.max(xa, xb) + 1, z0: Math.min(za, zb), z1: Math.max(za, zb) + 1, y0: s.y + h0, y1: s.y + h1 };
    for (let k = 0; k < n; k++) {
      const fr = a => env.hash(s.x + pi * 31 + k, s.z + a, 777 + a);
      critters.push({ kind: animal, i: critters.length, box, water: h1 > h0 || animal === 'shark' || animal === 'jellyfish' || animal === 'octopus' || animal === 'seahorse',
        x: box.x0 + 0.5 + fr(1) * (box.x1 - box.x0 - 1), z: box.z0 + 0.5 + fr(2) * (box.z1 - box.z0 - 1), y: box.y0 + fr(3) * (box.y1 - box.y0) });
    }
  });
  return { kind, id, ...s, loc: { x: lx, y: ly, z: lz }, chests: [w(...d.chest)], critters };
};
const siteOf = (kind, env, x, z, dir) => {
  const d = DEFS[kind];
  if (d.site) { const s = d.site(env, x, z, dir); return s && finish(kind, s, env); }
  const y = flatSite(env, x, z, d.R, 3, kind === 'bunker' ? 24 : 28);
  return y < 0 ? null : finish(kind, { x, z, y, dir }, env);
};
const SALT = Object.fromEntries(K5_IDS.map((id, i) => [id, 2001 + i * 10]));

// env: { seed(), col(x, z) -> {h, biome}, hash(x, z, salt) -> 0..1, enabled() }
export function createK5(env) {
  const cache = new Map();
  function siteIn(kind, rx, rz) {
    const seed = env.seed(), k = `${kind}:${seed}:${rx},${rz}`;
    if (cache.has(k)) return cache.get(k);
    let found = null;
    if (env.hash(rx, rz, seed + SALT[kind]) < 0.9) {
      const order = Array.from({ length: GRID * GRID }, (_, i) => i).sort((a, b) => env.hash(a, rx * 7919 + rz, seed + 2000) - env.hash(b, rx * 7919 + rz, seed + 2000));
      const slot = order[K5_IDS.indexOf(kind)], edge = k5Reach(kind) + 4, room = SLOT - 2 * edge;
      const sx = rx * AREA + (slot % GRID) * SLOT + edge, sz = rz * AREA + Math.floor(slot / GRID) * SLOT + edge;
      for (let t = 0; t < TRIES && !found; t++) {
        const x = sx + Math.floor(env.hash(rx, rz, seed + SALT[kind] + 1 + t * 7) * room);
        const z = sz + Math.floor(env.hash(rx, rz, seed + SALT[kind] + 2 + t * 7) * room);
        found = siteOf(kind, env, x, z, Math.floor(env.hash(rx, rz, seed + SALT[kind] + 3 + t * 7) * 4));
      }
    }
    cache.set(k, found);
    return found;
  }
  function eachNear(kind, x0, z0, x1, z1, pad, fn) {
    for (let rz = Math.floor((z0 - pad) / AREA); rz <= Math.floor((z1 + pad) / AREA); rz++) {
      for (let rx = Math.floor((x0 - pad) / AREA); rx <= Math.floor((x1 + pad) / AREA); rx++) { const s = siteIn(kind, rx, rz); if (s) fn(s); }
    }
  }
  return {
    clear: () => cache.clear(),
    siteIn,
    find(kind, x, z) {
      if (!env.enabled()) return null;
      const rx0 = Math.floor(x / AREA), rz0 = Math.floor(z / AREA);
      let best = null, bd = Infinity;
      for (let ring = 0; ring <= 8 && !best; ring++) for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
        if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring) continue;
        const s = siteIn(kind, rx, rz), d = s ? Math.hypot(s.x - x, s.z - z) : Infinity;
        if (d < bd) { bd = d; best = s; }
      }
      return best;
    },
    chestAt(x, y, z) {
      if (!env.enabled()) return null;
      for (const kind of K5_IDS) {
        let hit = null;
        eachNear(kind, x, z, x, z, k5Reach(kind), s => { if (s.chests.some(c => c[0] === x && c[1] === y && c[2] === z)) hit = s; });
        if (hit) return { kind, site: hit };
      }
      return null;
    },
    // Sites with animal pens within r of x, z.
    pensNear(x, z, r) {
      const out = [];
      if (!env.enabled()) return out;
      for (const kind of K5_IDS) if (DEFS[kind].pens) eachNear(kind, x - r, z - r, x + r, z + r, 0, s => { if (Math.hypot(s.x - x, s.z - z) < r) out.push(s); });
      return out;
    },
    writeChunk(x0, z0, size, put) {
      if (!env.enabled()) return;
      for (const kind of K5_IDS) {
        const d = DEFS[kind];
        eachNear(kind, x0, z0, x0 + size, z0 + size, k5Reach(kind), s => {
          if (!d.noLevel) levelGround(s, put, env, d.R + 1, d.top);
          d.build(frameOf(s, put), s, env, put);
          const f = frameOf(s, put);
          f.at(...d.chest, B.LAIR_CHEST);
        });
      }
    },
  };
}

// Pen animals (the zoo and aquarium) wander slowly inside their box: no walls needed, they never leave it. c is an animal of animals.js.
export function penStep(c, dt) {
  const p = c.rec.pen, rnd = Math.random;
  c.wanderT -= dt;
  if (c.wanderT <= 0) {
    c.wanderT = 2 + rnd() * 4;
    const a = rnd() * 6.283, still = rnd() < 0.4;
    c.wx = still ? 0 : Math.cos(a); c.wz = still ? 0 : Math.sin(a); c.wy = still ? 0 : rnd() - 0.5;
  }
  const sp = c.def.speed * 0.4, m = c.half + 0.05, inX = (a, lo, hi) => (hi - lo < 2 * m ? (lo + hi) / 2 : Math.min(hi - m, Math.max(lo + m, a)));
  c.pos.x = inX(c.pos.x + c.wx * sp * dt, p.x0, p.x1); c.pos.z = inX(c.pos.z + c.wz * sp * dt, p.z0, p.z1);
  c.pos.y = p.water ? Math.min(p.y1, Math.max(p.y0, c.pos.y + c.wy * 0.5 * dt)) : p.y0;
  c.speedNow = Math.hypot(c.wx, c.wz) * sp;
  if (c.speedNow > 0.01) c.yaw = Math.atan2(c.wx, c.wz);
  c.vel.set(0, 0, 0);
}
export const K5_H = H;
