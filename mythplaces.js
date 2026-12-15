import { B } from './blocks.js';
import { rot } from './legends.js';

// Mythcraft places (ideas 221 to 240): seventeen rare structures, found by /locate like the Legends.
//   underwater_train  glass tunnel with rails under the sea, a station at each end   candy_castle   a castle of sweets
//   toy_land          giant toys on a play mat                                         lava_falls     a cave with lava waterfalls behind glass
//   dino_island       an island with a giant dinosaur you can walk into                tree_village   tree houses joined by bridges
//   pirate_airship    a flying ship under a balloon                                    ice_palace     an ice palace in the snow
//   desert_oasis      a pond, palm trees and tents                                     beanstalk      a vine to a cloud castle at the top
//   ninja_dojo        a dojo with a garden                                             wizard_school  a castle school with a library
//   space_station     in the Moon dimension's sky                                      dwarf_city     a city under a hill
//   volcano_lair      a volcano with a lair inside                                     rainbow_island a cloud island with a rainbow
//   hedge_maze        a garden maze with a chest in the middle
// Same pattern as legends.js: each kind has a region size and a chance, at most one site per region, the same every time
// for a seed, and only where the land suits it. Every place is walkable, with a themed loot chest, and never a trap.
// The three dimensions (Upside-down, Dream, Crystal) are in mythdims.js. No Three.js here, so Node tests can use it.

export const MYTH_IDS = ['underwater_train', 'candy_castle', 'toy_land', 'lava_falls', 'dino_island', 'tree_village', 'pirate_airship',
  'ice_palace', 'desert_oasis', 'beanstalk', 'ninja_dojo', 'wizard_school', 'space_station', 'dwarf_city', 'volcano_lair',
  'rainbow_island', 'hedge_maze'];
export const MYTH_NAMES = {
  underwater_train: 'Underwater Train', candy_castle: 'Candy Castle', toy_land: 'Toy Land', lava_falls: 'Lava Waterfall Caves',
  dino_island: 'Dinosaur Island', tree_village: 'Tree-house Village', pirate_airship: 'Pirate Airship', ice_palace: 'Ice Palace',
  desert_oasis: 'Desert Oasis', beanstalk: 'Giant Beanstalk', ninja_dojo: 'Ninja Dojo', wizard_school: 'Wizard School',
  space_station: 'Space Station', dwarf_city: 'Dwarf City', volcano_lair: 'Volcano Lair', rainbow_island: 'Rainbow Island',
  hedge_maze: 'Hedge Maze Garden',
};
// Words /locate understands for each place (besides the id itself).
export const MYTH_WORDS = {
  underwater_train: ['train', 'underwatertrain', 'subway'], candy_castle: ['candy', 'candycastle', 'sweets'], toy_land: ['toy', 'toys', 'toyland'],
  lava_falls: ['lava', 'lavafalls', 'lavacaves', 'lavawaterfall'], dino_island: ['dino', 'dinosaur', 'dinoisland'],
  tree_village: ['treehouse', 'treevillage', 'treehouses'], pirate_airship: ['airship', 'pirateairship'], ice_palace: ['ice', 'icepalace'],
  desert_oasis: ['oasis', 'desertoasis'], beanstalk: ['bean', 'giantbeanstalk', 'cloudcastle'], ninja_dojo: ['ninja', 'dojo'],
  wizard_school: ['wizard', 'school', 'wizardschool'], space_station: ['space', 'station', 'spacestation'], dwarf_city: ['dwarf', 'dwarves', 'dwarfcity'],
  volcano_lair: ['volcano', 'volcanolair'], rainbow_island: ['rainbow', 'rainbowisland'], hedge_maze: ['maze', 'hedge', 'hedgemaze', 'garden'],
};
// The place a /locate word means, or null.
export function mythId(word) {
  const w = String(word).replace(/[_-]/g, '');
  return MYTH_IDS.find(id => id.replace(/_/g, '') === w || MYTH_WORDS[id].includes(w)) || null;
}

const AIR = 0, SEA = 20;
const GRID = 5, SLOT = 160, AREA = GRID * SLOT, TRIES = 16;      // one 800 x 800 area has a 5 x 5 grid of slots, one for each place
const SPIRAL = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]];   // round a 3 x 3 stair, in walking order

// ---------- building helpers ----------
// A place's own frame: u runs along its direction, v across it, h is height above s.y.
function frameOf(s, put) {
  const at = (u, v, h, id) => { const [a, b] = rot(s.dir, u, v); put(s.x + a, s.y + h, s.z + b, id); };
  const box = (u0, u1, v0, v1, h0, h1, id) => {
    for (let h = h0; h <= h1; h++) for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) at(u, v, h, id);
  };
  // A room: walls round the edge (wall id), air inside, and a floor and a roof if given.
  const room = (u0, u1, v0, v1, h0, h1, wall, floor, roof) => {
    for (let h = h0; h <= h1; h++) for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) {
      const edge = u === u0 || u === u1 || v === v0 || v === v1;
      at(u, v, h, edge ? (typeof wall === 'function' ? wall(u, v, h) : wall) : AIR);
    }
    if (floor) box(u0, u1, v0, v1, h0 - 1, h0 - 1, floor);
    if (roof) box(u0, u1, v0, v1, h1 + 1, h1 + 1, roof);
  };
  const world = (u, v) => { const [a, b] = rot(s.dir, u, v); return [s.x + a, s.z + b]; };
  return { at, box, room, world };
}

// Flat dry ground: the middle's height, or -1 if any sampled point is too steep, wet, or too high.
function flatSite(env, x, z, R, tol, maxH = 33, minH = SEA + 2) {
  const h = env.col(x, z).h;
  if (h < minH || h > maxH) return -1;
  for (let a = -R; a <= R; a += 3) for (let b = -R; b <= R; b += 3) {
    const g = env.col(x + a, z + b).h;
    if (Math.abs(g - h) > tol || g < SEA + 1) return -1;
  }
  return h;
}

// Level the ground: a square (or circle) to height y, with `top` on the surface and `sub` under it, clear air above.
function levelGround(s, put, env, R, top, sub, round = false, clear = 16) {
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    if (round && Math.hypot(dx, dz) > R + 0.5) continue;
    const x = s.x + dx, z = s.z + dz, g = env.col(x, z).h;
    for (let y = g; y < s.y; y++) put(x, y, z, sub);
    if (typeof top === 'function') put(x, s.y, z, top(dx, dz)); else put(x, s.y, z, top);
    for (let y = s.y + 1; y <= s.y + clear && y < 47; y++) put(x, y, z, AIR);
  }
}

// A spiral stair round a 3 x 3 pillar, going from y0 (first step) up to y1 (last step, level with a deck). `toward` is the
// SPIRAL cell the last step is in. Carves the room round it up to 4 blocks above the top.
function spiralUp(put, cx, cz, y0, y1, toward, mat, pillar) {
  const top = y1 - y0, shift = ((toward - top) % 8 + 8) % 8;
  for (let n = 0; n <= top + 4; n++) {
    put(cx, y0 + n, cz, n <= top ? pillar : AIR);
    SPIRAL.forEach(([a, b], k) => put(cx + a, y0 + n, cz + b, n <= top && (n + shift) % 8 === k ? mat : AIR));
  }
}
// Is flat ground (within 1) under the 3 x 3 stair at x, z? Returns the ground height, or -1.
function stairGround(env, x, z, hf = (a, b) => env.col(a, b).h, minH = SEA + 1) {
  const g = hf(x, z);
  if (g < minH) return -1;
  for (const [a, b] of SPIRAL) if (Math.abs(hf(x + a, z + b) - g) > 1) return -1;
  return g;
}
// The SPIRAL cell for a direction in a place's own frame (so the last step lands next to the deck).
const cellToward = (dir, u, v) => { const [a, b] = rot(dir, u, v); return SPIRAL.findIndex(c => c[0] === a && c[1] === b); };
// A way down: the same spiral going down from the ground at x, z to a cavern floor at floorY, with a small hut over the top.
function shaftDown(put, env, cx, cz, floorY, hut) {
  const g = env.col(cx, cz).h;
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {          // level the hut's ground
    const gg = env.col(cx + dx, cz + dz).h;
    for (let y = gg + 1; y <= g + 5; y++) put(cx + dx, y, cz + dz, AIR);
    for (let y = gg; y < g; y++) put(cx + dx, y, cz + dz, B.COBBLE);
    put(cx + dx, g, cz + dz, B.COBBLE);
  }
  spiralUp(put, cx, cz, floorY + 1, g, 0, B.COBBLE, B.BASALT);
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
    for (let y = g + 1; y <= g + 3; y++) if (edge && !(dx === -2 && dz === 0 && y <= g + 2)) put(cx + dx, y, cz + dz, hut);
    put(cx + dx, g + 4, cz + dz, dx === 0 && dz === 0 ? B.GLOWSTONE : hut);
  }
  put(cx, g + 3, cz, AIR); put(cx, g + 4, cz, B.GLOWSTONE);
  return g;
}

const chestAt = (s, f, u, v, h) => { const [x, z] = f.world(u, v); return [x, s.y + h, z]; };
// Fill in the site's standard fields.
const finish = (s, f, loc, chest) => ({ ...s, loc: { x: f.world(loc[0], loc[1])[0], y: s.y + loc[2], z: f.world(loc[0], loc[1])[1] }, chests: [chestAt(s, f, ...chest)] });

// ---------- 221 underwater train ----------
// A tunnel along u (rails on the floor), a station room at each end and a scaffolding shaft up to a little kiosk above the waves.
const TRAIN_HALF = 17, TRAIN_END = 21, TRAIN_FLOOR = 10;
function trainSite(env, x, z, dir) {
  const s = { x, z, y: TRAIN_FLOOR, dir };
  const f = frameOf(s, () => {});
  for (let u = -TRAIN_END - 4; u <= TRAIN_END + 4; u += 3) for (const v of [-4, 0, 4]) {         // all sea (the sea is shallow: the tunnel sits in a trench)
    const [wx, wz] = f.world(u, v);
    if (env.col(wx, wz).h > SEA - 2) return null;
  }
  return finish(s, f, [-TRAIN_END, 0, SEA + 3 - TRAIN_FLOOR], [-TRAIN_END - 2, 2, 1]);
}
function buildTrain(s, put, env) {
  const f = frameOf(s, put);
  const railId = s.dir % 2 === 0 ? B.RAIL_EW : B.RAIL_NS;
  for (let u = -TRAIN_END - 4; u <= TRAIN_END + 4; u++) for (let v = -4; v <= 4; v++) {          // a water-filled trench round the tunnel
    const [wx, wz] = f.world(u, v);
    for (let y = env.col(wx, wz).h + 1; y < s.y; y++) put(wx, y, wz, B.STONE_BRICKS);          // stone legs where the sea is deeper
    for (let y = s.y + 1; y <= SEA; y++) put(wx, y, wz, B.WATER);
    f.at(u, v, 0, Math.abs(v) <= 2 ? B.STONE_BRICKS : B.SAND);
  }
  for (let u = -TRAIN_HALF; u <= TRAIN_HALF; u++) {                                           // the glass tunnel
    f.box(u, u, -1, 1, 1, 3, AIR);
    for (let h = 1; h <= 3; h++) { f.at(u, -2, h, B.GLASS); f.at(u, 2, h, B.GLASS); }
    f.box(u, u, -2, 2, 4, 4, u % 6 === 0 ? B.SEA_LANTERN : B.GLASS);
    f.at(u, 0, 1, railId);
  }
  for (const e of [-1, 1]) {                                                                  // a station at each end
    const c = e * TRAIN_END;
    f.room(Math.min(c - 4, c + 4), Math.max(c - 4, c + 4), -3, 3, 1, 4, (u, v, h) => (h === 2 || h === 3) && (u + v) % 2 === 0 ? B.GLASS : B.PRISM_BRICKS, B.STONE_BRICKS, B.GLASS);
    f.box(c - e * 4, c - e * 4, -1, 1, 1, 3, AIR);                                             // the way in from the tunnel
    for (let u = c - 3; u <= c + 3; u++) f.at(u, 0, 1, railId);
    f.at(c, -2, 3, B.SEA_LANTERN);
    for (let h = 1; h <= SEA + 3 - s.y; h++) {                                                // the shaft at v = 2: scaffolding inside glass
      f.at(c, 2, h, B.SCAFFOLDING);
      if (h > 5 && h < SEA + 2 - s.y + 1) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) f.at(c + a, 2 + b, h, B.GLASS);
    }
    // the kiosk above the waves
    f.box(c - 2, c + 2, -2, 2, SEA + 2 - s.y, SEA + 2 - s.y, B.STONE_BRICKS);
    f.at(c, 2, SEA + 2 - s.y, B.SCAFFOLDING);
    for (let h = SEA + 3 - s.y; h <= SEA + 6 - s.y; h++) for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) f.at(c + a, b, h, B.PRISM_BRICKS);
    f.box(c - 2, c + 2, -2, 2, SEA + 7 - s.y, SEA + 7 - s.y, B.GLASS);
    f.at(c, 0, SEA + 6 - s.y, B.SEA_LANTERN);
  }
  f.at(-TRAIN_END - 2, 2, 1, B.LAIR_CHEST);
}

// ---------- 222 candy castle ----------
function candySite(env, x, z) {
  const y = flatSite(env, x, z, 12, 3, 30);
  if (y < 0) return null;
  const s = { x, z, y, dir: 0 };
  return finish(s, frameOf(s, () => {}), [0, 0, 1], [-4, 0, 1]);
}
function buildCandy(s, put, env) {
  const f = frameOf(s, put);
  levelGround(s, put, env, 13, (dx, dz) => ((dx + dz) & 1 ? B.FROSTING : B.CANDY_STRIPE), B.DIRT);
  const wall = (u, v, h) => (h % 2 === 0 ? B.CHOCOLATE : B.FROSTING);
  f.room(-5, 5, -5, 5, 1, 7, wall, B.CHOCOLATE, B.LOLLIPOP_PINK);                              // the keep
  for (let u = -5; u <= 5; u += 2) for (const v of [-5, 5]) { f.at(u, v, 8, B.CANDY_STRIPE); f.at(v, u, 8, B.CANDY_STRIPE); }    // battlements
  f.box(5, 5, -1, 1, 1, 3, AIR);                                                                 // the gate
  for (const [u, v] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) {                                   // corner towers
    f.box(u - 1, u + 1, v - 1, v + 1, 1, 10, B.CANDY_STRIPE);
    f.box(u, u, v, v, 11, 12, B.LOLLIPOP_PINK); f.at(u, v, 13, B.LOLLIPOP_BLUE);
  }
  f.box(-1, 1, -1, 1, 8, 12, B.CANDY_STRIPE);                                                    // the high tower over the roof
  f.at(0, 0, 13, B.LOLLIPOP_BLUE);
  f.at(-4, -4, 6, B.GLOWSTONE); f.at(-4, 4, 6, B.GLOWSTONE); f.at(4, -4, 6, B.GLOWSTONE); f.at(4, 4, 6, B.GLOWSTONE);
  f.box(6, 12, -1, 1, 0, 0, B.CHOCOLATE);                                                        // a chocolate path out
  for (const v of [-3, 3]) for (let h = 1; h <= 2; h++) f.at(9, v, h, B.LOLLIPOP_BLUE);          // lollipop posts
  f.box(-5, -3, -1, 1, 1, 1, B.FROSTING); f.at(-4, 0, 1, B.LAIR_CHEST);                           // a frosting dais
}

// ---------- 223 toy land ----------
function toySite(env, x, z) {
  const y = flatSite(env, x, z, 13, 2, 30);
  if (y < 0) return null;
  const s = { x, z, y, dir: Math.floor(env.hash(x, z, env.seed() + 951) * 4) };
  return finish(s, frameOf(s, () => {}), [0, 4, 1], [-2, -2, 1]);
}
function buildToy(s, put, env) {
  const f = frameOf(s, put);
  const mat = [B.RED_BLOCK, B.BLUE_BLOCK, B.YELLOW_BLOCK];
  levelGround(s, put, env, 14, (dx, dz) => mat[(Math.floor((dx + 20) / 3) + Math.floor((dz + 20) / 3)) % 3], B.DIRT);       // the play mat
  f.room(-3, 3, -3, 3, 1, 5, (u, v, h) => ((Math.abs(u) === 3 && Math.abs(v) === 3) ? B.YELLOW_BLOCK : B.RED_BLOCK), 0, B.BLUE_BLOCK);   // the toy box
  f.box(0, 0, 0, 0, 5, 5, B.GLOWSTONE);
  f.box(3, 3, -1, 1, 1, 3, AIR);                                                                 // its door
  f.at(-2, -2, 1, B.LAIR_CHEST);
  f.box(-12, -10, -12, -10, 1, 3, B.BLUE_BLOCK); f.box(-12, -10, -8, -6, 1, 3, B.YELLOW_BLOCK);      // letter blocks, stacked
  f.box(-11, -10, -11, -10, 4, 5, B.RED_BLOCK); f.at(-11, -11, 6, B.CARVED_PUMPKIN);
  f.box(-12, -10, -4, -2, 1, 2, B.RED_BLOCK);
  // a giant teddy bear (chocolate) sitting at (8, 6)
  f.box(7, 11, 4, 8, 1, 5, B.CHOCOLATE);
  f.box(8, 10, 5, 7, 6, 8, B.CHOCOLATE); f.at(8, 5, 9, B.CHOCOLATE); f.at(10, 5, 9, B.CHOCOLATE);     // head and ears
  f.at(8, 5, 8, B.BLACK_BLOCK); f.at(8, 7, 8, B.BLACK_BLOCK); f.at(8, 6, 7, B.BLACK_BLOCK);          // eyes and nose
  f.box(6, 6, 3, 3, 3, 5, B.CHOCOLATE); f.box(6, 6, 9, 9, 3, 5, B.CHOCOLATE);                        // arms
  // a giant rainbow ball
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -2; dy <= 2; dy++) {
    if (dx * dx + dy * dy + dz * dz <= 5) f.at(7 + dx, -8 + dz, 3 + dy, (dx + dy + dz) & 1 ? B.CANDY_STRIPE : B.RAINBOW);
  }
}

// ---------- 224 lava waterfall caves ----------
const LAVA_FLOOR = 7, LAVA_R = 8;
function lavaSite(env, x, z) {
  const g = stairGround(env, x + 6, z);
  const h = env.col(x, z).h;
  if (g < SEA + 8 || h < SEA + 8 || g > 36) return null;
  const s = { x, z, y: LAVA_FLOOR, dir: 0 };
  return { ...s, loc: { x: x + 6, y: g + 1, z }, chests: [[x, LAVA_FLOOR + 2, z]] };
}
function buildLava(s, put, env) {
  const cx = s.x, cz = s.z, fy = LAVA_FLOOR;
  for (let dx = -LAVA_R - 2; dx <= LAVA_R + 2; dx++) for (let dz = -LAVA_R - 2; dz <= LAVA_R + 2; dz++) {
    const d = Math.hypot(dx, dz), x = cx + dx, z = cz + dz;
    if (d <= LAVA_R) {                                                                       // the cavern
      put(x, fy, z, (dx + dz) % 5 === 0 ? B.COBBLE : B.BASALT);
      for (let h = 1; h <= 8; h++) if (d <= LAVA_R - (h > 6 ? h - 6 : 0)) put(x, fy + h, z, AIR); else put(x, fy + h, z, B.BASALT);
      if (d < LAVA_R - 1 && Math.abs(dx) + Math.abs(dz) > 2 && (dx * 7 + dz * 3) % 11 === 0) put(x, fy + 8, z, B.STALACTITE);
    }
  }
  for (const [a, b] of [[-1, 0], [0, 1], [0, -1]]) {                                         // three lava falls in the walls, behind glass
    for (let t = -2; t <= 2; t++) {
      const gx = cx + a * 7 - b * t, gz = cz + b * 7 + a * t;
      for (let h = 1; h <= 8; h++) put(gx, fy + h, gz, B.GLASS);
      if (Math.abs(t) <= 1) for (let r = 8; r <= 10; r++) for (let h = 0; h <= 8; h++) put(cx + a * r - b * t, fy + h, cz + b * r + a * t, B.LAVA);
    }
  }
  for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(cx + dx, fy + 8, cz + dz, B.GLOWSTONE);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) put(cx + dx, fy + 1, cz + dz, B.OBSIDIAN);   // the pedestal
  put(cx, fy + 2, cz, B.LAIR_CHEST);
  shaftDown(put, env, cx + 6, cz, fy, B.COBBLE);
}

// ---------- 228 dinosaur island ----------
function dinoSite(env, x, z, dir) {
  if (env.col(x, z).h > SEA - 3) return null;
  let sea = 0, all = 0;
  for (let a = -16; a <= 16; a += 4) for (let b = -16; b <= 16; b += 4) {
    if (Math.hypot(a, b) > 16) continue;
    all++;
    if (env.col(x + a, z + b).h <= SEA - 2) sea++;
  }
  if (sea < all * 0.85) return null;
  const s = { x, z, y: SEA + 3, dir };
  return finish(s, frameOf(s, () => {}), [0, -4, 1], [-3, 0, 1]);
}
function buildDino(s, put, env) {
  const f = frameOf(s, put), top = s.y;
  for (let dx = -16; dx <= 16; dx++) for (let dz = -16; dz <= 16; dz++) {                   // the island: a grass plateau, then a slope down to the seabed
    const d = Math.hypot(dx, dz), x = s.x + dx, z = s.z + dz, g = env.col(x, z).h;
    const t = d <= 8 ? top : top - Math.ceil((d - 8) * 0.9);
    if (d > 16 || t <= g) continue;
    for (let y = g + 1; y < t; y++) put(x, y, z, B.SAND);
    put(x, t, z, t >= SEA + 2 ? B.GRASS : B.SAND);
    for (let y = t + 1; y <= top + 12; y++) put(x, y, z, AIR);
  }
  const M = B.MOSS;
  f.room(-5, 3, -2, 2, 1, 7, M, 0, 0);                                                      // the body, hollow, with a roof
  f.box(-5, 3, -2, 2, 6, 7, M);
  f.box(-4, 2, -1, 1, 1, 5, AIR);
  f.box(-1, 0, -2, -2, 1, 2, AIR);                                                           // a door in the side
  f.box(4, 5, -1, 1, 5, 8, M);                                                               // the neck
  f.box(5, 9, -2, 2, 6, 9, M); f.box(6, 9, -1, 1, 5, 5, M);                                   // the head and the jaw
  for (const v of [-2, 0, 2]) f.at(9, v, 5, B.CALCITE);                                       // teeth
  f.at(7, -2, 8, B.BLACK_BLOCK); f.at(7, 2, 8, B.BLACK_BLOCK);
  for (const v of [-3, 3]) { f.at(3, v, 4, M); f.at(4, v, 3, M); }                            // little arms
  for (let k = 0; k < 6; k++) f.box(-6 - k, -6 - k, k < 3 ? -1 : 0, k < 3 ? 1 : 0, 2, 4 - (k >> 1), M);      // the tail
  for (let u = -3; u <= 1; u += 2) { f.at(u, -2, 7, B.CALCITE); f.at(u, 2, 7, B.CALCITE); }    // back spikes
  f.at(-3, 0, 1, B.LAIR_CHEST);
  f.at(0, 0, 5, B.GLOWSTONE);
  f.box(-2, -1, 6, 7, 1, 1, B.HAY); f.at(-2, 6, 2, B.CALCITE); f.at(-1, 7, 2, B.CALCITE);     // a nest with eggs
  for (const [u, v] of [[6, -7], [-8, 6], [3, 8], [-9, -6]]) {                                  // palm trees
    for (let h = 1; h <= 5; h++) f.at(u, v, h, B.WOOD);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) f.at(u + a, v + b, 6, B.LEAVES);
    for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) f.at(u + a, v + b, 5, B.LEAVES);
  }
}

// ---------- 229 tree-house village ----------
const TREES = [[0, 0], [-10, 6], [9, -7]];
function treeSite(env, x, z) {
  const y = flatSite(env, x, z, 15, 3, 27);
  if (y < 0) return null;
  const s = { x, z, y, dir: Math.floor(env.hash(x, z, env.seed() + 952) * 4) };
  return finish(s, frameOf(s, () => {}), [3, 0, 1], [2, 2, 10]);
}
function buildTrees(s, put, env) {
  const f = frameOf(s, put);
  levelGround(s, put, env, 16, B.GRASS, B.DIRT, false, 22);
  TREES.forEach(([tu, tv], i) => {
    f.box(tu - 1, tu + 1, tv - 1, tv + 1, 1, 15, B.WOOD);                                    // a giant trunk
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (let dh = 0; dh <= 4; dh++) {
      if (dx * dx + dz * dz + dh * dh * 1.5 <= 17 && (Math.abs(dx) > 1 || Math.abs(dz) > 1 || dh > 1)) f.at(tu + dx, tv + dz, 13 + dh, B.LEAVES);   // the canopy
    }
    f.box(tu - 1, tu + 1, tv - 1, tv + 1, 13, 15, B.WOOD);
    f.box(tu - 4, tu + 4, tv - 4, tv + 4, 9, 9, B.PLANKS);                                   // a platform round the trunk
    for (let h = 1; h <= 10; h++) f.at(tu + 2, tv + 3 - (i === 0 ? 3 : 0), h, B.SCAFFOLDING);   // a rope ladder up
    f.at(tu + 2, tv + 3 - (i === 0 ? 3 : 0), 9, B.SCAFFOLDING);
    const lv = tv + 3 - (i === 0 ? 3 : 0);
    if (i === 0) {
      f.room(tu - 3, tu + 3, tv - 3, tv + 3, 10, 12, (u, v, h) => (h === 11 && (u + v) % 2 === 0 ? B.GLASS : B.PLANKS), 0, B.PLANKS);   // the big house round the trunk
      f.box(tu - 1, tu + 1, tv - 1, tv + 1, 10, 12, B.WOOD);
      f.box(tu + 3, tu + 3, tv - 1, tv + 1, 10, 11, AIR);
      f.at(tu + 2, tv + 2, 10, B.LAIR_CHEST);
      f.at(tu + 2, tv - 2, 11, B.GLOWSTONE);
      f.box(tu - 4, tu + 4, tv - 4, tv + 4, 14, 14, B.PLANKS);
      f.box(tu - 1, tu + 1, tv - 1, tv + 1, 14, 15, B.WOOD);
    } else {
      f.room(tu - 2, tu + 2, tv - 2, tv + 2, 10, 12, B.PLANKS, 0, B.PLANKS);                // a small house
      f.box(tu - 1, tu + 1, tv - 1, tv + 1, 10, 12, B.WOOD);
      f.box(tu - 2, tu - 2, tv, tv, 10, 11, AIR);
    }
    if (i === 0) f.at(tu + 2, lv, 10, B.SCAFFOLDING);
  });
  const bridge = (a, b) => {                                                                // a plank bridge between two platforms at height 9
    const [au, av] = TREES[a], [bu, bv] = TREES[b], n = Math.max(Math.abs(bu - au), Math.abs(bv - av));
    for (let k = 0; k <= n; k++) {
      const u = Math.round(au + (bu - au) * k / n), v = Math.round(av + (bv - av) * k / n);
      if (TREES.some(([tu, tv]) => Math.max(Math.abs(u - tu), Math.abs(v - tv)) <= 5)) continue;      // the platforms are already there
      f.box(u - 1, u, v, v + 1, 9, 9, B.PLANKS);
      f.box(u - 1, u, v, v + 1, 10, 13, AIR);
    }
  };
  bridge(0, 1); bridge(0, 2);
}

// ---------- 230 pirate airship ----------
const SHIP_Y = 34, SHIP_TOWER = [0, 6];
function airshipSite(env, x, z, dir) {
  const s = { x, z, y: SHIP_Y, dir }, f = frameOf(s, () => {});
  for (let u = -9; u <= 10; u += 3) for (let v = -6; v <= 6; v += 3) { const [wx, wz] = f.world(u, v); if (env.col(wx, wz).h > 27) return null; }
  const [tx, tz] = f.world(...SHIP_TOWER);
  if (stairGround(env, tx, tz) < 0) return null;
  return finish(s, f, [0, 0, 1], [-6, 0, 1]);
}
function buildAirship(s, put, env) {
  const f = frameOf(s, put);
  const half = u => (u <= 4 ? 2 : u <= 6 ? 1 : 0);
  for (let u = -8; u <= 8; u++) {
    const hw = half(u);
    for (let v = -hw; v <= hw; v++) {
      f.at(u, v, -2, B.DARK_PLANKS);
      if (Math.abs(v) === hw || u === -8) f.at(u, v, -1, B.DARK_PLANKS);
      f.at(u, v, 0, B.DARK_PLANKS);
      for (let h = 1; h <= 4; h++) f.at(u, v, h, AIR);
      if (Math.abs(v) === hw && hw > 0) f.at(u, v, 1, B.PLANKS);
    }
  }
  f.at(4, 2, 1, B.SHIP_CANNON); f.at(4, -2, 1, B.SHIP_CANNON); f.at(0, 2, 1, B.SHIP_CANNON); f.at(0, -2, 1, B.SHIP_CANNON);
  f.room(-8, -4, -2, 2, 1, 3, B.DARK_PLANKS, 0, B.DARK_PLANKS);                              // the captain's cabin
  f.box(-4, -4, 0, 0, 1, 2, AIR);
  f.at(-6, 0, 1, B.LAIR_CHEST); f.at(-7, 1, 1, B.GOLD_BLOCK); f.at(-7, -1, 1, B.GOLD_BLOCK); f.at(-6, 0, 3, B.SOUL_LANTERN);
  for (const [u, v] of [[-2, -2], [-2, 2], [3, -2], [3, 2]]) for (let h = 2; h <= 6; h++) if (!(Math.abs(v) === 2 && h < 2)) f.at(u, v, h, B.WOOD);   // ropes up to the balloon
  for (let dx = -6; dx <= 6; dx++) for (let dz = -4; dz <= 4; dz++) for (let dy = -4; dy <= 4; dy++) {   // the balloon, a hollow shell
    const q = (dx / 6) ** 2 + (dz / 4) ** 2 + (dy / 4) ** 2;
    if (q <= 1 && q > 0.62) f.at(-1 + dx, dz, 9 + dy, Math.abs(dz) % 2 === 0 ? B.RED_BLOCK : B.WOOL);
  }
  f.at(8, 0, 1, B.RED_BLOCK);                                                                // a flag
  const [tx, tz] = f.world(...SHIP_TOWER), g = env.col(tx, tz).h;
  spiralUp(put, tx, tz, g + 1, s.y, cellToward(s.dir, 0, -1), B.PLANKS, B.WOOD);
  f.box(SHIP_TOWER[0], SHIP_TOWER[0], 3, 4, 0, 0, B.PLANKS);                                 // a gangway to the deck
}

// ---------- 231 ice palace ----------
function iceSite(env, x, z, dir) {
  const c = env.col(x, z);
  if (c.biome !== env.biome.SNOW && c.biome !== env.biome.ICE_SPIKES) return null;
  const y = flatSite(env, x, z, 12, 3, 28);
  if (y < 0) return null;
  const s = { x, z, y, dir };
  return finish(s, frameOf(s, () => {}), [8, 0, 1], [-4, 0, 2]);
}
function buildIcePalace(s, put, env) {
  const f = frameOf(s, put);
  levelGround(s, put, env, 13, B.SNOW, B.DIRT);
  f.room(-6, 6, -5, 5, 1, 9, (u, v, h) => ((u + v + h) % 3 === 0 && h > 1 && h < 8 ? B.ICE : B.PACKED_ICE), B.ICE, B.PACKED_ICE);
  f.box(6, 6, -1, 1, 1, 4, AIR);                                                             // the great gate
  f.box(7, 9, -1, 1, 0, 0, B.PACKED_ICE);                                                    // steps
  for (const [u, v] of [[-7, -6], [7, -6], [-7, 6], [7, 6]]) {                               // four spires
    f.box(u - 1, u + 1, v - 1, v + 1, 1, 11, B.PACKED_ICE);
    f.box(u, u, v, v, 12, 16, B.ICE);
  }
  f.box(-1, 1, -1, 1, 10, 14, B.PACKED_ICE); f.box(0, 0, 0, 0, 15, 17, B.ICE);                // the tall tower over the hall
  f.box(-5, -3, -2, 2, 1, 1, B.PACKED_ICE);                                                  // the throne's dais
  f.at(-5, 0, 2, B.ICE); f.at(-5, 0, 3, B.ICE); f.at(-4, 0, 2, B.LAIR_CHEST);
  f.at(0, -4, 7, B.SEA_LANTERN); f.at(0, 4, 7, B.SEA_LANTERN); f.at(-4, 0, 8, B.SEA_LANTERN); f.at(4, 0, 8, B.SEA_LANTERN);
}

// ---------- 232 desert oasis ----------
function oasisSite(env, x, z) {
  const c = env.col(x, z);
  if (c.biome !== env.biome.DESERT) return null;
  const y = flatSite(env, x, z, 10, 2, 30);
  if (y < 0) return null;
  const s = { x, z, y, dir: Math.floor(env.hash(x, z, env.seed() + 953) * 4) };
  return finish(s, frameOf(s, () => {}), [0, -5, 1], [-7, 5, 1]);
}
function buildOasis(s, put, env) {
  const f = frameOf(s, put);
  levelGround(s, put, env, 11, B.SAND, B.SANDSTONE, true, 12);
  for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) {
    const d = Math.hypot(u, v);
    if (d <= 3) { f.at(u, v, 0, B.WATER); f.at(u, v, -1, B.WATER); f.at(u, v, -2, B.SANDSTONE); }
    else if (d <= 4.6) f.at(u, v, 0, B.GRASS);
  }
  for (const [u, v] of [[4, 4], [-4, 4], [4, -4], [-4, -4], [0, 6]]) {                       // palm trees
    for (let h = 1; h <= 5; h++) f.at(u, v, h, B.WOOD);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) f.at(u + a, v + b, 6, B.LEAVES);
    for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) f.at(u + a, v + b, 5, B.LEAVES);
  }
  const tent = (u, v) => {
    f.room(u - 2, u + 2, v - 2, v + 2, 1, 2, B.WOOL, 0, B.WOOL);
    f.box(u, u, v - 2, v - 2, 1, 2, AIR);
    f.box(u - 1, u + 1, v - 1, v + 1, 4, 4, B.RED_BLOCK);
  };
  tent(-7, 5); tent(7, 5);
  f.at(-7, 5, 1, B.LAIR_CHEST); f.at(-8, 4, 1, B.GOLD_BLOCK);
  f.at(7, 5, 1, B.BARREL);
  f.at(7, -6, 1, B.CACTUS); f.at(-6, -7, 1, B.CACTUS);
}

// ---------- 233 giant beanstalk ----------
const BEAN_TOP = 37;
function beanSite(env, x, z) {
  const y = flatSite(env, x, z, 3, 2, 29);
  if (y < 0) return null;
  const s = { x, z, y, dir: Math.floor(env.hash(x, z, env.seed() + 954) * 4) };
  const f = frameOf(s, () => {});
  return { ...s, loc: { x: f.world(4, 0)[0], y: y + 1, z: f.world(4, 0)[1] }, chests: [chestAt(s, f, 12, 0, BEAN_TOP - y + 1)] };
}
function buildBean(s, put, env) {
  const f = frameOf(s, put), top = BEAN_TOP - s.y;                                            // heights are relative to the ground
  levelGround(s, put, env, 4, B.GRASS, B.DIRT, false, 6);
  for (let dx = -16; dx <= 16; dx++) for (let dz = -16; dz <= 16; dz++) {                     // the cloud island
    const d = Math.hypot(dx, dz);
    if (d > 16) continue;
    const [wx, wz] = f.world(dx, dz);
    for (let k = 0; k <= 3; k++) if (d <= 16 - k * 3) put(wx, BEAN_TOP - k, wz, B.CLOUD);
    for (let y = BEAN_TOP + 1; y <= 46; y++) put(wx, y, wz, AIR);
  }
  for (let h = 1; h <= top + 2; h++) f.box(-1, 1, -1, 1, h, h, B.BEAN_STALK);                 // the stalk (over the island, too)
  for (const [u, v] of [[-2, -2], [2, -2], [-2, 2], [2, 2], [-2, 0], [0, -2], [0, 2]]) { f.at(u, v, 1, B.BEAN_STALK); f.at(u, v, 2, B.BEAN_STALK); }    // roots
  for (let h = 3; h <= top - 4; h += 3) { f.at(-2, 0, h, B.LEAVES); f.at(0, 2, h + 1, B.LEAVES); f.at(0, -2, h + 2, B.LEAVES); }
  for (let h = 1; h <= top + 1; h++) f.at(2, 0, h, B.BEAN_VINE);                              // the vine you climb, right up to the top
  f.room(6, 14, -5, 5, top + 1, top + 6, (u, v, h) => (h === top + 3 && (u + v) % 2 === 0 ? B.GLASS : B.MARBLE), B.GOLD_BLOCK, B.MARBLE);   // the giant's castle
  f.box(6, 6, -1, 1, top + 1, top + 4, AIR);                                                  // its door, facing the stalk
  for (let u = 6; u <= 14; u += 2) for (const v of [-5, 5]) f.at(u, v, top + 8, B.GOLD_BLOCK);
  for (const [u, v] of [[6, -5], [14, -5], [6, 5], [14, 5]]) f.box(u, u, v, v, top + 7, top + 9, B.CLOUD);
  f.at(12, 0, top + 1, B.LAIR_CHEST); f.at(13, 1, top + 1, B.GOLD_BLOCK); f.at(13, -1, top + 1, B.GOLD_BLOCK);
  f.at(10, 0, top + 5, B.GLOWSTONE);
}

// ---------- 234 ninja dojo ----------
function dojoSite(env, x, z, dir) {
  const y = flatSite(env, x, z, 11, 2, 30);
  if (y < 0) return null;
  const s = { x, z, y, dir };
  return finish(s, frameOf(s, () => {}), [10, 0, 1], [-5, 0, 1]);
}
function buildDojo(s, put, env) {
  const f = frameOf(s, put);
  levelGround(s, put, env, 12, (dx, dz) => ((dx + dz) % 4 === 0 ? B.COBBLE : B.GRAVEL), B.DIRT);
  f.room(-6, 6, -4, 4, 1, 3, (u, v, h) => ((Math.abs(u) % 3 === 0 && Math.abs(v) % 4 === 0) || (u % 6 === 0 && h < 4 && Math.abs(v) === 4) ? B.DARK_LOG : B.WOOL), B.PLANKS, 0);
  f.box(6, 6, -1, 1, 1, 3, AIR);
  f.box(-7, 7, -5, 5, 4, 4, B.DARK_PLANKS); f.box(-5, 5, -3, 3, 5, 5, B.DARK_PLANKS);       // a three-step roof
  f.box(-3, 3, -1, 1, 6, 6, B.RED_BLOCK);
  for (const [u, v] of [[-4, 0], [4, 0]]) f.at(u, v, 3, B.GLOWSTONE);
  f.at(-5, 0, 1, B.LAIR_CHEST); f.at(-5, 2, 1, B.CRAFTING); f.at(-5, -2, 1, B.BOOKSHELF);
  for (const v of [-2, 2]) { f.at(10, v, 1, B.DARK_LOG); f.at(10, v, 2, B.DARK_LOG); f.at(10, v, 3, B.DARK_LOG); }   // the torii gate
  f.box(10, 10, -3, 3, 4, 4, B.RED_BLOCK); f.box(10, 10, -2, 2, 3, 3, B.RED_BLOCK); f.box(10, 10, -1, 1, 3, 3, AIR);
  f.at(10, -2, 3, B.RED_BLOCK); f.at(10, 2, 3, B.RED_BLOCK);
  f.box(7, 10, 0, 0, 0, 0, B.STONE_BRICKS);                                                  // a path
  for (const [u, v] of [[3, 8], [-1, 8], [-5, 8]]) { f.at(u, v, 1, B.DARK_LOG); f.at(u, v, 2, B.HAY); f.at(u, v, 3, B.CARVED_PUMPKIN); }   // training dummies
  for (const [u, v] of [[7, -6], [7, 6], [-7, -6], [-7, 6]]) { f.at(u, v, 1, B.COBBLE); f.at(u, v, 2, B.GLOWSTONE); }
}

// ---------- 235 wizard school ----------
function wizardSite(env, x, z, dir) {
  const y = flatSite(env, x, z, 13, 3, 28);
  if (y < 0) return null;
  const s = { x, z, y, dir };
  return finish(s, frameOf(s, () => {}), [10, 0, 1], [-5, 3, 1]);
}
function buildWizard(s, put, env) {
  const f = frameOf(s, put);
  levelGround(s, put, env, 14, B.GRASS, B.DIRT);
  f.room(-7, 7, -5, 5, 1, 8, (u, v, h) => (h >= 3 && h <= 5 && (u + 7) % 4 === 2 ? B.GLASS : (u + v + h) % 7 === 0 ? B.MOSSY_BRICKS : B.STONE_BRICKS), B.MARBLE, 0);
  for (let k = 0; k <= 5; k++) f.box(-8, 8, -5 + k, 5 - k, 9 + k, 9 + k, B.PURPLE_ROOF);     // a pitched roof
  f.box(7, 7, -1, 1, 1, 3, AIR);                                                             // the great door
  for (const v of [-4, 4]) for (let u = -6; u <= 6; u += 2) f.box(u, u, v, v, 1, 3, B.BOOKSHELF);          // the library
  f.at(-5, 0, 1, B.ENCHANTING_TABLE); f.at(-5, -2, 1, B.BREWING_STAND); f.at(-5, 3, 1, B.LAIR_CHEST);
  f.at(0, 0, 8, B.GLOWSTONE); f.at(-3, 0, 7, B.GLOWSTONE); f.at(3, 0, 7, B.GLOWSTONE);
  for (const [u, v] of [[-8, -6], [-8, 6], [8, -6], [8, 6]]) {                               // four towers with pointed roofs
    f.box(u - 1, u + 1, v - 1, v + 1, 1, 13, B.STONE_BRICKS);
    f.box(u - 1, u + 1, v - 1, v + 1, 14, 14, B.PURPLE_ROOF);
    f.box(u, u, v, v, 15, 17, B.PURPLE_ROOF);
    f.at(u + (u > 0 ? -2 : 2), v, 5, B.GLOWSTONE);
  }
  f.box(8, 13, -1, 1, 0, 0, B.MARBLE);
}

// ---------- 236 space station (in the Moon's sky) ----------
const STATION_Y = 36;
function stationSite(env, x, z, dir) {
  const s = { x, z, y: STATION_Y, dir }, f = frameOf(s, () => {});
  for (let u = -10; u <= 10; u += 5) for (let v = -10; v <= 10; v += 5) { const [wx, wz] = f.world(u, v); if (env.moonH(wx, wz) > 33) return null; }
  const [tx, tz] = f.world(12, 0);
  if (stairGround(env, tx, tz, env.moonH, 6) < 0 || env.moonH(tx, tz) > 31) return null;
  return finish(s, f, [0, 0, 1], [-2, 2, 1]);
}
function buildStation(s, put, env) {
  const f = frameOf(s, put);
  for (let u = -10; u <= 10; u++) for (let v = -10; v <= 10; v++) {
    const d = Math.hypot(u, v);
    if (d > 10) continue;
    f.at(u, v, 0, d > 8.5 ? B.IRON_BLOCK : B.MOON_PANEL);
    for (let k = 1; k <= Math.min(3, Math.floor((10 - d) / 2)); k++) f.at(u, v, -k, B.MOON_PANEL);
    for (let h = 1; h <= 10; h++) f.at(u, v, h, AIR);
  }
  f.room(-4, 4, -4, 4, 1, 5, (u, v, h) => (h >= 2 && h <= 3 && (u + v) % 2 === 0 ? B.GLASS : B.MOON_PANEL), 0, B.GLASS);      // the hub with a glass roof
  f.box(4, 4, -1, 1, 1, 3, AIR);
  for (const e of [-1, 1]) { f.at(0, e * 10, 3, B.MOON_PANEL); f.at(0, e * 11, 3, B.MOON_PANEL); }   // arms for the solar wings
  for (const e of [-1, 1]) for (let a = -2; a <= 2; a++) for (let k = 11; k <= 17; k++) f.at(a, e * k, 3, B.BLUE_BLOCK);
  for (let h = 6; h <= 9; h++) f.at(0, 0, h, B.IRON_BLOCK);                                    // the antenna
  f.at(0, 0, 10, B.GLOWSTONE);
  f.at(-2, 2, 1, B.LAIR_CHEST); f.at(-2, -2, 1, B.CRAFTING); f.at(2, 2, 1, B.BOOKSHELF); f.at(0, 0, 4, B.GLOWSTONE);
  for (const [u, v] of [[6, 6], [-6, 6], [6, -6], [-6, -6]]) { f.box(u, u, v, v, 1, 2, B.IRON_BLOCK); f.at(u, v, 3, B.GLOWSTONE); }   // landing lights
  const [tx, tz] = f.world(12, 0);
  const g = env.moonH(tx, tz);
  spiralUp(put, tx, tz, g + 1, s.y, cellToward(s.dir, -1, 0), B.MOON_PANEL, B.IRON_BLOCK);
  f.box(11, 11, 0, 0, 0, 0, B.MOON_PANEL);
}

// ---------- 237 dwarf city (under a hill) ----------
const DWARF_FLOOR = 6;
function dwarfSite(env, x, z, dir) {
  const g = stairGround(env, x + 9, z);
  if (g < SEA + 6 || env.col(x, z).h < SEA + 6 || g > 36) return null;
  return { x, z, y: DWARF_FLOOR, dir: 0, loc: { x: x + 9, y: g + 1, z }, chests: [[x - 9, DWARF_FLOOR + 1, z]] };
}
function buildDwarf(s, put, env) {
  const cx = s.x, cz = s.z, fy = DWARF_FLOOR, P = (u, v, h, id) => put(cx + u, fy + h, cz + v, id);
  for (let u = -12; u <= 12; u++) for (let v = -9; v <= 9; v++) {                              // the great hall
    P(u, v, 0, (u + v) % 6 === 0 ? B.COBBLE : B.STONE_BRICKS);
    for (let h = 1; h <= 8; h++) P(u, v, h, AIR);
    P(u, v, 9, B.STONE);
  }
  for (let u = -12; u <= 12; u += 6) for (const v of [-9, -3, 3, 9]) {                         // pillars and lamps
    for (let h = 1; h <= 8; h++) P(u, v, h, B.STONE_BRICKS);
    P(u + 1, v, 3, B.GLOWSTONE);
  }
  const house = (u, v) => {
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let h = 1; h <= 4; h++) {
      const edge = Math.abs(a) === 2 || Math.abs(b) === 2;
      P(u + a, v + b, h, h === 4 ? B.COBBLE : edge ? (h === 2 && (a + b) % 2 === 0 ? B.GLASS : B.STONE_BRICKS) : AIR);
    }
    P(u, v - 2, 1, AIR); P(u, v - 2, 2, AIR); P(u, v, 1, B.FURNACE); P(u - 1, v + 1, 1, B.BED);
    P(u, v, 3, B.GLOWSTONE);
  };
  house(-4, 6); house(5, 6); house(5, -6);
  for (const [u, v] of [[0, -2], [1, -2]]) P(u, v, 1, B.FURNACE_LIT);                          // the forge
  P(-1, -2, 1, B.IRON_BLOCK); P(2, -2, 1, B.IRON_BLOCK); P(0, -3, 1, B.GOLD_BLOCK); P(1, -3, 1, B.IRON_BLOCK);
  for (let u = -11; u <= -8; u++) for (let v = -2; v <= 2; v++) P(u, v, 0, B.GOLD_BLOCK);       // the treasury
  P(-9, 0, 1, B.LAIR_CHEST); P(-11, 2, 1, B.GOLD_BLOCK); P(-11, -2, 1, B.GOLD_BLOCK); P(-8, 2, 1, B.DIAMOND); P(-8, -2, 1, B.DIAMOND);
  shaftDown(put, env, cx + 9, cz, fy, B.STONE_BRICKS);
}

// ---------- 238 volcano lair ----------
const VOLC_R = 14;
const volcTop = d => 11 - Math.ceil(d * 0.8);
function volcanoSite(env, x, z, dir) {
  const y = flatSite(env, x, z, VOLC_R - 2, 3, 24);
  if (y < 0) return null;
  const s = { x, z, y, dir };
  return finish(s, frameOf(s, () => {}), [VOLC_R, 0, 1], [-3, 2, 1]);
}
function buildVolcano(s, put, env) {
  const f = frameOf(s, put);
  for (let dx = -VOLC_R - 1; dx <= VOLC_R + 1; dx++) for (let dz = -VOLC_R - 1; dz <= VOLC_R + 1; dz++) {
    const d = Math.hypot(dx, dz), x = s.x + dx, z = s.z + dz, g = env.col(x, z).h;
    for (let y = g; y < s.y; y++) put(x, y, z, B.BASALT);
    for (let y = s.y; y <= s.y + 16; y++) put(x, y, z, AIR);
    put(x, s.y, z, d <= VOLC_R ? B.BASALT : B.GRAVEL);
    if (d > VOLC_R) continue;
    for (let h = 1; h <= Math.max(0, volcTop(d)); h++) put(x, s.y + h, z, h > 6 && h % 3 === 0 && d > 5 ? B.OBSIDIAN : B.BASALT);
  }
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {                         // the crater: lava inside a tall obsidian rim
    const d = Math.hypot(dx, dz);
    if (d <= 2.6) { for (let h = 7; h <= 9; h++) put(s.x + dx, s.y + h, s.z + dz, B.LAVA); for (let h = 10; h <= 12; h++) put(s.x + dx, s.y + h, s.z + dz, AIR); }
    else if (d <= 3.6) for (let h = 7; h <= 12; h++) put(s.x + dx, s.y + h, s.z + dz, B.OBSIDIAN);
  }
  f.room(-4, 4, -4, 4, 1, 4, B.OBSIDIAN, B.OBSIDIAN, B.OBSIDIAN);                              // the lair inside
  f.box(4, VOLC_R + 1, -1, 1, 1, 3, AIR);                                                    // the way in
  f.box(4, VOLC_R + 1, -1, 1, 0, 0, B.OBSIDIAN);
  for (const [u, v] of [[-3, -3], [-3, 3], [3, -3], [3, 3]]) f.at(u, v, 4, B.GLOWSTONE);
  f.box(-3, -2, -1, 1, 1, 1, B.OBSIDIAN); f.at(-3, 0, 2, B.GOLD_BLOCK); f.at(-3, 0, 3, B.OBSIDIAN);   // a throne
  f.at(-3, 2, 1, B.LAIR_CHEST); f.at(-3, -2, 1, B.RED_BLOCK); f.at(0, 3, 1, B.GOLD_BLOCK);
}

// ---------- 239 rainbow island ----------
const RAIN_Y = 34, RAIN_R = 11;
function rainbowSite(env, x, z, dir) {
  const s = { x, z, y: RAIN_Y, dir }, f = frameOf(s, () => {});
  for (let u = -RAIN_R; u <= RAIN_R + 3; u += 4) for (let v = -RAIN_R; v <= RAIN_R; v += 4) { const [wx, wz] = f.world(u, v); if (env.col(wx, wz).h > 27) return null; }
  const [tx, tz] = f.world(RAIN_R + 2, 0);
  if (stairGround(env, tx, tz) < 0) return null;
  return finish(s, f, [0, 0, 1], [0, 9, 1]);
}
function buildRainbow(s, put, env) {
  const f = frameOf(s, put);
  for (let u = -RAIN_R; u <= RAIN_R; u++) for (let v = -RAIN_R; v <= RAIN_R; v++) {
    const d = Math.hypot(u, v);
    if (d > RAIN_R) continue;
    f.at(u, v, 0, B.GRASS);
    for (let k = 1; k <= 4; k++) if (d <= RAIN_R - k * 2) f.at(u, v, -k, B.CLOUD);
    for (let h = 1; h <= 13; h++) f.at(u, v, h, AIR);
    if (d > 3 && d < RAIN_R - 1 && (u * 5 + v * 3) % 7 === 0) f.at(u, v, 1, (u + v) & 1 ? B.FLOWER_PINK : B.FLOWER_YELLOW);
  }
  for (let a = 0; a <= 180; a += 3) for (const r of [7, 8, 9]) {                               // the rainbow arch across the island
    const v = Math.round(r * Math.cos(a * Math.PI / 180)), h = Math.round(r * Math.sin(a * Math.PI / 180));
    if (h >= 1) f.at(0, v, h, B.RAINBOW);
  }
  f.at(0, 9, 1, B.LAIR_CHEST); f.at(1, 9, 2, B.GOLD_BLOCK); f.at(-1, 9, 2, B.GOLD_BLOCK);      // the pot of gold
  f.at(0, -8, 1, B.GOLD_BLOCK);
  for (const [u, v] of [[5, 4], [-5, -4], [4, -5]]) {                                        // little cloud trees
    for (let h = 1; h <= 3; h++) f.at(u, v, h, B.WOOL);
    f.box(u - 1, u + 1, v - 1, v + 1, 4, 5, B.LOLLIPOP_PINK);
  }
  const [tx, tz] = f.world(RAIN_R + 2, 0), g = env.col(tx, tz).h;
  spiralUp(put, tx, tz, g + 1, s.y, cellToward(s.dir, -1, 0), B.CLOUD, B.MARBLE);
  f.box(RAIN_R + 1, RAIN_R + 1, 0, 0, 0, 0, B.CLOUD);
}

// ---------- 240 hedge maze garden ----------
const MAZE_CELLS = 9;
function makeMaze(seed) {                                                                    // a perfect maze: open[a][b] is a grid of 19 x 19
  let t = seed >>> 0;
  const rnd = () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), t | 1); r ^= r + Math.imul(r ^ (r >>> 7), r | 61); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  const n = MAZE_CELLS * 2 + 1, open = Array.from({ length: n }, () => Array(n).fill(false));
  const stack = [[1, 1]];
  open[1][1] = true;
  while (stack.length) {
    const [a, b] = stack[stack.length - 1];
    const next = [[a + 2, b], [a - 2, b], [a, b + 2], [a, b - 2]].filter(([c, d]) => c > 0 && d > 0 && c < n - 1 && d < n - 1 && !open[c][d]);
    if (!next.length) { stack.pop(); continue; }
    const [c, d] = next[Math.floor(rnd() * next.length)];
    open[c][d] = true; open[(a + c) / 2][(b + d) / 2] = true;
    stack.push([c, d]);
  }
  open[0][MAZE_CELLS] = true;                                                                // the entrance
  return open;
}
function mazeSite(env, x, z, dir) {
  const y = flatSite(env, x, z, 10, 2, 30);
  if (y < 0) return null;
  const s = { x, z, y, dir, seed: Math.floor(env.hash(x, z, env.seed() + 955) * 1e9) };
  return finish(s, frameOf(s, () => {}), [-11, 0, 1], [0, 0, 1]);
}
function buildMaze(s, put, env) {
  const f = frameOf(s, put), open = makeMaze(s.seed), n = MAZE_CELLS * 2 + 1, c = MAZE_CELLS;
  levelGround(s, put, env, 12, (dx, dz) => ((dx + dz) & 1 ? B.GRASS : B.MOSS), B.DIRT, false, 6);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (open[a][b]) continue;
    for (let h = 1; h <= 3; h++) f.at(a - c, b - c, h, B.LEAVES);
  }
  f.box(-1, 1, -1, 1, 1, 3, AIR);                                                            // the middle is a little garden
  f.box(-1, 1, -1, 1, 0, 0, B.PATH);
  f.at(0, 0, 1, B.LAIR_CHEST);
  f.at(-1, -1, 1, B.FLOWER_PINK); f.at(1, 1, 1, B.FLOWER_YELLOW); f.at(1, -1, 1, B.FLOWER_PINK); f.at(-1, 1, 1, B.FLOWER_YELLOW);
  f.at(-c - 1, 0, 0, B.PATH);
  f.at(-c - 1, -1, 1, B.GLOWSTONE); f.at(-c - 1, 1, 1, B.GLOWSTONE);
}

// ---------- where they go ----------
const DEFS = {
  underwater_train: { dim: 'overworld', chance: 0.9, salt: 1001, reach: 30, site: trainSite, build: buildTrain },
  candy_castle: { dim: 'overworld', chance: 0.9, salt: 1011, reach: 16, site: candySite, build: buildCandy },
  toy_land: { dim: 'overworld', chance: 0.9, salt: 1021, reach: 17, site: toySite, build: buildToy },
  lava_falls: { dim: 'overworld', chance: 0.9, salt: 1031, reach: 20, site: lavaSite, build: buildLava },
  dino_island: { dim: 'overworld', chance: 0.9, salt: 1041, reach: 18, site: dinoSite, build: buildDino },
  tree_village: { dim: 'overworld', chance: 0.9, salt: 1051, reach: 20, site: treeSite, build: buildTrees },
  pirate_airship: { dim: 'overworld', chance: 0.9, salt: 1061, reach: 16, site: airshipSite, build: buildAirship },
  ice_palace: { dim: 'overworld', chance: 0.9, salt: 1071, reach: 18, site: iceSite, build: buildIcePalace },
  desert_oasis: { dim: 'overworld', chance: 0.9, salt: 1081, reach: 13, site: oasisSite, build: buildOasis },
  beanstalk: { dim: 'overworld', chance: 0.9, salt: 1091, reach: 20, site: beanSite, build: buildBean },
  ninja_dojo: { dim: 'overworld', chance: 0.9, salt: 1101, reach: 15, site: dojoSite, build: buildDojo },
  wizard_school: { dim: 'overworld', chance: 0.9, salt: 1111, reach: 18, site: wizardSite, build: buildWizard },
  space_station: { dim: 'moon', chance: 0.9, salt: 1121, reach: 24, site: stationSite, build: buildStation },
  dwarf_city: { dim: 'overworld', chance: 0.9, salt: 1131, reach: 18, site: dwarfSite, build: buildDwarf },
  volcano_lair: { dim: 'overworld', chance: 0.9, salt: 1141, reach: 18, site: volcanoSite, build: buildVolcano },
  rainbow_island: { dim: 'overworld', chance: 0.9, salt: 1151, reach: 20, site: rainbowSite, build: buildRainbow },
  hedge_maze: { dim: 'overworld', chance: 0.9, salt: 1161, reach: 15, site: mazeSite, build: buildMaze },
};
export const mythReach = kind => DEFS[kind].reach;
export const mythDim = kind => DEFS[kind].dim;

// env: { seed(), col(x, z) -> {h, biome}, moonH(x, z), enabled(dim), hash(x, z, salt) -> 0..1, biome: {...} }
export function createMythPlaces(env) {
  const cache = new Map();
  // Every AREA x AREA area has one slot for each kind, shuffled per area, so two Mythcraft places never overlap.
  function siteIn(kind, rx, rz) {
    const def = DEFS[kind], seed = env.seed(), k = `${kind}:${seed}:${rx},${rz}`;
    if (cache.has(k)) return cache.get(k);
    let found = null;
    if (env.hash(rx, rz, seed + def.salt) < def.chance) {
      const order = Array.from({ length: GRID * GRID }, (_, i) => i).sort((a, b) => env.hash(a, rx * 7919 + rz, seed + 1000) - env.hash(b, rx * 7919 + rz, seed + 1000));
      const slot = order[MYTH_IDS.indexOf(kind)], edge = def.reach + 4, room = SLOT - 2 * edge;
      const sx = rx * AREA + (slot % GRID) * SLOT + edge, sz = rz * AREA + Math.floor(slot / GRID) * SLOT + edge;
      for (let t = 0; t < TRIES && !found; t++) {
        const x = sx + Math.floor(env.hash(rx, rz, seed + def.salt + 1 + t * 7) * room);
        const z = sz + Math.floor(env.hash(rx, rz, seed + def.salt + 2 + t * 7) * room);
        const dir = Math.floor(env.hash(rx, rz, seed + def.salt + 3 + t * 7) * 4);
        const s = def.site(env, x, z, dir);
        if (s) found = { kind, ...s };
      }
    }
    cache.set(k, found);
    return found;
  }
  function eachNear(kind, x0, z0, x1, z1, pad, fn) {
    const region = AREA;
    for (let rz = Math.floor((z0 - pad) / region); rz <= Math.floor((z1 + pad) / region); rz++) {
      for (let rx = Math.floor((x0 - pad) / region); rx <= Math.floor((x1 + pad) / region); rx++) {
        const s = siteIn(kind, rx, rz);
        if (s) fn(s);
      }
    }
  }
  return {
    clear: () => cache.clear(),
    siteIn,
    // The nearest site of this kind (searching a few areas out), or null.
    find(kind, x, z) {
      if (!env.enabled(DEFS[kind].dim)) return null;
      const region = AREA, rx0 = Math.floor(x / region), rz0 = Math.floor(z / region);
      let best = null, bd = Infinity;
      for (let ring = 0; ring <= 8 && !best; ring++) {
        for (let rz = rz0 - ring; rz <= rz0 + ring; rz++) for (let rx = rx0 - ring; rx <= rx0 + ring; rx++) {
          if (Math.max(Math.abs(rx - rx0), Math.abs(rz - rz0)) !== ring) continue;
          const s = siteIn(kind, rx, rz), d = s ? Math.hypot(s.x - x, s.z - z) : Infinity;
          if (d < bd) { bd = d; best = s; }
        }
      }
      return best;
    },
    // Which place's chest is at x, y, z in this dimension? { kind, site } or null.
    chestAt(dim, x, y, z) {
      for (const kind of MYTH_IDS) {
        if (DEFS[kind].dim !== dim || !env.enabled(dim)) continue;
        let hit = null;
        eachNear(kind, x, z, x, z, DEFS[kind].reach, s => { if (s.chests.some(c => c[0] === x && c[1] === y && c[2] === z)) hit = s; });
        if (hit) return { kind, site: hit };
      }
      return null;
    },
    // Build the parts of every place of this dimension that reach into the chunk at x0, z0.
    writeChunk(dim, x0, z0, size, put) {
      if (!env.enabled(dim)) return;
      for (const kind of MYTH_IDS) {
        if (DEFS[kind].dim !== dim) continue;
        eachNear(kind, x0, z0, x0 + size, z0 + size, DEFS[kind].reach, s => DEFS[kind].build(s, put, env));
      }
    },
  };
}
