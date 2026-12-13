// Platform World tests (Node only): the course is deterministic from the seed and always jumpable, has checkpoints about every 40 blocks
// and a goal at the end of each level; the blocks, item, portal kit, dimension, recipe and command are registered.
// THREE_MODULE=/path/to/three.module.js node test/platform.test.mjs (skipped without it)
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';

const three = process.env.THREE_MODULE;
if (!three) { console.log('platform tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS, BLASTPROOF } = await import('../blocks.js');
const { I, itemName, isValidId } = await import('../items.js');
const { RECIPES } = await import('../recipes.js');
const D = await import('../platformdim.js');
const PB = await import('../platformblocks.js');
const { MYTH_DIMS, MYTH_LOOK } = await import('../mythdims.js');
const { runCommand } = await import('../commands.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- ids ----
check('blocks use 621-624', PB.PLAT_B.PLATFORM_FRAME === 621 && PB.PLAT_B.OOPS_BLOCK === 624 && B.GOLD_COIN === 623 && B.PLATFORM_PORTAL === 622);
check('block definitions at those ids', BLOCKS[621].name === 'Platform Portal Frame' && BLOCKS[622].mesh === 'portal' && BLOCKS[623].name === 'Gold Coin' && BLOCKS[624].name === 'Oops Block');
check('Void Block (616) untouched', BLOCKS[616].name === 'Void Block');
check('item 1480 is the Platform Star', I.PLATFORM_STAR === 1480 && itemName(1480) === 'Platform Star' && isValidId(1480));
check('portal blocks are blast-proof', BLASTPROOF.has(B.PLATFORM_FRAME) && BLASTPROOF.has(B.PLATFORM_PORTAL));

// ---- the player's physics match main.js ----
const src = readFileSync(new URL('../main.js', import.meta.url), 'utf8');
const num = n => Number((src.match(new RegExp(`^const ${n} = ([0-9.]+)`, 'm')) || [])[1]);
check('PHYS matches main.js', num('JUMP') === D.PHYS.JUMP && num('WALK') === D.PHYS.WALK && num('GRAVITY') === D.PHYS.GRAVITY, `${num('JUMP')} ${num('WALK')} ${num('GRAVITY')}`);

// ---- the course ----
const SEEDS = [1, 2, 42, 12345, 987654321, -7];
const first = JSON.stringify(D.courseOf(1));
D.courseOf(2); D.courseOf(3); D.courseOf(4); D.courseOf(5); D.courseOf(6);       // push seed 1 out of the cache
check('deterministic from the seed', JSON.stringify(D.courseOf(1)) === first);
check('different seeds, different courses', JSON.stringify(D.courseOf(2)) !== first);

// How far a jump or bounce really carries (no safety margin) and the 0.6 the body overhangs the edges by.
const reach = (v, dy) => D.PHYS.WALK * D.airtime(v, dy);
for (const seed of SEEDS) {
  const c = D.courseOf(seed), tag = `seed ${seed}`;
  check(`${tag}: ${D.LEVELS} levels and ${D.LEVELS} goals`, c.levels.length === D.LEVELS && c.goals.length === D.LEVELS);
  // every link: walk or jump or spring, with the height difference and gap inside what the player can really do (with at least a block to spare)
  let bad = [];
  for (const l of c.links) {
    const a = c.plats[l.a], b = c.plats[l.b];
    if (l.gap !== b.x0 - a.x1 - 1 || l.dy !== b.y - a.y || l.gap < 0) bad.push(['inconsistent', l]);
    const v = l.kind === 'spring' ? D.PHYS.BOUNCE : D.PHYS.JUMP;
    if (l.dy > (l.kind === 'spring' ? 3 : 1)) bad.push(['too high', l]);
    if (l.gap + 1.0 > reach(v, l.dy) + 1e-9 && l.gap > 0) bad.push(['too wide', l, reach(v, l.dy)]);
    if (l.gap > 4) bad.push(['gap over 4', l]);
    if (l.kind !== 'spring' && l.gap > 3) bad.push(['gap over 3', l]);
  }
  check(`${tag}: all ${c.links.length} jumps are possible`, bad.length === 0, JSON.stringify(bad[0] || ''));
  // every platform is linked from the one before, in order
  const chain = c.links.every((l, i) => l.a === i && l.b === i + 1) && c.links.length === c.plats.length - 1;
  check(`${tag}: one unbroken route`, chain);
  // heights stay inside the band and the castle fits under the sky
  check(`${tag}: heights ok`, c.plats.every(p => p.y >= D.YMIN && p.y <= D.YMAX) && D.YMAX + 12 < W.H);
  // the lowest platform is above the fall line
  check(`${tag}: fall line below every platform`, c.plats.every(p => p.y - 1 > D.FALL_Y + 4));
  // checkpoints: the start, one about every 40 blocks, one after every goal
  const cps = c.checkpoints, gaps = cps.slice(1).map((k, i) => k.x - cps[i].x);
  check(`${tag}: checkpoints ${cps.length}, none more than 60 apart`, cps.length >= D.LEVELS * 3 && Math.max(...gaps) <= 60 && gaps.every(g => g > 0), `max ${Math.max(...gaps).toFixed(1)}`);
  // each checkpoint stands on a platform
  check(`${tag}: checkpoints on platforms`, cps.every(k => c.plats.some(p => k.x >= p.x0 && k.x <= p.x1 + 1 && p.y + 1 === k.y)));
  // goals in order, the level numbers line up, levels get longer
  check(`${tag}: goals in order`, c.goals.every((g, i) => g.level === i + 1 && (i === 0 || g.x > c.goals[i - 1].x)));
  const lens = c.levels.map((l, i) => l.goalX - (i ? c.levels[i - 1].goalX : 3));
  check(`${tag}: levels get longer`, lens.every((n, i) => i === 0 || n >= lens[i - 1] - 30) && lens[lens.length - 1] > lens[0], lens.map(n => Math.round(n)).join(','));
  check(`${tag}: coins on every level`, c.levels.every(l => l.coins >= 10), c.levels.map(l => l.coins).join(','));
  // hazards: one block wide, with room to run up and land on both sides, never near a checkpoint
  const hz = [...new Set(c.hazards.map(h => h.x))].sort((a, b) => a - b);
  let hbad = null;
  for (const h of c.hazards) {
    const p = c.plats.find(q => h.x >= q.x0 && h.x <= q.x1 && q.y + 1 === h.y);
    if (!p || p.kind !== 'hazard') { hbad = ['no hazard platform', h]; break; }
    const near = c.hazards.filter(o => o !== h && o.y === h.y && Math.abs(o.x - h.x) < 4);
    if (h.x - p.x0 < 3 || p.x1 - h.x < 3 || near.length) { hbad = ['no room', h]; break; }
    if (c.hazards.some(o => o !== h && o.x === h.x && o.y !== h.y)) { hbad = ['shared column', h]; break; }
  }
  check(`${tag}: ${hz.length} hazards, each with room to jump`, !hbad && hz.length >= 5, JSON.stringify(hbad || ''));
  // you can clear an Oops Block (0.45 high): above that height long enough to cross it plus the body
  const above = (v, h) => { const disc = v * v - 2 * D.PHYS.GRAVITY * h; return disc < 0 ? 0 : 2 * Math.sqrt(disc) / D.PHYS.GRAVITY; };
  check(`${tag}: a normal jump clears an Oops Block with a block to spare`, above(D.PHYS.JUMP, D.HAZARD_H) * D.PHYS.WALK >= 1 + 0.7 + 1);
  // the lane has nothing solid in it above a platform except hazards and coins (flags and the castle are behind it)
  const inLane = [...c.boxes].filter(b => b.id !== 0 && b.z1 >= 0);
  check(`${tag}: flags and castle are out of the lane`, inLane.length === 0, JSON.stringify(inLane[0] || ''));
  // coins are in the air in the lane, not inside blocks
  const solid = new Set();
  const put = (x, y, z, id) => { if (id) solid.add(`${x},${y},${z}`); else solid.delete(`${x},${y},${z}`); };
  D.platformChunk(seed, 0, 0, 16, put);                       // (just checks the chunk function runs; the real check is below)
  check(`${tag}: no coin inside a platform`, c.coins.every(k => !c.plats.some(p => k.x >= p.x0 && k.x <= p.x1 && k.z >= p.z0 && k.z <= p.z1 && k.y <= p.y && k.y > p.y - p.thick)));
}

// ---- the chunks ----
{
  const c = D.courseOf(1), cells = new Map();
  for (let cx = -1; cx <= 6; cx++) for (let cz = -1; cz <= 1; cz++) D.platformChunk(1, cx * 16, cz * 16, 16, (x, y, z, id) => { if (y >= 0 && y < W.H) cells.set(`${x},${y},${z}`, id); });
  const at = (x, y, z) => cells.get(`${x},${y},${z}`) || 0;
  const s = c.plats[0];
  check('start platform is solid in all 4 lanes', [-1, 0, 1, 2].every(z => at(8, D.START_Y, z) !== 0) && at(8, D.START_Y, 3) === 0 && at(8, D.START_Y, -2) === 0);
  check('no ground below the start', at(8, D.START_Y - 5, 1) === 0 && at(8, 1, 1) === 0);
  check('the return portal is in the start platform (frame blocks and a lit portal in the lane)',
    at(0, D.START_Y + 1, 1) === B.PLATFORM_PORTAL && at(0, D.START_Y + 3, 0) === B.PLATFORM_PORTAL && at(0, D.START_Y + 1, -1) === B.PLATFORM_FRAME && at(0, D.START_Y + 4, 1) === B.PLATFORM_FRAME);
  check('arrival is on the platform, in the lane, in front of the portal', D.ARRIVAL.x > D.PORTAL_X + 1 && D.ARRIVAL.y === D.START_Y + 1 && D.ARRIVAL.z === D.LANE_Z && at(Math.floor(D.ARRIVAL.x), D.START_Y, 1) !== 0);
  let coins = 0, oops = 0, slime = 0;
  for (const [k, id] of cells) { if (id === B.GOLD_COIN) coins++; if (id === B.OOPS_BLOCK) oops++; if (id === B.SLIME_BLOCK) slime++; }
  check('the first chunks have coins and Oops Blocks', coins > 10 && oops > 0, `${coins} ${oops} ${slime}`);
  check('every course has Slime Block springs (and the spring jumps are checked above)', SEEDS.every(sd => D.courseOf(sd).links.filter(l => l.kind === 'spring').length >= 3 && D.courseOf(sd).marks.some(m => m.id === B.SLIME_BLOCK)));
  // chunk edges: the same blocks no matter how the course is cut into chunks
  const whole = new Map();
  D.platformChunk(1, 32, 0, 16, (x, y, z, id) => whole.set(`${x},${y},${z}`, id));
  const halves = new Map();
  D.platformChunk(1, 32, 0, 8, (x, y, z, id) => halves.set(`${x},${y},${z}`, id));
  D.platformChunk(1, 40, 0, 8, (x, y, z, id) => halves.set(`${x},${y},${z}`, id));
  let same = true;
  for (const [k, id] of halves) { const x = Number(k.split(',')[0]), z = Number(k.split(',')[2]); if (z >= 0 && z < 16 && x >= 32 && x < 48 && whole.get(k) !== id && id) same = false; }
  check('a chunk is the same however it is cut', same);
}

// ---- the world ----
W.generateWorld(7);
check('platform is a dimension', W.DIMENSIONS.includes('platform') && MYTH_DIMS.includes('platform') && !!MYTH_LOOK.platform);
check('portal kit', W.DIM_KITS.platform.frame === B.PLATFORM_FRAME && W.FRAME_DIMS.get(B.PLATFORM_FRAME) === 'platform' && W.PORTAL_DIMS.get(B.PLATFORM_PORTAL) === 'platform');
check('setDimension(platform)', W.setDimension('platform') === true && W.dimension() === 'platform');
{
  const a = D.ARRIVAL;
  W.getBlock(Math.floor(a.x), D.START_Y, 1);
  check('the world has the start platform and the portal', W.getBlock(Math.floor(a.x), D.START_Y, 1) !== 0 && W.getBlock(0, D.START_Y + 1, 1) === B.PLATFORM_PORTAL);
  check('standing room above the platform', W.getBlock(Math.floor(a.x), D.START_Y + 1, 1) === 0 && W.getBlock(Math.floor(a.x), D.START_Y + 2, 1) === 0);
  const g = D.courseOf(7).goals[0];
  check('the first goal has a flag in the world', W.getBlock(Math.floor(g.x), g.y, D.Z0) === B.FENCE);
  const k = D.courseOf(7).checkpoints.find(q => q.cloth);
  check('a checkpoint flag is red cloth', W.getBlock(k.cloth.x0, k.cloth.y0, k.cloth.z0) === B.WOOL_RED);
  W.setDimension('overworld');
}

// ---- the recipe and the command ----
const rec = RECIPES.find(r => r.out && r.out[0] === B.PLATFORM_FRAME);
check('Platform Portal Frame recipe: gold and slime, 4 frames', !!rec && rec.station === 'hand' && rec.out[1] === 4 && Object.values(rec.key).includes(I.GOLD_INGOT) && Object.values(rec.key).includes(I.SLIMEBALL));
{
  const calls = [];
  const ctx = { cheats: () => true, platform: n => calls.push(n), dimension: () => 'overworld', setDimension: d => calls.push(d) };
  check('/platform goes there', runCommand('/platform', ctx).join(' ').includes('Platform World') && calls[0] === 0);
  check('/platform 3 starts at level 3', runCommand('/platform 3', ctx).join(' ').includes('level 3') && calls[1] === 3);
  check('/platform 99 is refused', runCommand('/platform 99', ctx).join(' ').includes('Usage') && calls.length === 2);
  check('/dimension platform works', runCommand('/dimension platform', ctx).join(' ').includes('Platform World') && calls[2] === 'platform');
  check('/platform needs cheats', runCommand('/platform', { ...ctx, cheats: () => false }).join(' ').includes('Cheats are off'));
}

// ---- the game side (no browser): steering, camera view cycle, saving ----
{
  const { createPlatform } = await import('../platformgame.js');
  globalThis.document = { createElement: () => ({ style: {}, set textContent(v) {} }), body: { appendChild() {} } };
  let dim = 'platform';
  const body = { pos: { x: 6, y: 25, z: 1, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, vel: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, onGround: true };
  const P = createPlatform({ dim: () => dim, seed: () => 7, body: () => body, dead: () => false, flying: () => false, gamemode: () => 'survival',
    getBlock: (x, y, z) => W.getBlock(x, y, z), change() {}, toast() {}, teleport: (x, y, z) => body.pos.set(x, y, z), addItem() {}, burst() {} });
  W.setDimension('platform');
  P.update(0.016);
  check('side view starts on arrival', P.side());
  check('right and up move +X, left and down move -X', P.steer({ KeyD: true }, { x: 0, y: 0 }).wx === 1 && P.steer({ KeyW: true }, { x: 0, y: 0 }).wx === 1
    && P.steer({ ArrowLeft: true }, { x: 0, y: 0 }).wx === -1 && P.steer({}, { x: 0, y: 0 }).wx === 0);
  check('touch joystick: push right or up runs right, left or down runs left', P.steer({}, { x: 0.8, y: 0 }).wx > 0.5 && P.steer({}, { x: 0, y: -0.9 }).wx > 0.5 && P.steer({}, { x: -0.8, y: 0 }).wx < -0.5 && P.steer({}, { x: 0, y: 0.9 }).wx < -0.5);
  check('the lane keeps z', (body.pos.z = 5, P.lane(body), body.pos.z === D.LANE_Z));
  check('the View button cycles side, first person, third person, side', P.cycleView(false) === false && !P.side() && P.cycleView(false) === true && P.cycleView(true) === false && P.side());
  const cam = P.cameraPose(body.pos, 0.016);
  check('the side camera looks along -Z from the +Z side, so +X is to the right', cam.z > D.LANE_Z + 5 && cam.lz === D.LANE_Z && Math.abs(cam.x - body.pos.x) < 3);
  check('Survival cannot edit the course, Creative can', P.noEdit('survival') === true && P.noEdit('creative') === false);
  body.pos.set(6, 3, 1); P.update(0.016);
  check('falling brings you back to the checkpoint', body.pos.y > 20 && body.pos.x === 6.5);
  const st = P.exportState();
  const Q = createPlatform({ dim: () => dim, seed: () => 7, body: () => body, dead: () => false, flying: () => false, gamemode: () => 'survival', getBlock: () => 0, change() {}, toast() {}, teleport() {}, addItem() {}, burst() {} });
  Q.importState(JSON.parse(JSON.stringify({ ...st, coins: [1, 2, -4, 'x'], best: 99 })));
  check('state loads safely', JSON.stringify(Q.exportState().coins) === '[1,2]' && Q.exportState().best === D.LEVELS);
  W.setDimension('overworld');
}

console.log(failed ? `${failed} FAILED` : 'all platform tests passed');
process.exit(failed ? 1 : 0);
