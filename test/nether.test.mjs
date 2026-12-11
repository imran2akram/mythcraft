// Nether tests (Node only). world.js imports Three.js, so point THREE_MODULE at a local copy of
// three.module.js (version 0.160.0):  THREE_MODULE=/path/to/three.module.js node test/nether.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('nether tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B } = await import('../blocks.js');
const { I } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const fingerprint = (x0, z0, n) => {
  let h = 0;
  for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = 0; y < W.H; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0;
  return h;
};

// ---- Nether generation ----
W.generateWorld(1);
W.setDimension('nether');
const a = fingerprint(-40, -40, 80);
W.generateWorld(1);
W.setDimension('nether');
check('nether is deterministic', a === fingerprint(-40, -40, 80));
W.generateWorld(2);
W.setDimension('nether');
check('different seed gives a different nether', a !== fingerprint(-40, -40, 80));

W.generateWorld(1);
W.setDimension('nether');
let bedrock = true, top = true;
for (let x = -50; x < 50; x += 3) for (let z = -50; z < 50; z += 3) {
  if (W.getBlock(x, 0, z) !== B.BEDROCK) bedrock = false;
  if (W.getBlock(x, W.H - 1, z) !== B.BEDROCK) top = false;
}
check('bedrock floor at y=0', bedrock);
check('bedrock ceiling at y=47', top);
const seen = new Set();
for (let x = -48; x < 48; x++) for (let z = -48; z < 48; z++) for (let y = 0; y < W.H; y++) seen.add(W.getBlock(x, y, z));
for (const [name, id] of [['netherrack', B.NETHERRACK], ['lava', B.LAVA], ['soul sand', B.SOUL_SAND], ['glowstone', B.GLOWSTONE], ['quartz ore', B.NETHER_QUARTZ_ORE]]) {
  check(`nether has ${name}`, seen.has(id));
}
let lavaAbove = false;
for (let x = -48; x < 48; x++) for (let z = -48; z < 48; z++) for (let y = 13; y < W.H; y++) if (W.getBlock(x, y, z) === B.LAVA) lavaAbove = true;
check('lava only up to y=12', !lavaAbove);
check('a safe spot to stand exists', !!W.findNetherSpot(0, 0));

// ---- fortress ----
const f = W.findNetherFortress(0, 0);
check('fortress found for seed 1', !!f, JSON.stringify(f));
if (f) {
  let bricks = 0, chests = 0;
  for (let dx = -26; dx <= 26; dx++) for (let dz = -26; dz <= 26; dz++) for (let y = 1; y < 47; y++) {
    const id = W.getBlock(f.x + dx, y, f.z + dz);
    if (id === B.NETHER_BRICKS) bricks++;
    if (id === B.RUINED_CHEST) chests++;
  }
  check('fortress has nether bricks', bricks > 500, `(${bricks})`);
  check('fortress has 2 chests', chests === 2, `(${chests})`);
  check('fortress is near itself', !!W.netherFortressWithin(f.x + 3, f.z, 10));
  // you can walk from the hall along the corridor
  check('hall floor is walkable', W.standableAt(f.x + 1, f.y, f.z + 1));
  check('corridor is walkable', W.standableAt(f.x + 9, f.y, f.z));
}

// ---- ruined portal ----
W.generateWorld(1);
const rp = W.findRuinedPortal(0, 0);
check('ruined portal found for seed 1', !!rp, JSON.stringify(rp));
if (rp) {
  let obs = 0, chest = 0, nr = 0;
  for (let dx = -6; dx <= 6; dx++) for (let dz = -6; dz <= 6; dz++) for (let y = rp.y - 1; y < rp.y + 8; y++) {
    const id = W.getBlock(rp.x + dx, y, rp.z + dz);
    if (id === B.OBSIDIAN) obs++;
    if (id === B.RUINED_CHEST) chest++;
    if (id === B.NETHERRACK) nr++;
  }
  check('ruined portal has obsidian (but not all of it)', obs >= 4 && obs <= 12, `(${obs})`);
  check('ruined portal has a chest and netherrack', chest === 1 && nr > 10, `(${chest}, ${nr})`);
  // every ruined portal in range is broken, and can be mended with the chest's 10 obsidian
  const frame = [];
  for (let dx = -6; dx <= 6; dx++) for (let dz = -6; dz <= 6; dz++) for (let y = rp.y - 1; y < rp.y + 8; y++) {
    if (W.getBlock(rp.x + dx, y, rp.z + dz) === B.OBSIDIAN) frame.push([rp.x + dx, y, rp.z + dz]);
  }
  const pick = frame[0];
  check('broken ruined frame does not light', W.findPortalFrame(...pick) === null);
}

// ---- frame detection ----
const box = (axis, x, y, z, w, h, corners = true) => {          // obsidian frame with an inner w x h
  for (let u = -1; u <= w; u++) for (let v = -1; v <= h; v++) {
    const edge = u === -1 || u === w || v === -1 || v === h;
    const corner = (u === -1 || u === w) && (v === -1 || v === h);
    if (!edge || (corner && !corners)) continue;
    W.setBlock(axis === 'x' ? x + u : x, y + v, axis === 'x' ? z : z + u, B.OBSIDIAN);
  }
};
W.generateWorld(5, { type: 'flat' });
for (const axis of ['x', 'z']) {
  for (const [w, h] of [[2, 3], [3, 3], [2, 5], [21, 21]]) {
    const ox = 10 + (axis === 'x' ? 0 : 100), oz = 10;
    box(axis, ox, 5, oz, w, h, false);
    const bottom = [ox, 4, oz];                                   // a bottom frame block
    const fr = W.findPortalFrame(...bottom);
    check(`${axis} frame ${w}x${h} (no corners) lights`, !!fr && fr.w === w && fr.h === h && fr.cells.length === w * h && fr.axis === axis, '');
    // break it: remove one side block
    const side = axis === 'x' ? [ox - 1, 5 + 1, oz] : [ox, 5 + 1, oz - 1];
    W.setBlock(...side, 0);
    check(`${axis} frame ${w}x${h} with a hole does not light`, W.findPortalFrame(...bottom) === null);
    // clear for the next
    for (let u = -2; u <= w + 1; u++) for (let v = -1; v <= h + 1; v++) W.setBlock(axis === 'x' ? ox + u : ox, 5 + v, axis === 'x' ? oz : oz + u, 0);
  }
}
box('x', 60, 5, 60, 2, 3, true);
check('frame with corners lights too', !!W.findPortalFrame(60, 4, 60));
check('too small (2x2) does not light', (() => { box('x', 90, 5, 60, 2, 2); return W.findPortalFrame(90, 4, 60) === null; })());
check('too big (22x3) does not light', (() => { box('x', 120, 5, 60, 22, 3); return W.findPortalFrame(120, 4, 60) === null; })());
check('clicking something that is not obsidian gives nothing', W.findPortalFrame(0, 1, 0) === null);

// lighting and putting out
const frame = W.findPortalFrame(60, 4, 60);
for (const [x, y, z] of frame.cells) W.setBlock(x, y, z, B.NETHER_PORTAL);
check('portal blocks are not solid', !W.isSolid(60, 6, 60));
check('portal is found near', !!W.findPortalNear(62, 62, 16));
W.setBlock(60, 4, 60, 0);
const gone = W.portalBlocksNear(60, 4, 60);
check('breaking a frame block finds the portal to remove', gone.length === 6, `(${gone.length})`);

// build a way home
const placed = W.buildPortalAt(200, 10, 200);
check('built portal frame lights and is findable', placed.length > 20 && !!W.findPortalNear(200, 200, 16));
check('built portal sits on a platform', W.getBlock(201, 10, 200) === B.OBSIDIAN && W.getBlock(201, 11, 200) === B.NETHER_PORTAL);

// ---- saves ----
W.generateWorld(7, { type: 'flat' });
W.importBlocks([[3, 5, 3, B.GLOWSTONE], [4, 5, 3, B.COBBLE]]);                 // an old save: one flat list
check('old save loads as overworld edits', W.getBlock(3, 5, 3) === B.GLOWSTONE && W.dimension() === 'overworld');
W.setDimension('nether');
check('old save edits are not in the nether', W.getBlock(3, 5, 3) !== B.GLOWSTONE);
W.setBlock(5, 20, 5, B.GLOWSTONE);
const saved = { blocks: W.exportBlocks(), dimBlocks: W.exportOtherBlocks() };
W.generateWorld(7, { type: 'flat' });
W.importBlocks(saved.blocks);
for (const [d, list] of Object.entries(saved.dimBlocks)) W.importBlocks(list, d);
check('overworld edits round trip', W.getBlock(3, 5, 3) === B.GLOWSTONE);
W.setDimension('nether');
check('nether edits round trip', W.getBlock(5, 20, 5) === B.GLOWSTONE);
W.setBlockIn('overworld', 9, 9, 9, B.OBSIDIAN);
W.setDimension('overworld');
check('changes made to another dimension appear when you go there', W.getBlock(9, 9, 9) === B.OBSIDIAN);
check('the End is a real dimension now', W.setDimension('end') === true && W.dimension() === 'end');
W.setDimension('overworld');
check('unknown dimensions are refused', W.setDimension('jupiter') === false && W.dimension() === 'overworld');

// ---- /dimension knows every dimension ----
{
  const { runCommand } = await import('../commands.js');
  const went = [];
  const ctx = { cheats: () => true, dimension: () => 'overworld', setDimension: d => { went.push(d); return true; } };
  const usage = (runCommand('/dimension jupiter', ctx) || []).join(' ');
  check('/dimension lists moon, mars, upside, dream and crystal (and jupiter is not one)', ['moon', 'mars', 'upside', 'dream', 'crystal'].every(d => usage.includes(d)) && went.length === 0);
  for (const d of ['moon', 'mars', 'upside', 'dream', 'crystal']) runCommand('/dimension ' + d, ctx);
  check('each of them can be entered', went.join() === 'moon,mars,upside,dream,crystal', `(${went.join()})`);
}

// ---- recipes, drops ----
check('flint and steel is crafted from iron ingot + flint', (findRecipe([I.IRON_INGOT, I.FLINT, 0, 0], 2, 'hand') || {}).out?.[0] === I.FLINT_STEEL);
check('flint and steel works at the crafting table too', (findRecipe([0, I.FLINT, 0, I.IRON_INGOT, 0, 0, 0, 0, 0], 3, 'crafting') || {}).out?.[0] === I.FLINT_STEEL);

// ---- gravel in the overworld ----
W.generateWorld(1);
let gravel = 0;
for (let x = -80; x < 80; x++) for (let z = -80; z < 80; z++) for (let y = 4; y < 30; y += 1) if (W.getBlock(x, y, z) === B.GRAVEL) gravel++;
check('gravel patches exist in the overworld', gravel > 50, `(${gravel})`);

console.log(failed ? `${failed} FAILED` : 'all nether tests passed');
process.exit(failed ? 1 : 0);
