// End and Stronghold tests (Node only). world.js imports Three.js, so point THREE_MODULE at a local copy of
// three.module.js (version 0.160.0):  THREE_MODULE=/path/to/three.module.js node test/end.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('end tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, UNBREAKABLE } = await import('../blocks.js');
const { I } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const fingerprint = (x0, z0, n) => {
  let h = 0;
  for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = 0; y < W.H; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0;
  return h;
};

// ---- stronghold ----
W.generateWorld(1);
const s = W.findStronghold(0, 0);
check('stronghold found for seed 1', !!s, JSON.stringify(s));
if (s) {
  let frames = 0, eyes = 0, lava = 0;
  const y = s.y - 1;                                           // the frames sit in the floor of the room
  for (const [dx, dz] of W.FRAME_RING) {
    const id = W.getBlock(s.x + dx, y, s.z + dz);
    if (id === B.END_PORTAL_FRAME || id === B.END_PORTAL_FRAME_EYE) frames++;
    if (id === B.END_PORTAL_FRAME_EYE) eyes++;
  }
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (W.getBlock(s.x + dx, y - 1, s.z + dz) === B.LAVA) lava++;
  check('portal room has 12 frames', frames === 12, `(${frames})`);
  check('some frames may already hold an eye, not all', eyes < 12, `(${eyes})`);
  check('the 3x3 hole is empty above lava', lava === 9 && W.getBlock(s.x, y, s.z) === B.AIR);
  check('you can stand in the portal room', W.standableAt(s.x + 4, s.y, s.z + 4));
  check('ring is recognised from any frame', W.endPortalRing(s.x + 2, y, s.z + 1)?.cells.length === 9);
  check('frames are unbreakable in Survival', UNBREAKABLE.has(B.END_PORTAL_FRAME) && UNBREAKABLE.has(B.END_PORTAL_FRAME_EYE));

  // a surface route: from the portal room, by steps of at most 1 up (or up to 3 down, with 2 clear air above),
  // all the way to the top of the stair
  const e = s.entrance;
  check('stair comes out on the surface', W.getBlock(e.x, e.y, e.z) !== B.STONE_BRICKS && W.surfaceY(e.x + 3, e.z + 3) <= e.y + 2);
  const key = (a, b, c) => `${a},${b},${c}`;
  const start = [s.x + 4, s.y, s.z + 4];
  const seen = new Set([key(...start)]), todo = [start];
  let reached = false;
  for (let i = 0; i < todo.length && !reached; i++) {
    const [x, py, z] = todo[i];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let dy = 1; dy >= -3; dy--) {
        const ny = py + dy;
        if (!W.standableAt(x + dx, ny, z + dz)) continue;
        if (!seen.has(key(x + dx, ny, z + dz))) {
          seen.add(key(x + dx, ny, z + dz));
          todo.push([x + dx, ny, z + dz]);
          if (ny >= e.y && Math.abs(x + dx - e.x) <= 2 && Math.abs(z + dz - e.z) <= 2) reached = true;
        }
        break;
      }
    }
  }
  check('you can walk from the portal room up to the surface', reached, `(${todo.length} spots)`);
}

// each frame's eye is decided by the world: same seed, same room
W.generateWorld(1);
const a = fingerprint(s.x - 8, s.z - 8, 16);
W.generateWorld(1);
check('stronghold is deterministic', a === fingerprint(s.x - 8, s.z - 8, 16));
W.generateWorld(3, { structures: false });
check('no strongholds with structures off', W.findStronghold(0, 0) === null);
W.generateWorld(1, { type: 'flat' });
check('no strongholds in a superflat world', W.findStronghold(0, 0) === null);

// ---- filling the frames ----
W.generateWorld(5, { type: 'flat' });
const cx = 20, cz = 20, fy = 5;
for (const [dx, dz] of W.FRAME_RING) W.setBlock(cx + dx, fy, cz + dz, B.END_PORTAL_FRAME);
const ring0 = W.endPortalRing(cx + 2, fy, cz);
check('an empty ring is found but not filled', !!ring0 && !ring0.filled && ring0.eyes === 0);
W.FRAME_RING.slice(0, 11).forEach(([dx, dz]) => W.setBlock(cx + dx, fy, cz + dz, B.END_PORTAL_FRAME_EYE));
const ring11 = W.endPortalRing(cx + 2, fy, cz);
check('11 eyes do not open the portal', !!ring11 && !ring11.filled && ring11.eyes === 11);
const [lx, lz] = W.FRAME_RING[11];
W.setBlock(cx + lx, fy, cz + lz, B.END_PORTAL_FRAME_EYE);
const ring12 = W.endPortalRing(cx + 2, fy, cz);
check('12 eyes fill the ring', !!ring12 && ring12.filled && ring12.cells.length === 9);
for (const [x, y, z] of ring12.cells) W.setBlock(x, y, z, B.END_PORTAL);
check('portal blocks are not solid', !W.isSolid(cx, fy, cz));
W.setBlock(cx + 2, fy, cz, B.COBBLE);
check('a ring with a missing frame is not a portal', W.endPortalRing(cx + 2, fy, cz + 1) === null);
check('a lone frame is not a ring', (() => { W.setBlock(100, fy, 100, B.END_PORTAL_FRAME); return W.endPortalRing(100, fy, 100) === null; })());

// ---- the End ----
W.generateWorld(1);
check('the End exists', W.setDimension('end') === true && W.dimension() === 'end');
const e1 = fingerprint(-60, -60, 120);
W.generateWorld(1); W.setDimension('end');
check('End generation is deterministic', e1 === fingerprint(-60, -60, 120));
let island = 0, void_ = true, solidBelow = 0, far = 0;
for (let x = -60; x <= 60; x++) for (let z = -60; z <= 60; z++) {
  if (W.getBlock(x, W.END_TOP, z) === B.END_STONE) island++;
  for (let y = 0; y <= 2; y++) if (W.getBlock(x, y, z) !== B.AIR) void_ = false;
  if (Math.hypot(x, z) > 56) for (let y = 0; y < W.H; y++) if (W.getBlock(x, y, z) !== B.AIR) far++;
}
check('main island is made of End Stone', island > 4000, `(${island} top blocks)`);
check('void at the bottom (y 0-2 empty everywhere)', void_);
check('nothing far from the island', far === 0, `(${far})`);
for (let y = 0; y < W.END_TOP; y++) if (W.getBlock(0, y, 0) !== B.AIR) solidBelow++;
check('island centre is solid, with void under its bottom', solidBelow > 8 && W.getBlock(0, 3, 0) === B.AIR);
const pl = W.END_PLATFORM;
let plat = 0;
for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (W.getBlock(pl.x + dx, pl.y, pl.z + dz) === B.OBSIDIAN) plat++;
check('5x5 obsidian arrival platform', plat === 25 && W.standableAt(pl.x, pl.y + 1, pl.z));
const pillars = W.endPillars();
check('8 pillars', pillars.length === 8);
check('pillars are obsidian and tall, below the world top', pillars.every(p => W.getBlock(p.x, p.top, p.z) === B.OBSIDIAN && W.getBlock(p.x, p.top + 1, p.z) === B.AIR && p.top + 2 < W.H && p.h >= 8));
// the stair: walk from the ground up the outer side of every pillar to its top
check('every pillar can be climbed', pillars.every(p => {
  let y = W.END_TOP + 1;
  for (let k = 1; k < p.h; k++) {
    const d = 2 + (p.h - k);
    if (W.getBlock(p.x + p.dir[0] * d, W.END_TOP + k, p.z + p.dir[1] * d) !== B.END_STONE) return false;
    y = W.END_TOP + k + 1;
  }
  return y === p.top && W.standableAt(p.x + p.dir[0] * 3, y, p.z + p.dir[1] * 3);
}));

// exit portal
const placed = W.buildEndExit();
check('exit fountain built', placed.length > 20 && W.getBlock(0, W.END_TOP + 4, 0) === B.DRAGON_EGG && W.getBlock(1, W.END_TOP + 1, 0) === B.END_PORTAL && W.getBlock(3, W.END_TOP + 1, 0) === B.BEDROCK);
check('exit portal is walkable-into (not solid)', !W.isSolid(1, W.END_TOP + 1, 1));
const saved = W.exportOtherBlocks();
W.generateWorld(1);
for (const [d, list] of Object.entries(saved)) W.importBlocks(list, d);
W.setDimension('end');
check('exit portal survives a save and load', W.getBlock(0, W.END_TOP + 4, 0) === B.DRAGON_EGG && W.getBlock(-1, W.END_TOP + 1, 1) === B.END_PORTAL);

// ---- recipes ----
check('blaze powder from a blaze rod', (findRecipe([I.BLAZE_ROD, 0, 0, 0], 2, 'hand') || {}).out?.[0] === I.BLAZE_POWDER);
check('eye of ender from pearl + powder (any order)', (findRecipe([0, I.BLAZE_POWDER, I.ENDER_PEARL, 0], 2, 'hand') || {}).out?.[0] === I.EYE_OF_ENDER);
check('stone bricks from 4 cobblestone', (findRecipe([B.COBBLE, B.COBBLE, B.COBBLE, B.COBBLE], 2, 'hand') || {}).out?.[0] === B.STONE_BRICKS);

console.log(failed ? `${failed} FAILED` : 'all End tests passed');
process.exit(failed ? 1 : 0);
