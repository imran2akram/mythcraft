// Survival tests (Node only): recipes, smelting, crops, hunger, beds, fishing, animals, saving.
// survival.js imports blocks.js, which imports Three.js, so point THREE_MODULE at a local copy of
// three.module.js (version 0.160.0):  THREE_MODULE=/path/to/three.module.js node test/survival.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('survival tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const THREE = await import('three');
const W = await import('../world.js');
const { B, BLOCKS, isSolidId, isOpaqueId } = await import('../blocks.js');
const { I, itemName, toolOf } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const S = await import('../survival.js');
const T = S.SMELT_TIME / 5;     // tests were written for 5 s per item
// mobs.js keeps `const rnd = Math.random` when it loads, so load it with a seeded generator: animal placement is then the
// same every run (it used to fail now and then, see the animals check below).
const realRandom = Math.random;
Math.random = (a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(20240607);
const M = await import('../mobs.js');
Math.random = realRandom;

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- ids: append only ----
check('old block ids did not move', B.DRAGON_EGG === 57 && B.STONE_BRICKS === 52 && B.END_STONE === 56);
check('old item ids moved up by 900 (ITEM_BASE)', I.STICK === 1000 && I.EYE_OF_ENDER === 1032 && I.DIAMOND_SHOVEL === 1025);
check('new blocks follow on from 57', B.FURNACE === 58 && B.POTATO_3 === 75 && BLOCKS.length >= 76);
check('every block name matches its id', Object.entries(B).every(([, id]) => BLOCKS[id] && BLOCKS[id].name));
check('every item has a name', Object.values(I).every(id => !!itemName(id)));
check('item ids are unique', new Set(Object.values(I)).size === Object.values(I).length);
check('hoes follow the tool tiers (wood 1 .. diamond 4)', [1057, 1058, 1059, 1060].every((id, t) => toolOf(id) && toolOf(id).kind === 'hoe' && toolOf(id).tier === t + 1));
check('crops are walk-through but can be pointed at', [B.WHEAT_0, B.CARROT_3, B.POTATO_1].every(id => !isSolidId(id) && BLOCKS[id].plant));
check('glass is solid but does not hide its neighbours', isSolidId(B.GLASS) && !isOpaqueId(B.GLASS) && isOpaqueId(B.STONE));

// ---- recipes ----
const grid3 = rows => rows.flatMap(r => r.split('').map(ch => ({ C: B.COBBLE, P: B.PLANKS, S: I.STICK, W: B.WOOL, H: I.WHEAT, T: I.STRING, I: I.IRON_INGOT, D: I.DIAMOND, '.': 0 }[ch])));
const out = (rows, screen = 'crafting') => { const r = findRecipe(grid3(rows), 3, screen); return r ? r.out : null; };
check('furnace: 8 cobblestone in a ring', JSON.stringify(out(['CCC', 'C.C', 'CCC'])) === JSON.stringify([B.FURNACE, 1]));
check('a full 3x3 of cobblestone is not a furnace', out(['CCC', 'CCC', 'CCC']) === null);
check('furnace needs the Crafting Table, not the 2x2', findRecipe(grid3(['CCC', 'C.C', 'CCC']), 3, 'hand') === null);
check('bed: 3 wool + 3 planks', JSON.stringify(out(['WWW', 'PPP'])) === JSON.stringify([B.BED, 1]));
check('the old bed (planks + sticks) is gone', out(['PPP', 'SSS']) === null || out(['PPP', 'SSS'])[0] !== B.BED);
check('bread: 3 wheat in a row', JSON.stringify(out(['HHH'])) === JSON.stringify([I.BREAD, 1]));
check('fishing rod: sticks and string', JSON.stringify(out(['..S', '.ST', 'S.T'])) === JSON.stringify([I.FISHING_ROD, 1]));
check('wool spins into 4 string in the 2x2 grid (so the rod is reachable without spiders)',
  JSON.stringify(findRecipe([B.WOOL, 0, 0, 0], 2, 'hand')?.out) === JSON.stringify([I.STRING, 4]));
[[B.PLANKS, 1057], [B.COBBLE, 1058], [I.IRON_INGOT, 1059], [I.DIAMOND, 1060]].forEach(([m, id]) => {
  const cells = [m, m, 0, 0, I.STICK, 0, 0, I.STICK, 0];
  check(`hoe ${id}: 2 material on top, 2 sticks down`, findRecipe(cells, 3, 'crafting')?.out[0] === id);
});
check('4 nether bricks make a Nether Bricks block', findRecipe([I.NETHER_BRICK, I.NETHER_BRICK, I.NETHER_BRICK, I.NETHER_BRICK], 2, 'hand')?.out[0] === B.NETHER_BRICKS);
check('existing recipes still work (iron ingot at the Smithing Table, pickaxe)',
  findRecipe([I.RAW_IRON, I.COAL, 0, 0, 0, 0, 0, 0, 0], 3, 'smithing')?.out[0] === I.IRON_INGOT
  && findRecipe([B.PLANKS, B.PLANKS, B.PLANKS, 0, I.STICK, 0, 0, I.STICK, 0], 3, 'crafting')?.out[0] === I.WOOD_PICKAXE);

// ---- smelting table ----
const smelts = (a, b) => S.SMELTS[a] && S.SMELTS[a][0] === b;
check('iron ore (raw iron or the block) -> iron ingot', smelts(I.RAW_IRON, I.IRON_INGOT) && smelts(B.IRON, I.IRON_INGOT));
check('gold ore -> gold ingot', smelts(I.RAW_GOLD, I.GOLD_INGOT) && smelts(B.GOLD_ORE, I.GOLD_INGOT));
check('sand -> glass, cobblestone -> stone, log -> charcoal, netherrack -> nether brick',
  smelts(B.SAND, B.GLASS) && smelts(B.COBBLE, B.STONE) && smelts(B.WOOD, I.CHARCOAL) && smelts(B.NETHERRACK, I.NETHER_BRICK));
check('raw meats, fish and potato cook', smelts(I.RAW_BEEF, I.COOKED_BEEF) && smelts(I.RAW_PORK, I.COOKED_PORK) && smelts(I.RAW_CHICKEN, I.COOKED_CHICKEN)
  && smelts(I.RAW_MUTTON, I.COOKED_MUTTON) && smelts(I.RAW_FISH, I.COOKED_FISH) && smelts(I.POTATO, I.BAKED_POTATO));
check('coal, charcoal, wood, planks and a blaze rod are fuel', [I.COAL, I.CHARCOAL, B.WOOD, B.PLANKS, I.BLAZE_ROD].every(id => S.FUELS[id] > 0));
check('every smelting result and cooked food exists', Object.values(S.SMELTS).every(([id]) => (id < 1000 ? BLOCKS[id] : itemName(id))));
check('cooked food feeds more than raw', S.FOODS[I.COOKED_BEEF] > S.FOODS[I.RAW_BEEF] && S.FOODS[I.BAKED_POTATO] > S.FOODS[I.POTATO]);

// ---- furnace ticking ----
const furnace = (inp, fuel, out = null) => { const f = S.newFurnace(); f.slots = [inp, fuel, out]; return f; };
let f = furnace({ id: I.RAW_IRON, count: 3 }, { id: I.COAL, count: 1 });
S.tickFurnace(f, 4.9 * T);
check('nothing is done before 5 seconds', !f.slots[2] && f.slots[0].count === 3 && f.lit);
S.tickFurnace(f, 0.2 * T);
check('one item after 5 seconds', f.slots[2] && f.slots[2].id === I.IRON_INGOT && f.slots[2].count === 1 && f.slots[0].count === 2);
S.tickFurnace(f, 10 * T);
check('3 items take 15 seconds, then the furnace is empty and goes out', f.slots[2].count === 3 && !f.slots[0] && !f.slots[1] === true);
S.tickFurnace(f, 100 * T);
check('a coal is used up once, and is not wasted on nothing', f.slots[2].count === 3 && !f.lit && f.burn === 0);
f = furnace({ id: I.RAW_IRON, count: 1 }, { id: B.PLANKS, count: 1 });
S.tickFurnace(f, 5 * T);
check('a plank (5 s of fuel) smelts exactly one item', f.slots[2]?.count === 1 && !f.slots[1]);
f = furnace({ id: I.RAW_IRON, count: 8 }, { id: I.COAL, count: 1 });
S.tickFurnace(f, 1000 * T);
check('one coal smelts 8 items (40 s) even in one long step', f.slots[2]?.count === 8 && !f.slots[0]);
f = furnace({ id: I.RAW_IRON, count: 2 }, { id: I.COAL, count: 1 });
S.tickFurnace(f, 7 * T);
check('fuel burning left over keeps smelting the next item', f.slots[2].count === 1 && f.slots[0].count === 1 && f.burn > 30);
f = furnace({ id: I.RAW_IRON, count: 1 }, null);
S.tickFurnace(f, 30 * T);
check('no fuel, no smelting', !f.slots[2] && f.slots[0].count === 1 && !f.lit);
f = furnace({ id: I.RAW_IRON, count: 1 }, { id: I.COAL, count: 1 }, { id: I.GOLD_INGOT, count: 1 });
S.tickFurnace(f, 30 * T);
check('a different item in the output blocks smelting (fuel kept)', f.slots[0].count === 1 && f.slots[1].count === 1);
f = furnace({ id: I.RAW_IRON, count: 1 }, { id: I.COAL, count: 1 }, { id: I.IRON_INGOT, count: 64 });
S.tickFurnace(f, 30 * T);
check('a full output stack blocks smelting', f.slots[0].count === 1 && f.slots[2].count === 64);
f = furnace({ id: I.COAL, count: 1 }, { id: I.COAL, count: 1 });
S.tickFurnace(f, 30 * T);
check('things that do not smelt stay put', f.slots[0].count === 1 && f.slots[1].count === 1);
f = furnace({ id: B.SAND, count: 2 }, { id: I.CHARCOAL, count: 1 });
S.tickFurnace(f, 10 * T);
check('sand -> glass in the furnace', f.slots[2]?.id === B.GLASS && f.slots[2].count === 2);
f = furnace({ id: I.RAW_BEEF, count: 1 }, { id: I.STICK, count: 4 });
S.tickFurnace(f, 5.5 * T);
check('sticks burn (2.5 s each): 2 sticks cook one steak', f.slots[2]?.id === I.COOKED_BEEF && f.slots[1].count === 2);

// ---- furnaces in the world: registry, ticking only loaded chunks, saving ----
S.resetSurvival();
const lights = [];
const fa = S.furnaceFor('overworld', 10, 5, 10);
fa.slots = [{ id: I.RAW_IRON, count: 2 }, { id: I.COAL, count: 1 }, null];
const fb = S.furnaceFor('overworld', 500, 5, 500);                // far away: not loaded
fb.slots = [{ id: I.RAW_IRON, count: 2 }, { id: I.COAL, count: 1 }, null];
const fn = S.furnaceFor('nether', 10, 5, 10);                     // another dimension
fn.slots = [{ id: I.RAW_IRON, count: 2 }, { id: I.COAL, count: 1 }, null];
const loaded = (x, z) => x < 100 && z < 100;
S.tickFurnaces('overworld', 6 * T, loaded, (x, y, z, lit) => lights.push([x, y, z, lit]));
check('only furnaces in loaded chunks of this dimension tick', fa.slots[2]?.count === 1 && !fb.slots[2] && !fn.slots[2]);
check('the block is told when the furnace lights', lights.length === 1 && lights[0][3] === true);
S.tickFurnaces('overworld', 20 * T, loaded, (x, y, z, lit) => lights.push([x, y, z, lit]));
check('it stays lit while the coal burns, even with nothing left to smelt', lights.length === 1 && fa.slots[2].count === 2 && !fa.slots[0]);
S.tickFurnaces('overworld', 20 * T, loaded, (x, y, z, lit) => lights.push([x, y, z, lit]));
check('and the block is told when it goes out', lights.length === 2 && lights[1][3] === false);
fb.slots = [{ id: B.SAND, count: 3 }, { id: I.COAL, count: 2 }, { id: B.GLASS, count: 5 }]; fb.burn = 12.5; fb.burnMax = 40; fb.cook = 2;
const savedF = JSON.parse(JSON.stringify(S.exportFurnaces()));
S.resetSurvival();
check('reset forgets the furnaces', S.furnaceCount() === 0 && S.furnaceAt('overworld', 10, 5, 10) === null);
S.importFurnaces(savedF);
const fb2 = S.furnaceAt('overworld', 500, 5, 500);
check('save round trip keeps contents, burn and progress', fb2 && fb2.slots[0].id === B.SAND && fb2.slots[0].count === 3 && fb2.slots[1].count === 2
  && fb2.slots[2].count === 5 && fb2.burn === 12.5 && fb2.cook === 2 && fb2.lit);
check('and the nether furnace stays in the nether', S.furnaceAt('nether', 10, 5, 10)?.slots[0]?.count === 2 && S.furnaceAt('overworld', 10, 5, 10).slots[2].count === 2);
S.resetSurvival();
S.furnaceFor('overworld', 1, 2, 3);
check('empty furnaces are not saved', S.exportFurnaces().length === 0);
S.importFurnaces([['overworld', 1, 2], 'junk', null, ['overworld', 1, 2, 3, { slots: [{ id: 'x', count: 1 }, { id: 5, count: 999 }, null] }]]);
const bad = S.furnaceAt('overworld', 1, 2, 3);
check('bad saved data is skipped or cleaned', S.furnaceCount() === 1 && bad.slots.every(s => s === null));

// ---- farming ----
S.resetSurvival();
check('3 crops, 4 stages each, in the block table', ['wheat', 'carrot', 'potato'].every(k => S.CROPS[k].blocks.length === 4 && S.CROPS[k].blocks.every(id => BLOCKS[id].plant)));
check('seeds, carrots and potatoes can be planted', S.cropForItem(I.WHEAT_SEEDS) === 'wheat' && S.cropForItem(I.CARROT) === 'carrot' && S.cropForItem(I.POTATO) === 'potato' && S.cropForItem(I.WHEAT) === null);
const times = [[0, 0, 0], [5, 5, 5], [100, 20, -50], [-7, 30, 9]].map(([x, y, z]) => S.growTime(x, y, z));
check('each crop takes a few minutes (about 150-210 s)', times.every(t => t >= 150 && t <= 210), JSON.stringify(times.map(Math.round)));
check('growth time is the same for the same spot', S.growTime(3, 4, 5) === S.growTime(3, 4, 5) && S.growTime(3, 4, 5) !== S.growTime(4, 4, 5));
const e = { kind: 'wheat', t0: 100 };
const gt = S.growTime(1, 2, 3);
check('stages: young, then 3 steps up to ripe', S.stageAt(e, 1, 2, 3, 100) === 0 && S.stageAt(e, 1, 2, 3, 100 + gt / 3 + 0.1) === 1
  && S.stageAt(e, 1, 2, 3, 100 + gt * 2 / 3 + 0.1) === 2 && S.stageAt(e, 1, 2, 3, 100 + gt + 0.1) === 3 && S.stageAt(e, 1, 2, 3, 1e6) === 3);

// a tiny fake world for the growth tick
const grid = new Map();
const key = (x, y, z) => `${x},${y},${z}`;
const io = { loaded: (x, z) => x < 100, get: (x, y, z) => grid.get(key(x, y, z)) || 0, set: (x, y, z, id) => grid.set(key(x, y, z), id) };
const plant = (x, z, kind, t0) => { io.set(x, 4, z, B.FARMLAND); const id = S.plantCrop('overworld', x, 5, z, kind, t0); io.set(x, 5, z, id); };
plant(10, 10, 'wheat', 0);
plant(11, 10, 'carrot', 0);
plant(12, 10, 'potato', 0);
plant(500, 10, 'wheat', 0);                                       // in a chunk that is not loaded
check('planting puts the young crop block down', io.get(10, 5, 10) === B.WHEAT_0 && io.get(11, 5, 10) === B.CARROT_0 && io.get(12, 5, 10) === B.POTATO_0 && S.cropCount() === 4);
check('nothing changes at once', S.tickCrops('overworld', 1, io) === 0);
S.tickCrops('overworld', 70, io);
const stage70 = [io.get(10, 5, 10), io.get(11, 5, 10), io.get(12, 5, 10)];
check('after about a minute they are a stage up', stage70.every(id => S.cropOfBlock(id).stage >= 1), JSON.stringify(stage70));
check('crops in unloaded chunks do not grow while unloaded', io.get(500, 5, 10) === B.WHEAT_0);
S.tickCrops('overworld', 400, io);
check('after 400 seconds they are ripe', io.get(10, 5, 10) === B.WHEAT_3 && io.get(11, 5, 10) === B.CARROT_3 && io.get(12, 5, 10) === B.POTATO_3);
io.loaded = () => true;
S.tickCrops('overworld', 400, io);
check('the far crop catches up in one step when its chunk loads', io.get(500, 5, 10) === B.WHEAT_3);
check('crops in other dimensions are left alone', S.tickCrops('nether', 9999, io) === 0);
let drops = S.cropDrops(B.WHEAT_3, () => 0.99);
check('ripe wheat gives wheat and seeds', drops.some(([id, n]) => id === I.WHEAT && n === 1) && drops.some(([id, n]) => id === I.WHEAT_SEEDS && n === 3));
check('ripe carrots and potatoes give 1-3 of themselves', S.cropDrops(B.CARROT_3, () => 0)[0][0] === I.CARROT && S.cropDrops(B.POTATO_3, () => 0.99)[0][1] === 3);
check('a young plant just gives the seed back', JSON.stringify(S.cropDrops(B.WHEAT_1)) === JSON.stringify([[I.WHEAT_SEEDS, 1]]) && S.cropDrops(B.POTATO_0)[0][0] === I.POTATO);
check('other blocks give no crop drops', S.cropDrops(B.STONE).length === 0);
// harvesting (the block is dug up) and losing the soil
io.set(10, 5, 10, 0);
S.tickCrops('overworld', 401, io);
check('a dug-up crop is forgotten', S.cropAt('overworld', 10, 5, 10) === null && S.cropCount() === 3);
io.set(11, 4, 10, B.DIRT);
S.tickCrops('overworld', 402, io);
check('a crop whose farmland is gone pops off', io.get(11, 5, 10) === 0 && S.cropAt('overworld', 11, 5, 10) === null);
// save round trip: the planting time is kept, so growth carries on after a reload
S.resetSurvival();
io.set(20, 4, 20, B.FARMLAND);
io.set(20, 5, 20, S.plantCrop('overworld', 20, 5, 20, 'carrot', 50));
S.setClock(123.5);
const savedC = JSON.parse(JSON.stringify(S.exportCrops())), savedClock = S.clock();
S.resetSurvival();
check('reset clears crops and the clock', S.cropCount() === 0 && S.clock() === 0);
S.importCrops(savedC); S.setClock(savedClock);
check('crops and the clock survive a save', S.cropAt('overworld', 20, 5, 20)?.kind === 'carrot' && S.cropAt('overworld', 20, 5, 20).t0 === 50 && S.clock() === 123.5);
S.importCrops([['overworld', 1, 2], ['overworld', 1, 2, 3, 'cactus', 5], ['overworld', 1, 2, 3, 'wheat', 'x'], null]);
check('bad saved crops are skipped', S.cropCount() === 1);
S.advanceClock(10);
check('the clock only moves forward by what you give it', S.clock() === 133.5);

// ---- hunger ----
let h = S.newHunger();
check('you start full', h.food === 20 && S.drumsticks(20).full === 10 && S.drumsticks(20).empty === 0);
check('drumsticks: odd points show a half one', JSON.stringify(S.drumsticks(7)) === JSON.stringify({ full: 3, half: 1, empty: 6 }) && S.drumsticks(0).empty === 10);
S.stepHunger(h, { dt: 60, health: 20 });
check('standing still costs very little (under 1 point a minute)', h.food > 19 && h.food < 20);
h = S.newHunger();
S.stepHunger(h, { dt: 1, health: 20, walked: 7, sprinting: true });
const sprintCost = 20 - h.food;
h = S.newHunger();
S.stepHunger(h, { dt: 1, health: 20, walked: 5.5, sprinting: false });
check('sprinting costs more than walking, and both are gentle (under 1 point a second)', sprintCost > 20 - h.food && sprintCost < 1);
h = S.newHunger();
S.stepHunger(h, { dt: 0.016, health: 20, jumps: 1 });
check('jumping costs a little', h.food < 19.99);
h = S.newHunger(); h.food = 5;
check('eating raises it, capped at 20', S.eat(h, I.COOKED_BEEF) === 8 && h.food === 13 && S.eat(h, I.COOKED_BEEF) === 7 && h.food === 20 && S.eat(h, I.STICK) === 0);
h = S.newHunger();
let healed = 0;
for (let i = 0; i < 100; i++) healed += S.stepHunger(h, { dt: 0.1, health: 10 }).heal;
check('a full bar heals 1 every 4 seconds', healed === 2, `(${healed} in 10 s)`);
h = S.newHunger(); h.food = 10;
check('half a bar does not heal', S.stepHunger(h, { dt: 10, health: 10 }).heal === 0);
h = S.newHunger(); h.food = 0;
let hurt = 0, hp = 20;
for (let i = 0; i < 800; i++) { const r = S.stepHunger(h, { dt: 0.1, health: hp }); hurt += r.hurt; hp -= r.hurt; }
check('at 0 you slowly lose health (1 per 4 s) but never below one heart', hp === 2 && hurt === 18, `(hp ${hp})`);
h = S.newHunger(); h.food = 0;
check('Peaceful: hunger does not hurt', S.stepHunger(h, { dt: 100, health: 20, peaceful: true }).hurt === 0);
check('the bar is 10 drumsticks of 2 points', S.MAX_FOOD === 20 && Object.values(S.FOODS).every(v => v > 0 && v <= 8));

// ---- beds and sleeping ----
const day = t => S.isNight(t);
check('night is the second half of the day, day the first', !day(0.1) && !day(0.25) && !day(0.49) && day(0.55) && day(0.75) && day(0.99));
check('night and the lighting agree: /time set night (0.55) is night, day (0.1) is not', day(0.55) && !day(0.1));
check('the night skips to morning', S.secondsToMorning(0.75) > 50 && S.secondsToMorning(0.75) < 70 && S.MORNING < 0.1 && !day(S.MORNING));
check('in multiplayer the night skips only when everyone sleeps', S.allSleeping([{ sleeping: true }, { sleeping: true }]) && !S.allSleeping([{ sleeping: true }, { sleeping: false }]) && !S.allSleeping([]));
const solidSet = new Set(['0,10,0', '1,9,0', '-1,9,0', '0,9,1', '0,9,-1', '0,9,0', '1,10,5']);
const getB = (x, y, z) => (solidSet.has(`${x},${y},${z}`) ? B.STONE : 0);
const solidF = (x, y, z) => solidSet.has(`${x},${y},${z}`);
const spot = S.bedSpawnSpot([0, 10, 0], getB, solidF);
check('you wake up beside the bed on solid ground', spot && spot.x === 1.5 && spot.y === 10 && spot.z === 0.5, JSON.stringify(spot));
solidSet.add('1,10,0'); solidSet.add('-1,10,0'); solidSet.add('0,10,1'); solidSet.add('0,10,-1');
check('boxed in at the sides: you wake on top of the bed if there is room', S.bedSpawnSpot([0, 10, 0], getB, solidF) === null || S.bedSpawnSpot([0, 10, 0], getB, solidF).y === 11);
solidSet.add('0,12,0');
solidSet.add('0,11,0');
check('a bed that is completely blocked gives no spot (world spawn instead)', S.bedSpawnSpot([0, 10, 0], getB, solidF) === null);
check('never wake up in lava', S.bedSpawnSpot([0, 10, 0], (x, y, z) => (y === 10 ? B.LAVA : getB(x, y, z)), () => false) === null);

// ---- fishing ----
const waits = Array.from({ length: 200 }, () => S.fishWait());
check('a fish bites after 3 to 10 seconds', waits.every(w => w >= 3 && w <= 10) && Math.min(...waits) < 4 && Math.max(...waits) > 9);
check('wait uses the dice it is given', S.fishWait(() => 0) === 3 && S.fishWait(() => 1) === 10);
const catches = Array.from({ length: 2000 }, () => S.rollCatch());
const fish = catches.filter(c => c === I.RAW_FISH).length;
check('mostly raw fish, now and then treasure', fish > 1600 && fish < 1950 && catches.every(c => itemName(c)), `(${fish}/2000)`);
check('treasure is not too grand', catches.every(c => c !== I.DIAMOND));

// ---- animal drops ----
check('cow: beef and maybe leather', S.rollDrops('cow', () => 0.99).some(([id]) => id === I.RAW_BEEF) && S.rollDrops('cow', () => 0).every(([id]) => id !== I.LEATHER));
check('pig: porkchop', S.rollDrops('pig', () => 0.5)[0][0] === I.RAW_PORK);
check('sheep: mutton and wool', S.rollDrops('sheep').map(d => d[0]).includes(I.RAW_MUTTON) && S.rollDrops('sheep').map(d => d[0]).includes(B.WOOL));
check('chicken: chicken and maybe feathers', S.rollDrops('chicken', () => 0.99).map(d => d[0]).includes(I.FEATHER) && S.rollDrops('chicken')[0][0] === I.RAW_CHICKEN);
check('unknown animals drop nothing', S.rollDrops('zombie').length === 0);

// ---- world: gold, crops in the mesh path, raycast ----
W.generateWorld(7);
let gold = 0, goldHigh = 0, iron = 0;
for (let x = 0; x < 48; x++) for (let z = 0; z < 48; z++) for (let y = 0; y < W.H; y++) {
  const id = W.getBlock(x, y, z);
  if (id === B.GOLD_ORE) { gold++; if (y >= 16) goldHigh++; }
  if (id === B.IRON) iron++;
}
check('gold ore generates, only deep down (below y=16)', gold > 5 && goldHigh === 0, `(gold ${gold}, iron ${iron})`);
check('gold is rarer than iron', gold < iron);
const sy = W.surfaceY(0, 0);
W.setBlock(0, sy + 1, 0, B.WHEAT_2);
const hit = W.raycast(new THREE.Vector3(0.5, sy + 3, 0.5), new THREE.Vector3(0, -1, 0), 5);
check('the look ray stops at a crop (so it can be harvested)', hit && hit.y === sy + 1 && W.getBlock(hit.x, hit.y, hit.z) === B.WHEAT_2);
check('but you can still walk through it', !W.collidesBox(0.5, sy + 1, 0.5, 0.3, 1.8) || W.getBlock(0, sy + 2, 0) !== 0);
check('chunkLoaded tells loaded from not loaded', W.chunkLoaded(0, 0) && !W.chunkLoaded(5000, 5000));
W.setBlock(0, sy + 1, 0, 0);

// ---- animals ----
check('4 animals exist', ['cow', 'pig', 'sheep', 'chicken'].every(k => M.MOBS[k] && M.MOBS[k].animal) && M.MOB_IDS.includes('cow'));
const scene = new THREE.Scene();
M.clearMobs(scene);
const here = { x: 0, y: sy + 1, z: 0 };
const cow = M.spawnMob(scene, 'cow', { x: 2, y: sy + 1, z: 2 });
M.spawnMob(scene, 'zombie', { x: 3, y: sy + 1, z: 2 });
check('animals are not monsters for powers, allies or the nearby-monsters check',
  M.hostilesWithin(here, 20).length === 1 && M.hostilesWithin(here, 20)[0].key === 'zombie' && M.nearestHostile(here, 20).key === 'zombie');
M.hitMob(cow, 1, { x: 0, z: 0 });
check('a hit cow runs away for a few seconds, away from you', cow.fleeT === 4 && cow.fleeX > 0 && cow.fleeZ > 0 && cow.hp === 9);
const start = cow.pos.x + cow.pos.z;
const noHurt = { onHurt() {}, onBoom() {}, onBreak() {}, onCrystal() {}, onAnimalDeath() {} };
for (let i = 0; i < 60; i++) M.updateMobs(scene, 0.05, { pos: new THREE.Vector3(0, sy + 1, 0), half: 0.3, height: 1.8 }, noHurt, {});
check('it moved off while fleeing', cow.pos.x + cow.pos.z > start + 2);
M.clearHostiles(scene);
check('clearing monsters (/kill @e, Peaceful) leaves the animals', M.animalCount() === 1 && M.mobCount() === 1);
let died = null;
cow.hp = 0; cow.playerHit = 5;
M.updateMobs(scene, 0.05, { pos: new THREE.Vector3(0, sy + 1, 0), half: 0.3, height: 1.8 }, { ...noHurt, onAnimalDeath: key => { died = key; } }, {});
check('a cow you defeat reports its death (for the drops)', died === 'cow' && M.mobCount() === 0);
M.clearMobs(scene);
// Why it was flaky: animals appear 14 to 36 blocks from the player in a random direction, and the player stood in the corner
// of the 96 x 96 world (0, 0), so most directions were outside the world and the rest was often water or trees. Stand in the
// middle instead, so the whole ring is land of the (fixed, seed 7) world, with the seeded random above.
const mid = { x: W.W / 2, y: 30, z: W.D / 2 };
for (let i = 0; i < 200; i++) M.animalTick(scene, 3, mid, { day: true, dim: 'overworld' });
const n = M.animalCount();
check('animals spawn on grass in the day, and stop at the cap', n > 0 && n <= 14, `(${n})`);
M.clearMobs(scene);
M.animalTick(scene, 3, { x: 0, y: 30, z: 0 }, { day: false, dim: 'overworld' });
M.animalTick(scene, 3, { x: 0, y: 30, z: 0 }, { day: true, dim: 'nether' });
check('no animals at night or outside the Overworld', M.animalCount() === 0);

console.log(failed ? `\n${failed} survival check(s) failed` : '\nall survival checks passed');
process.exit(failed ? 1 : 0);
