// Who Can You Trust?: the spaceship as blocks (the layout is trustsim.js's getShip, built the same in every window).
// A tile of the ship is 2 x 2 blocks. Walls and a ceiling go around every room and hallway; each job station is a small
// pillar with a coloured top (gold = hold, copper = levers, emerald = wires); the meeting table is on the Bridge.
import { B } from './blocks.js';
import { TILE, getShip, isFloorTile } from './trustsim.js';

export const WALL_H = 4;                       // blocks of air above the floor
const ROOM_FLOORS = { blue: B.CONCRETE_BLUE, orange: B.CONCRETE_ORANGE, green: B.CONCRETE_GREEN, red: B.CONCRETE_RED, lime: B.CONCRETE_LIME, purple: B.CONCRETE_PURPLE, cyan: B.CONCRETE_CYAN };
export const STATION_TOP = { hold: B.GOLD_BLOCK, levers: B.COPPER_BLOCK, wires: B.EMERALD_BLOCK };

/** Where the ship goes: east of spawn, level with the ground there. Sim coordinates are blocks from (ox, oz). */
export function shipOrigin(spawn) {
  return { ox: Math.floor(spawn.x) + 12, oz: Math.floor(spawn.z) - 30, y0: Math.floor(spawn.y) - 1 };
}
export const toWorld = (o, x, y) => ({ x: o.ox + x, z: o.oz + y });
export const toShip = (o, wx, wz) => ({ x: wx - o.ox, y: wz - o.oz });

// A wall tile is any tile that is not floor but touches floor (even at a corner).
function isWallTile(ship, tx, ty) {
  if (isFloorTile(ship, tx, ty)) return false;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (isFloorTile(ship, tx + dx, ty + dy)) return true;
  return false;
}

/** Every block of the ship as [x, y, z, id]: floor, walls, ceiling and lights, stations, the table. */
export function shipBlocks(o) {
  const ship = getShip(), out = [];
  const add = (x, y, z, id) => out.push([o.ox + x, o.y0 + y, o.oz + z, id]);
  for (let ty = -1; ty <= ship.h; ty++) for (let tx = -1; tx <= ship.w; tx++) {
    const floor = isFloorTile(ship, tx, ty), wall = !floor && isWallTile(ship, tx, ty);
    if (!floor && !wall) continue;
    const room = floor && tx >= 0 && ty >= 0 ? ship.roomAt[ty * ship.w + tx] : -1;
    const floorId = room >= 0 ? ROOM_FLOORS[ship.rooms[room].color] || B.STONE_BRICKS : B.STONE_BRICKS;
    for (let bx = 0; bx < TILE; bx++) for (let bz = 0; bz < TILE; bz++) {
      const x = tx * TILE + bx, z = ty * TILE + bz;
      if (floor) {
        add(x, 0, z, floorId);
        add(x, WALL_H + 1, z, (tx + ty) % 3 === 0 && bx === 0 && bz === 0 ? B.SEA_LANTERN : B.QUARTZ_BLOCK);
      } else {
        add(x, 0, z, B.STONE_BRICKS);
        for (let y = 1; y <= WALL_H + 1; y++) add(x, y, z, y === 2 && (bx + bz) % 2 === 0 && (tx + ty) % 4 === 0 ? B.GLASS : B.IRON_BLOCK);
      }
    }
  }
  for (const s of ship.stations) {                                    // a pillar, a coloured top
    add(s.tx * TILE, 1, s.ty * TILE, B.IRON_BLOCK);
    add(s.tx * TILE, 2, s.ty * TILE, STATION_TOP[s.task]);
  }
  const bx = Math.round(ship.button.x), bz = Math.round(ship.button.y);   // the meeting table: 2 x 2, red top
  for (const [dx, dz] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { add(bx + dx, 1, bz + dz, B.QUARTZ_PILLAR); add(bx + dx, 2, bz + dz, B.RED_BLOCK); }
  return out;
}

/** Level the ground under the ship and build it. `env`: { put(x,y,z,id), flatten(x0,z0,x1,z1,y), rebuild() }. */
export function buildShip(env, o) {
  const ship = getShip();
  env.flatten(o.ox - 3, o.oz - 3, o.ox + ship.wBlocks + 3, o.oz + ship.hBlocks + 3, o.y0);
  for (const [x, y, z, id] of shipBlocks(o)) env.put(x, y, z, id);
  env.rebuild();
}
