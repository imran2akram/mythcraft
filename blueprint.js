// House blueprints: three small houses as lists of cells. A blueprint never builds anything: the game
// shows the cells as a see-through ghost and the player places the real blocks.
// Local cell [u, v, y]: u is sideways from the middle (right is +), v is the depth from the front wall
// (0 is the front, where the door is) and y is the height above the ground (0 is the first block up).

// Wall cells of a box w wide and d deep, `h` high, with a door gap in the front and window gaps.
function walls(w, d, h, windows) {
  const half = (w - 1) / 2, out = [];
  for (let y = 0; y < h; y++) for (let v = 0; v < d; v++) for (let i = 0; i < w; i++) {
    const u = i - half;
    const edge = v === 0 || v === d - 1 || i === 0 || i === w - 1;
    if (!edge) continue;
    if (v === 0 && u === 0 && y < 2) continue;                          // the door is two blocks high
    if (windows.some(([wu, wv, wy]) => wu === u && wv === v && wy === y)) continue;
    out.push([u, v, y]);
  }
  return out;
}

// A layer of the roof: every cell with |u| <= ru and v from v0 to v1.
function slab(y, ru, v0, v1) {
  const out = [];
  for (let v = v0; v <= v1; v++) for (let u = -ru; u <= ru; u++) out.push([u, v, y]);
  return out;
}

export const DESIGNS = [
  {
    name: 'Flat Cottage',                      // 7 x 7, walls 4 high, flat roof: 5 high
    cells: [...walls(7, 7, 4, [[-3, 3, 1], [3, 3, 1], [0, 6, 1], [-2, 0, 1], [2, 0, 1]]), ...slab(4, 3, 0, 6)],
  },
  {
    name: 'Pointy House',                      // 7 x 7, walls 3 high, stepped roof: 5 high
    cells: [...walls(7, 7, 3, [[-3, 2, 1], [-3, 4, 1], [3, 2, 1], [3, 4, 1], [0, 6, 1]]), ...slab(3, 3, 0, 6), ...slab(4, 1, 2, 4)],
  },
  {
    name: 'Long Hut',                          // 5 wide, 7 deep, walls 3 high, ridge roof: 5 high
    cells: [...walls(5, 7, 3, [[-2, 3, 1], [2, 3, 1], [0, 6, 1]]), ...slab(3, 2, 0, 6), ...slab(4, 1, 0, 6)],
  },
];

// The Treehouse Kit (extras): a 5 x 5 room on four stilts, with a ladder up the front. The floor is 3 blocks up.
const TREEHOUSE_FLOOR = 3;
const treehouse = [];
for (const [u, v] of [[-2, 0], [2, 0], [-2, 4], [2, 4]]) for (let y = 0; y < TREEHOUSE_FLOOR; y++) treehouse.push([u, v, y]);   // stilts
for (let v = 0; v < 5; v++) for (let u = -2; u <= 2; u++) treehouse.push([u, v, TREEHOUSE_FLOOR]);                            // floor
for (const [u, v, y] of walls(5, 5, 3, [[-2, 2, 1], [2, 2, 1], [0, 4, 1]])) treehouse.push([u, v, y + TREEHOUSE_FLOOR + 1]);   // walls
for (let y = 0; y <= TREEHOUSE_FLOOR; y++) treehouse.push([0, -1, y]);                                                         // ladder
treehouse.push(...slab(TREEHOUSE_FLOOR + 4, 3, 0, 4), ...slab(TREEHOUSE_FLOOR + 5, 1, 1, 3));                                 // roof
export const TREEHOUSE = { name: 'Treehouse', cells: treehouse };      // not in DESIGNS: the House Blueprint never cycles to it

export const DESIGN_COUNT = DESIGNS.length;

// Which way the player is looking, as one of the four grid directions [x, z]. yaw 0 looks along -z (Three.js), so facing is [-sin, -cos].
export function facingFromYaw(yaw) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  return Math.abs(fx) > Math.abs(fz) ? [Math.sign(fx), 0] : [0, Math.sign(fz)];
}

// World cells [x, y, z] of a design. `door` is the ground cell in front of the door (the front wall's
// middle), `y` the first block above the ground and `face` the direction the player looks, so the house
// stands away from the player with its door towards them.
export function houseCells(design, door, y, face) {
  const [fx, fz] = face;
  const plan = design === 'treehouse' ? TREEHOUSE : DESIGNS[design];
  const rx = -fz, rz = fx;                       // sideways: a quarter turn from the facing
  return plan.cells.map(([u, v, h]) => [door[0] + u * rx + v * fx, y + h, door[1] + u * rz + v * fz]);
}
