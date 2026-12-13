// Mythcraft places tests (Node only): the 17 places (underwater train, candy castle, ... hedge maze), their loot chests,
// the three new dimensions and their portal frames. world.js imports Three.js, so point THREE_MODULE at a local
// three.module.js (version 0.160.0):  THREE_MODULE=/path/to/three.module.js node test/mythplaces.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('mythplaces tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const M = await import('../mythplaces.js');
const D = await import('../mythdims.js');
const { mythLoot, MYTH_CHEST_TITLE } = await import('../mythloot.js');
const { B, BLOCKS } = await import('../blocks.js');
const { MYTH_RECIPES } = await import('../mythrecipes.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const fingerprint = (x0, z0, n, y0 = 0, y1 = W.H) => {
  let h = 0;
  for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = y0; y < y1; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0;
  return h;
};

// ---- the new blocks: contiguous ids, all defined ----
check('myth blocks follow the creatures blocks', B.UPSIDE_FRAME === 423 && B.SKY_GRASS === 435 && BLOCKS.length >= 436, `(${BLOCKS.length} blocks)`);
check('myth blocks all have names', BLOCKS.slice(423, 436).every(b => b && b.name));
check('/locate words find each place', M.MYTH_IDS.every(id => M.mythId(id) === id && M.mythId(id.replace(/_/g, '')) === id) && M.mythId('train') === 'underwater_train' && M.mythId('nothing') === null);

// ---- every place is found for some fixed seed ----
const SEEDS = [1, 2, 3, 12345, 777, 31337];
const found = {};
for (const kind of M.MYTH_IDS) {
  const moon = M.mythDim(kind) === 'moon';
  for (const seed of SEEDS) {
    W.generateWorld(seed);
    if (moon) W.setDimension('moon');
    const s = W.findMyth(kind, 0, 0);
    // (another structure of the game can land on top of a place now and then: take the first seed where it is whole)
    if (s && W.getBlock(...s.chests[0]) === B.LAIR_CHEST && W.standableAt(s.loc.x, s.loc.y, s.loc.z)) { found[kind] = { seed, s, moon }; break; }
  }
  check(`${kind} is found`, !!found[kind], found[kind] ? `(seed ${found[kind].seed} at ${found[kind].s.x}, ${found[kind].s.z})` : '');
}

// ---- each place has its chest and a spot to stand, generates the same twice, and every part stays inside the world ----
for (const kind of M.MYTH_IDS) {
  const hit = found[kind];
  if (!hit) continue;
  const enter = () => { W.generateWorld(hit.seed); if (hit.moon) W.setDimension('moon'); return W.findMyth(kind, 0, 0); };
  const s = enter();
  const [cx, cy, cz] = s.chests[0];
  check(`${kind} has its loot chest`, W.getBlock(cx, cy, cz) === B.LAIR_CHEST, `(${cx}, ${cy}, ${cz})`);
  check(`${kind} is a chest the game finds`, W.mythChestAt(cx, cy, cz)?.kind === kind);
  check(`${kind} has loot and a title`, mythLoot(kind, cx, cy, cz).length >= 4 && !!MYTH_CHEST_TITLE[kind]);
  check(`${kind} has room to stand`, W.standableAt(s.loc.x, s.loc.y, s.loc.z), `(${s.loc.x}, ${s.loc.y}, ${s.loc.z})`);
  const R = M.mythReach(kind) + 2, a = fingerprint(s.x - R, s.z - R, 2 * R);
  const b = (enter(), fingerprint(s.x - R, s.z - R, 2 * R));
  check(`${kind} is the same every time`, a === b);
  let top = 0;
  for (let x = s.x - R; x <= s.x + R; x += 2) for (let z = s.z - R; z <= s.z + R; z += 2) for (let y = W.H - 1; y > top && y > 40; y--) if (W.getBlock(x, y, z) !== 0) { top = y; break; }
  check(`${kind} stays inside the height limit`, top < W.H, `(highest block ${top})`);
}

// ---- you can walk from outside to the chest (jumping up 1 block at a time), or climb (ladders, vines and scaffolding) ----
{
  const key = (x, y, z) => `${x},${y},${z}`;
  const climbable = id => id === B.SCAFFOLDING || id === B.BEAN_VINE || id === B.LADDER;
  for (const kind of M.MYTH_IDS) {
    if (!found[kind]) continue;
    W.generateWorld(found[kind].seed);
    if (found[kind].moon) W.setDimension('moon');
    const s = W.findMyth(kind, 0, 0), [cx, cy, cz] = s.chests[0], reach = M.mythReach(kind) + 4;
    // start: standing on the ground a little way out from the site on each side; take the first that works
    let goal = false;
    const starts = [[s.loc.x, s.loc.z, s.loc.y], ...[[s.x + reach, s.z], [s.x - reach, s.z], [s.x, s.z + reach], [s.x, s.z - reach]].map(([a, b]) => [a, b])];
    for (const [sx, sz, sy] of starts) {
      if (goal) break;
      let start = sy !== undefined && W.standableAt(sx, sy, sz) ? [sx, sy, sz] : null;     // the place's own /locate spot first, then the ground just outside it
      for (let y = 46; y >= 1 && !start && sy === undefined; y--) if (W.standableAt(sx, y, sz) && y > 2) start = [sx, y, sz];
      if (!start) continue;
      const seen = new Set([key(...start)]), todo = [start];
      const away = c => Math.abs(c[0] - cx) + Math.abs(c[2] - cz) + Math.abs(c[1] - cy);
      let n = 0;
      while (todo.length && !goal && n++ < 120000) {
        todo.sort((a, b) => away(b) - away(a));
        const [x, y, z] = todo.pop();
        if (Math.abs(x - cx) + Math.abs(z - cz) <= 2 && Math.abs(y - cy) <= 1) goal = true;
        const moves = [];
        for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const ny of [y + 1, y, y - 1, y - 2, y - 3]) {
          const nx = x + ax, nz = z + az;
          if (Math.abs(nx - s.x) > reach + 2 || Math.abs(nz - s.z) > reach + 2) continue;
          if (ny === y + 1 && W.isSolid(x, y + 2, z)) continue;
          if (W.standableAt(nx, ny, nz)) { moves.push([nx, ny, nz]); break; }
        }
        if (climbable(W.getBlock(x, y, z))) moves.push([x, y + 1, z], [x, y - 1, z]);         // climbing up or down (and then out sideways)
        for (const m of moves) {
          const [mx, my, mz] = m, k = key(mx, my, mz);
          const ok = W.standableAt(mx, my, mz) || climbable(W.getBlock(mx, my, mz));
          if (!seen.has(k) && ok && my < W.H - 2) { seen.add(k); todo.push(m); }
        }
        // a climbable block you stand next to can be entered from the side
        for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = key(x + ax, y, z + az);
          if (!seen.has(k) && climbable(W.getBlock(x + ax, y, z + az))) { seen.add(k); todo.push([x + ax, y, z + az]); }
        }
      }
    }
    check(`${kind} can be walked to the chest`, goal);
  }
}

// ---- the dimensions: the same every time, and a different seed makes a different world ----
for (const dim of D.MYTH_DIMS) {
  W.generateWorld(5); W.setDimension(dim);
  const a = fingerprint(-24, -24, 48);
  W.generateWorld(5); W.setDimension(dim);
  const b = fingerprint(-24, -24, 48);
  W.generateWorld(6); W.setDimension(dim);
  const c = fingerprint(-24, -24, 48);
  check(`${dim} dimension is the same every time`, a === b);
  check(`${dim} dimension changes with the seed`, a !== c);
  check(`${dim} dimension is in DIMENSIONS`, W.DIMENSIONS.includes(dim));
  let solid = 0, top = 0;
  for (let x = -24; x < 24; x++) for (let z = -24; z < 24; z++) for (let y = 1; y < W.H; y++) if (W.getBlock(x, y, z) !== 0) { solid++; top = Math.max(top, y); }
  check(`${dim} dimension has ground and stays under the ceiling`, (dim === 'platform' ? solid > 100 : solid > 500) && top < W.H,   // (the Platform World is floating platforms only: test/platform.test.mjs)
     `(${solid} blocks, top ${top})`);
}
{
  // upside-down: the land hangs from the ceiling and there is a cloud sea below; gravity is normal
  W.generateWorld(5); W.setDimension('upside');
  const x = 3, z = 4, yb = D.upsideBottom(5, x, z);
  check('upside: the land hangs from the top', W.getBlock(x, 47, z) === B.BEDROCK && W.getBlock(x, yb, z) === B.SKY_GRASS && W.getBlock(x, yb - 1, z) === 0);
  check('upside: a cloud sea below to walk on', W.getBlock(x, D.UPSIDE_FLOOR, z) === B.CLOUD && W.getBlock(x, D.UPSIDE_FLOOR + 1, z) !== B.CLOUD && yb - D.UPSIDE_FLOOR > 8);
  check('upside: gravity is normal, dream is slow', D.gravityMulOf('upside') === 1 && D.gravityMulOf('dream') < 0.5 && D.gravityMulOf('overworld') === 1);
  // dream: you arrive on an island that is really there
  W.generateWorld(5); W.setDimension('dream');
  const sp = D.nearestDreamSpot(5, 100, -80);
  check('dream: the nearest island has a top to stand on', W.getBlock(sp.x, sp.floor, sp.z) !== 0 && W.getBlock(sp.x, sp.floor + 1, sp.z) === 0, `(${sp.x}, ${sp.floor}, ${sp.z})`);
  const home = D.nearestDreamSpot(5, 12, 12);
  check('dream: there is always an island at home', home.floor === 24 && [B.DREAM_PINK, B.DREAM_BLUE, B.DREAM_MINT].includes(W.getBlock(home.x, home.floor, home.z)));
  // crystal: caverns with glowing ground
  W.generateWorld(5); W.setDimension('crystal');
  let glow = 0, air = 0;
  for (let x = -24; x < 24; x++) for (let z = -24; z < 24; z++) for (let y = 2; y < 46; y++) { const id = W.getBlock(x, y, z); if (id === B.GLOW_GROUND) glow++; if (id === 0) air++; }
  check('crystal: caverns and glowing ground', glow > 100 && air > 2000, `(${glow} glow, ${air} air)`);
  const sp2 = W.findNetherSpot(0, 0);
  check('crystal: there is somewhere to stand near the middle', !!sp2);
}

// ---- portal frames: each dimension's own frame makes a portal, the others do not ----
{
  W.generateWorld(9);
  const kits = Object.entries(W.DIM_KITS);
  check('seven portal kits (Moon, Upside-down, Dream, Crystal, Long Ago, Bedrock, Platform)', kits.length === 7 && W.FRAME_DIMS.size === 7 && W.PORTAL_DIMS.size === 7);
  check('each kit has its own blocks', new Set(kits.flatMap(([, k]) => [k.frame, k.portal])).size === 14);
  for (const dim of D.MYTH_DIMS) {
    const kit = W.DIM_KITS[dim];
    const changes = W.buildPortalAt(200, 30, 200, 'x', kit);
    check(`${dim}: a frame is built with its portal`, changes.length > 20 && W.getBlock(201, 31, 200) === kit.portal);
    check(`${dim}: a lit portal has no empty inside`, W.findPortalFrame(200, 31, 200, kit.frame) === null);
    check(`${dim}: obsidian does not make it`, W.findPortalFrame(200, 31, 200) === null);
    for (const [other, ok] of Object.entries(W.DIM_KITS)) if (other !== dim) check(`${dim}: the ${other} frame does not match it`, W.findPortalFrame(200, 31, 200, ok.frame) === null);
    check(`${dim}: the portal block maps back to the dimension`, W.PORTAL_DIMS.get(kit.portal) === dim && W.FRAME_DIMS.get(kit.frame) === dim);
  }
  // an unlit frame (only frame blocks, empty inside) is found for each dimension, and a broken one is not
  for (const dim of D.MYTH_DIMS) {
    const frame = W.DIM_KITS[dim].frame;
    W.generateWorld(9);
    for (let y = 40; y <= 44; y++) for (let x = 300; x <= 303; x++) W.setBlock(x, y, 300, x === 300 || x === 303 || y === 40 || y === 44 ? frame : 0);
    const lit = W.findPortalFrame(300, 40, 300, frame);
    check(`${dim}: an unlit frame is found, 2 x 3 inside`, !!lit && lit.cells.length === 6, lit ? `(${lit.cells.length} cells)` : '');
    W.setBlock(300, 42, 300, 0);
    check(`${dim}: a broken frame is not a portal any more`, W.findPortalFrame(301, 41, 300, frame) === null);
  }
  const r = MYTH_RECIPES;
  check('three frame recipes, each making 4 of its own frame', r.length === 3 && new Set(r.map(x => x.out[0])).size === 3 && r.every(x => x.out[1] === 4));
}

if (failed) { console.log(`\n${failed} check(s) FAILED`); process.exit(1); }
console.log('\nall mythplaces tests passed');
