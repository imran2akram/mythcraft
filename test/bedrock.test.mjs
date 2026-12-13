// Bedrock Dimension tests (Node only): the terrain is all bedrock family, the golem's reach is 5, armour breaking, tool shattering,
// full Bedrock Armour protection, ids, recipes, spawn cap and the golem mob.
// THREE_MODULE=/path/to/three.module.js node test/bedrock.test.mjs (skipped without it)
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('bedrock tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS, UNBREAKABLE } = await import('../blocks.js');
const { I, TOOLS } = await import('../items.js');
const { findRecipe, RECIPES } = await import('../recipes.js');
const F = await import('../fighting.js');
const D = await import('../bedrockdim.js');
const M = await import('../bedrockmob.js');
const BB = await import('../bedrockblocks.js');
const { MOBS } = await import('../mobs.js');
const MD = await import('../mythdims.js');
const T = await import('../timelogic.js');
const { TI } = await import('../toolitems.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- ids ----
check('blocks are 617-620 and items 1472-1477', [B.BEDROCK_FRAME, B.BEDROCK_PORTAL, B.GLOWING_BEDROCK, B.BEDROCK_BRICKS].join() === '617,618,619,620' && I.BEDROCK_SHARD === 1472 && I.BEDROCK_SWORD === 1477);
check('every new block has a definition', [617, 618, 619, 620].every(id => BLOCKS[id] && BLOCKS[id].name) && BLOCKS[B.GLOWING_BEDROCK].mesh === 'glow' && BLOCKS[B.BEDROCK_PORTAL].mesh === 'portal');
check('build height matches the world', D.BUILD_HEIGHT === W.H && D.GOLEM_HEIGHT === W.H);

// ---- the dimension ----
check('it is a dimension with a portal kit', W.DIMENSIONS.includes('bedrock') && W.FRAME_DIMS.get(B.BEDROCK_FRAME) === 'bedrock' && W.PORTAL_DIMS.get(B.BEDROCK_PORTAL) === 'bedrock' && MD.MYTH_LOOK.bedrock.sky < 0x404040);
W.generateWorld(11); W.setDimension('bedrock');
const family = new Set(D.bedrockFamily());
let solid = 0, other = 0, glow = 0, tallest = 0;
for (let x = -80; x < 80; x += 1) for (let z = -80; z < 80; z += 2) for (let y = 0; y < W.H; y++) {
  const id = W.getBlock(x, y, z);
  if (!id) continue;
  solid++; tallest = Math.max(tallest, y);
  if (!family.has(id)) other++;
  if (id === B.GLOWING_BEDROCK) glow++;
}
check('everything is made of bedrock, glowing bedrock or bedrock bricks', solid > 20000 && other === 0, `(${solid} blocks, ${other} others)`);
check('there is some light (glowing bedrock) and the crazy shapes reach high', glow > 50 && tallest > 30, `(glow ${glow}, tallest ${tallest})`);
check('the ground is at a sensible height', (() => { for (let i = 0; i < 40; i++) { const h = D.bedrockHeight(11, i * 7, i * 13); if (h < 12 || h > 30) return false; } return true; })());
check('the generator is deterministic', (() => { const a = []; D.bedrockChunk(5, 0, 0, 16, (x, y, z, id) => a.push(id)); const b = []; D.bedrockChunk(5, 0, 0, 16, (x, y, z, id) => b.push(id)); return a.length > 100 && a.join() === b.join(); })());
W.setDimension('overworld');

// ---- reach ----
check('the reach is 5 blocks', D.GOLEM_REACH === 5);
check('a player 5 blocks from the body edge is hit, 5.5 is not', D.golemCanReach(D.GOLEM_HALF + 5, 0) && !D.golemCanReach(D.GOLEM_HALF + 5.5, 0));
check('a player far above the hands is safe', !D.golemCanReach(D.GOLEM_HALF + 1, D.GOLEM_ARM_SPAN + 5) && D.golemCanReach(D.GOLEM_HALF + 1, 10));

// ---- armour ----
const piece = tier => ({ tier, unbreakable: false });
const bed = piece('bedrock');
let r = D.golemStrike([piece('diamond'), piece('iron'), null, piece('netherite')]);
check('non-bedrock armour all breaks, then the hit is an instant defeat', r.broken.join() === '0,1,3' && r.outcome === 'kill' && !r.full);
r = D.golemStrike([bed, bed, bed, bed]);
check('full Bedrock Armour does not break and the hit is only a big one', r.broken.length === 0 && r.outcome === 'big' && r.full);
r = D.golemStrike([bed, piece('diamond'), bed, bed]);
check('partial Bedrock Armour: the other pieces break and it is still an instant defeat', r.broken.join() === '1' && r.outcome === 'kill');
r = D.golemStrike([bed, null, bed, bed]);
check('a missing piece is not full armour', r.outcome === 'kill' && r.broken.length === 0);
check('unbreakable (Material Forge bedrock) armour counts', D.armourSurvives({ tier: 'mat', unbreakable: true }) && !D.armourSurvives({ tier: 'mat', unbreakable: false }) && !D.armourSurvives(null));
check('the big hit is 6 hearts and the message names the huge number', D.BIG_HIT === 12 && D.hitMessage() === 'The Bedrock Golem hit you for 1,000,000,000,000,000,000,000 hearts!' && Number(D.GOLEM_HEARTS.replace(/,/g, '')) === 1e6 * 1e15);

// Bedrock Armour in the real tables: better than netherite, never wears out
const pts = id => F.armorOf(id).points;
check('Bedrock Armour is the top tier and never wears out', [0, 1, 2, 3].every(i => F.armorOf(I.BEDROCK_HELMET + i).tier === 'bedrock' && pts(I.BEDROCK_HELMET + i) > pts(I.NETHERITE_HELMET + i) && F.armorOf(I.BEDROCK_HELMET + i).maxDur === 0)
  && !F.wear({ id: I.BEDROCK_CHESTPLATE, count: 1 }, 50) && F.armorPoints([...Array(4)].map((_, i) => ({ id: I.BEDROCK_HELMET + i, count: 1 }))) > 22);
check('armour toughness is a number', Number.isFinite(F.armorToughness([{ id: I.BEDROCK_HELMET, count: 1 }])));

// ---- tools ----
check('iron, diamond and netherite swords shatter; a fist does nothing', ['IRON_SWORD', 'DIAMOND_SWORD', 'NETHERITE_SWORD'].every(k => TOOLS[I[k]] && D.weaponShatters(TOOLS[I[k]])) && !D.weaponShatters(null) && !D.golemTakesHit(null));
check('every normal tool breaks, including pickaxes', [...Object.keys(TOOLS)].filter(id => Number(id) !== I.BEDROCK_SWORD && !TOOLS[id].bedrock).every(id => D.weaponShatters(TOOLS[id]) === (TOOLS[id].tier < 6)));
check('the Bedrock Blade is tier 6, survives and hurts a golem', TOOLS[I.BEDROCK_SWORD].tier === 6 && !D.weaponShatters(TOOLS[I.BEDROCK_SWORD]) && D.golemTakesHit(TOOLS[I.BEDROCK_SWORD]));
check('anything better than bedrock (tier 7, unbreakable) is safe too', !D.weaponShatters({ kind: 'sword', tier: 7 }) && !D.weaponShatters({ kind: 'sword', tier: 5, unbreakable: true }));

// ---- the mob ----
const g = MOBS.bedrock_golem;
check('the golem is as tall as the build height, a handful of boxes, and hostile', g && g.h === W.H && g.parts.length <= 12 && g.parts.length >= 8 && !g.passive && !g.friendly && g.bedrock);
check('the model reaches the top of the build height', Math.max(...g.parts.map(p => p[4] + p[1] / 2)) >= W.H - 0.01 && Math.max(...g.parts.map(p => p[4] + p[1] / 2)) <= W.H + 0.5);
check('at most 3 golems, and not close together', D.GOLEM_CAP === 3 && !D.canSpawnGolem(3, 999) && D.canSpawnGolem(2, 80) && !D.canSpawnGolem(1, 20));
const spots = [];
const fake = () => { const golems = []; for (let i = 0; i < 12; i++) { const s = M.golemSpawnSpot({ x: i * 3, y: 20, z: 0 }, golems, { rnd: Math.random, seed: 3, standable: () => true, clear: () => true }); if (s) golems.push({ pos: s }); } return golems; };
check('the spawner never goes over the cap', fake().length <= 3);
// a step: it walks slowly and strikes only after the wind-up, in reach
const mk = () => ({ def: g, pos: { x: 0, y: 20, z: 0, copy() {} }, vel: { x: 0, y: 0, z: 0 }, group: { rotation: { y: 0 }, position: { copy() {} }, children: [], userData: { mats: [] } }, height: 48, onGround: true, hurt: 0, atkCd: 0, knockT: 0, fearT: 0, slowT: 0 });
let hits = 0;
const step = (m, hd, dt, opts = {}) => M.golemStep(m, dt, { dx: hd, dz: 0, dy: 0, hd, callbacks: { onBedrockHit: () => { hits++; } }, opts, moveBody: () => {} });
const m1 = mk(); step(m1, 6, 0.1); const sp = Math.abs(m1.vel.x);
check('it walks slowly', sp > 0 && sp < 2.5, `(${sp})`);
for (let i = 0; i < 40; i++) step(m1, D.GOLEM_HALF + 3, 0.1);
check('in reach it strikes once after the wind-up, then waits', hits === 1 && m1.atkCd > 0, `(${hits})`);
hits = 0; const m2 = mk();
for (let i = 0; i < 40; i++) step(m2, D.GOLEM_HALF + 8, 0.1);
check('out of reach it never strikes', hits === 0);
hits = 0; const m3 = mk();
for (let i = 0; i < 40; i++) step(m3, D.GOLEM_HALF + 3, 0.1, { peaceful: true });
check('Peaceful: it does nothing', hits === 0);
hits = 0; const m4 = mk(); step(m4, D.GOLEM_HALF + 3, 0.1); m4.bgOpen = true; step(m4, D.GOLEM_HALF + 3, 0.1);
check('the hit gate closes again each frame', m4.bgOpen === false);

// ---- recipes ----
const make = (grid, size = 3) => findRecipe(grid, size, 'crafting');
check('Bedrock Armour and the Blade have recipes from shards', [I.BEDROCK_HELMET, I.BEDROCK_CHESTPLATE, I.BEDROCK_LEGGINGS, I.BEDROCK_BOOTS, I.BEDROCK_SWORD].every(id => RECIPES.some(r2 => r2.out[0] === id && JSON.stringify(r2.key).includes(String(I.BEDROCK_SHARD)))));
check('the Bedrock Portal Frame is made from obsidian and a Netherite Ingot', RECIPES.some(r2 => r2.out[0] === B.BEDROCK_FRAME && r2.key.O === B.OBSIDIAN && r2.key.N === I.NETHERITE_INGOT));
void make;

// ---- mining ----
check('Glowing Bedrock and Bedrock Bricks are unbreakable like Bedrock (a Netherite Pickaxe breaks Bedrock only)', UNBREAKABLE.has(B.GLOWING_BEDROCK) && UNBREAKABLE.has(B.BEDROCK_BRICKS) && !UNBREAKABLE.has(B.BEDROCK_FRAME));


// ---- Time Shards and the Time Machine ----
check('Time Shard and Time Machine ids are 1484 and 1485', I.TIME_SHARD === 1484 && I.TIME_MACHINE === 1485);
check('the Time Machine is 8 Time Shards around a Clock', RECIPES.some(r2 => r2.out[0] === I.TIME_MACHINE && r2.pattern.join() === 'SSS,SCS,SSS' && r2.key.S === I.TIME_SHARD && r2.key.C === TI.CLOCK));
const h = T.newHistory();
for (let i = 0; i < 700; i++) T.recordSnap(h, 0.5, { dim: 'overworld', x: i, y: 5, z: 0, health: 20 - (i % 5), food: 18 });
check('one snapshot a second, at most 301 kept', h.snaps.length === 301, `(${h.snaps.length})`);
const tgt = T.rewindTarget(h, 30);
check('rewind goes back 30 seconds, with health and food', tgt && !tgt.short && h.snaps[h.snaps.length - 1].x - tgt.snap.x === 30 * 2 && tgt.snap.food === 18 && tgt.snap.health > 0);
T.recordSnap(h, 1, { dim: 'nether', x: 1, y: 1, z: 1, health: 5, food: 5 });
check('a new dimension starts a new history', h.snaps.length <= 1 && h.dim === 'nether');
const cd = T.newCooldowns();
check('cooldowns are 10 (rewind, then scaled), 90, 30 and 30 seconds', T.POWERS.rewind.cooldown === 10 && T.POWERS.freeze.cooldown === 90 && T.POWERS.skip.cooldown === 30 && T.POWERS.longago.cooldown === 30);
T.startCooldown(cd, 'rewind'); cd.rewind = 60;
check('a power is not ready until its cooldown ran out, and the others are not affected', !T.ready(cd, 'rewind') && T.ready(cd, 'freeze') && (T.tickCooldowns(cd, 59), !T.ready(cd, 'rewind')) && (T.tickCooldowns(cd, 1), T.ready(cd, 'rewind')));
check('freeze is 32 blocks for 10 seconds', T.FREEZE_RADIUS === 32 && T.FREEZE_SECONDS === 10);

console.log(failed ? `${failed} bedrock test(s) FAILED` : 'all bedrock tests passed');
process.exit(failed ? 1 : 0);
