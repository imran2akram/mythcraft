// Trees and sea plants of the Minecraft places biomes: birch, spruce, dark oak, acacia, mangrove (with roots) and
// pale oak trees, icebergs and coral clumps. Pure functions of (x, y, z, r, put): `y` is the ground block's height,
// `r` is a random number in 0..1 that depends only on the spot, `put(x, y, z, id)` writes a block anywhere and
// `soft(x, y, z, id)` writes only into empty air (so a tree never eats the ground or another tree).
// Nothing reaches further than 4 blocks sideways from x, z, so a chunk can draw the trees of its neighbours.
import { B } from './blocks.js';

const SEA = 20;

// A filled flat circle of blocks.
function disc(put, cx, y, cz, rad, id) {
  const R = Math.ceil(rad);
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) if (dx * dx + dz * dz <= rad * rad + 0.5) put(cx + dx, y, cz + dz, id);
}
const column = (put, x, y0, y1, z, id) => { for (let y = y0; y <= y1; y++) put(x, y, z, id); };

// A tall thin birch with a small round crown.
function birch(x, y, z, r, put, soft) {
  const th = 5 + Math.floor(r * 3);
  column(soft, x, y + 1, y + th, z, B.BIRCH_LOG);
  for (let dy = -2; dy <= 1; dy++) disc(soft, x, y + th + dy, z, dy <= -1 ? 2.2 : 1.4, B.BIRCH_LEAVES);
}

// A spruce: a cone of leaves in rings, with a tip.
function spruce(x, y, z, r, put, soft) {
  const th = 6 + Math.floor(r * 3);
  column(soft, x, y + 1, y + th, z, B.SPRUCE_LOG);
  for (let dy = 0; dy < th - 1; dy++) {
    const rad = dy % 2 === 0 ? 2.2 : 1.2;
    disc(soft, x, y + th - dy, z, Math.min(rad + Math.floor(dy / 3) * 0.6, 3.2), B.LEAVES);
  }
  soft(x, y + th + 1, z, B.LEAVES);
}

// A dark oak or a pale oak: a 2 x 2 trunk and a wide flat crown. `log` and `leaf` pick the kind.
function bigOak(x, y, z, r, put, soft, log, leaf) {
  const th = 5 + Math.floor(r * 3);
  for (let dx = 0; dx <= 1; dx++) for (let dz = 0; dz <= 1; dz++) column(soft, x + dx, y + 1, y + th, z + dz, log);
  const cx = x + 0.5, cz = z + 0.5;
  for (let dy = -1; dy <= 1; dy++) {
    const rad = dy === 1 ? 1.6 : dy === 0 ? 3.2 : 2.6;
    for (let dx = -3; dx <= 4; dx++) for (let dz = -3; dz <= 4; dz++) {
      if ((x + dx - cx) ** 2 + (z + dz - cz) ** 2 <= rad * rad) soft(x + dx, y + th + dy, z + dz, leaf);
    }
  }
}

// An acacia: a trunk that leans to one side half way up, with a flat umbrella crown.
function acacia(x, y, z, r, put, soft) {
  const th = 4 + Math.floor(r * 2), dir = Math.floor(r * 40) % 4;
  const sx = [1, -1, 0, 0][dir], sz = [0, 0, 1, -1][dir];
  column(soft, x, y + 1, y + th, z, B.ACACIA_LOG);
  const tx = x + sx, tz = z + sz;
  soft(tx, y + th + 1, tz, B.ACACIA_LOG);
  soft(tx + sx, y + th + 2, tz + sz, B.ACACIA_LOG);
  disc(soft, tx + sx, y + th + 3, tz + sz, 2.6, B.ACACIA_LEAVES);
  disc(soft, tx + sx, y + th + 4, tz + sz, 1.4, B.ACACIA_LEAVES);
}

// A mangrove: a trunk standing on arched roots (which dig into the mud or water underneath), and a leafy crown.
function mangrove(x, y, z, r, put, soft) {
  const th = 4 + Math.floor(r * 3);
  column(put, x, y + 1, y + th, z, B.MANGROVE_LOG);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const long = ((Math.floor(r * 1000) >> (dx + dz + 2)) & 1) === 1;
    put(x + dx, y + 1, z + dz, B.MANGROVE_ROOTS);
    put(x + dx, y, z + dz, B.MANGROVE_ROOTS);
    put(x + dx * 2, y, z + dz * 2, B.MANGROVE_ROOTS);
    if (long) { put(x + dx * 2, y + 1, z + dz * 2, B.MANGROVE_ROOTS); put(x + dx * 3, y, z + dz * 3, B.MANGROVE_ROOTS); }
  }
  for (let dy = -1; dy <= 1; dy++) disc(soft, x, y + th + dy, z, dy === 0 ? 3.2 : 2.4, B.MANGROVE_LEAVES);
}

// A small iceberg floating in a frozen ocean: a blob of packed ice and ice with a snowy top, mostly under water.
function iceberg(x, y, z, r, put) {
  const hgt = 2 + Math.floor(r * 5);
  for (let dy = -3; dy <= hgt; dy++) {
    const rad = dy <= 0 ? 3.4 + dy * 0.15 : Math.max(0.8, 3.2 - dy * 0.55);
    disc(put, x, SEA + dy, z, rad, dy === hgt ? B.SNOW : dy % 2 ? B.PACKED_ICE : B.ICE);
  }
}

// A clump of coral on the sea floor: columns of coloured coral blocks, with kelp beside them.
function coral(x, y, z, r, put) {
  const kinds = [B.CORAL_PINK, B.CORAL_BLUE, B.CORAL_ORANGE, B.CORAL_PURPLE];
  const id = kinds[Math.floor(r * 400) % 4];
  for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1]]) {
    const hh = 1 + ((Math.floor(r * 1000) + dx * 3 + dz * 5 + 8) % 4);
    for (let i = 1; i <= hh; i++) put(x + dx, y + i, z + dz, i === hh && hh > 2 ? kinds[(Math.floor(r * 400) + 1) % 4] : id);
  }
  put(x + 2, y + 1, z, B.KELP);
  put(x - 2, y + 1, z + 1, B.KELP);
}

// Draw a tree or plant of this kind. Returns false for kinds that are not ours.
export function placeMcpTree(kind, x, y, z, r, put, soft) {
  switch (kind) {
    case 'birch': birch(x, y, z, r, put, soft); return true;
    case 'spruce': spruce(x, y, z, r, put, soft); return true;
    case 'darkoak': bigOak(x, y, z, r, put, soft, B.DARK_LOG, B.LEAVES); return true;
    case 'paleoak': bigOak(x, y, z, r, put, soft, B.PALE_LOG, B.PALE_LEAVES); return true;
    case 'acacia': acacia(x, y, z, r, put, soft); return true;
    case 'mangrove': mangrove(x, y, z, r, put, soft); return true;
    case 'iceberg': iceberg(x, y, z, r, put); return true;
    case 'coral': coral(x, y, z, r, put); return true;
    default: return false;
  }
}
