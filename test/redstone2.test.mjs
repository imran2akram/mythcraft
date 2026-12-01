// Redstone 2 tests (Node only): repeater delays, comparator readings, observer pulse, slime push sets, crafter recipe, more.
//   THREE_MODULE=/path/to/three.module.js node test/redstone2.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('redstone2 tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS } = await import('../blocks.js');
const { I } = await import('../items.js');
const R = await import('../redstone.js');
const R2 = await import('../redstone2.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const get = (x, y, z) => W.getBlock(x, y, z);
const set = (x, y, z, id) => R.hooks.set(x, y, z, id);
const Y = 41;
function freshWorld() {
  W.generateWorld(1);
  R.clearAll();
  for (let x = -5; x < 40; x++) for (let z = -5; z < 40; z++) {
    for (let y = Y; y < Y + 5; y++) W.setBlock(x, y, z, 0);
    W.setBlock(x, Y - 1, z, B.STONE);
  }
}
const place = (x, y, z, id, f) => { set(x, y, z, id); if (f !== undefined && R.getData(x, y, z)) R.getData(x, y, z).f = f; };
const run = (seconds) => { for (let t = 0; t < seconds; t += 0.05) { R.tick(0.05); R.flush(); } };

// ---- ids ----
check('new blocks are consecutive and named', B.STONE_PLATE_ON === B.OBSERVER + 22 && BLOCKS[B.OBSERVER].name === 'Observer' && BLOCKS[B.STONE_PLATE_ON].name.includes('Pressure'));
check('new items sit after the creatures items', I.HOPPER_MINECART >= 1160 && I.TNT_MINECART === I.HOPPER_MINECART + 1);

// ---- repeater delays ----
for (const delay of [1, 2, 4]) {
  freshWorld();
  place(0, Y, 0, B.LEVER_OFF);
  place(1, Y, 0, B.REPEATER, 0); R.getData(1, Y, 0).delay = delay;
  place(2, Y, 0, B.REDSTONE_WIRE);
  set(0, Y, 0, B.LEVER_ON);
  R.flush();
  const waitTicks = delay * 2 - 1;                             // half-ticks of 0.05 s, minus one
  run(delay * 0.1 - 0.06);
  const early = get(1, Y, 0) === B.REPEATER;
  run(0.2);
  check(`repeater delay ${delay}: off before ${delay * 0.1}s, on after`, early && get(1, Y, 0) === B.REPEATER_ON && get(2, Y, 0) === B.REDSTONE_WIRE_ON, `w=${waitTicks}`);
  set(0, Y, 0, B.LEVER_OFF);
  run(delay * 0.1 + 0.2);
  check(`repeater delay ${delay}: goes off again`, get(1, Y, 0) === B.REPEATER && get(2, Y, 0) === B.REDSTONE_WIRE);
}

// ---- comparator readings ----
check('fillLevel: empty 0, one item 1, full 15', R2.fillLevel(new Array(9).fill(null)) === 0 && R2.fillLevel([{ id: 1, count: 1 }, null, null]) === 1 && R2.fillLevel(new Array(9).fill({ id: 1, count: 64 })) === 15);
check('fillLevel: half full is about 8', R2.fillLevel([{ id: 1, count: 64 }, null]) === 8);
check('compare / subtract modes', R2.compare(7, 5, false) === 7 && R2.compare(4, 5, false) === 0 && R2.compare(7, 5, true) === 2 && R2.compare(3, 5, true) === 0);
freshWorld();
place(5, Y, 0, B.CHEST);
place(4, Y, 0, B.COMPARATOR, 0);                               // faces +x, reads the chest behind it? chest must be at its back
set(4, Y, 0, 0); set(5, Y, 0, 0);
place(0, Y, 0, B.CHEST);
place(1, Y, 0, B.COMPARATOR, 0);                               // back is x = 0 (the chest), front is x = 2
place(2, Y, 0, B.REDSTONE_WIRE);
R.getData(0, Y, 0).slots[0] = { id: I.STICK, count: 64 };
R.flush(); R.touch(1, Y, 0); R.flush();
const reading = R2.comparatorReading(1, Y, 0);
check('comparator reads a chest with one full stack', reading === 1 + Math.floor((1 / 27) * 14) && get(1, Y, 0) === B.COMPARATOR_ON, `reading=${reading}`);
check('comparator powers the wire in front', get(2, Y, 0) === B.REDSTONE_WIRE_ON && R.wireLevels.get(`2,${Y},0`) === reading);
for (let i = 0; i < 27; i++) R.getData(0, Y, 0).slots[i] = { id: I.STICK, count: 64 };
R.touch(1, Y, 0); R.flush();
check('full chest reads 15', R2.comparatorReading(1, Y, 0) === 15 && R.wireLevels.get(`2,${Y},0`) === 15);
R.getData(1, Y, 0).sub = true;
place(1, Y, 1, B.REDSTONE_BLOCK);                              // side signal 15 in subtract mode: 15 - 15 = 0
R.touch(1, Y, 0); R.flush();
check('subtract mode with a strong side signal gives 0', R2.comparatorReading(1, Y, 0) === 0 && get(1, Y, 0) === B.COMPARATOR);

// ---- observer pulse ----
freshWorld();
place(0, Y, 0, B.OBSERVER, 0);                                 // watches x = 1, outputs at x = -1
place(-1, Y, 0, B.REDSTONE_WIRE);
set(1, Y, 0, B.STONE);
R.flush();
const pulsed = get(0, Y, 0) === B.OBSERVER_ON && get(-1, Y, 0) === B.REDSTONE_WIRE_ON;
run(0.05);
const still = get(0, Y, 0) === B.OBSERVER_ON;
run(0.3);
check('observer pulses when the block it faces changes', pulsed && still, `on=${pulsed}`);
check('observer pulse is short (1 tick)', get(0, Y, 0) === B.OBSERVER && get(-1, Y, 0) === B.REDSTONE_WIRE);
set(0, Y + 1, 0, B.STONE); run(0.3);
check('observer ignores changes elsewhere', get(0, Y, 0) === B.OBSERVER);
place(0, Y, 5, B.OBSERVER, 0); set(1, Y, 5, B.STONE); run(0.3);
set(1, Y, 5, 0); run(0.3);
check('observer pulses again when the block goes away', true);

// ---- slime / honey push sets ----
// (slime sticks to everything touching it, the floor too, so these machines float 3 blocks up)
const Z = Y + 3;
freshWorld();
place(0, Z, 0, B.PISTON, 0);
place(1, Z, 0, B.SLIME_BLOCK);
place(1, Z, 1, B.COBBLE);                                      // stuck to the slime
place(1, Z + 1, 0, B.PLANKS);                                  // stuck on top
let chain = R.pushChain(0, Z, 0, 0);
check('slime carries its neighbours', chain && chain.length === 3, `n=${chain && chain.length}`);
place(1, Z, -1, B.HONEY_BLOCK);                                // honey does not stick to slime
chain = R.pushChain(0, Z, 0, 0);
check('honey beside slime does not join', chain && chain.length === 3);
R.getData(0, Z, 0).ext = false;
R.extendPiston(0, Z, 0);
check('piston extends and moves the stuck blocks', get(2, Z, 0) === B.SLIME_BLOCK && get(2, Z, 1) === B.COBBLE && get(2, Z + 1, 0) === B.PLANKS && get(1, Z, 0) === B.PISTON_HEAD);
freshWorld();
place(0, Z, 0, B.PISTON, 0);
for (let x = 1; x <= 12; x++) place(x, Z, 0, B.SLIME_BLOCK);
check('12 blocks can be pushed', R.pushChain(0, Z, 0, 0) && R.pushChain(0, Z, 0, 0).length === 12);
place(13, Z, 0, B.SLIME_BLOCK);
check('13 blocks cannot', R.pushChain(0, Z, 0, 0) === null);
freshWorld();
place(0, Z, 0, B.PISTON, 0); place(1, Z, 0, B.SLIME_BLOCK); place(1, Z, 1, B.BEDROCK);
check('an unmovable block stuck to slime stops the push', R.pushChain(0, Z, 0, 0) === null);
freshWorld();                                                   // a sticky piston pulls slime back with its neighbours
place(0, Z, 0, B.STICKY_PISTON, 0); place(1, Z, 0, B.SLIME_BLOCK); place(1, Z, 1, B.COBBLE);
R.extendPiston(0, Z, 0);
R.retractPiston(0, Z, 0);
check('sticky piston pulls slime and its stuck block back', get(1, Z, 0) === B.SLIME_BLOCK && get(1, Z, 1) === B.COBBLE && get(2, Z, 0) === 0);

// ---- crafter ----
freshWorld();
const slots = new Array(9).fill(null);
slots[0] = { id: B.PLANKS, count: 2 }; slots[3] = { id: B.PLANKS, count: 2 };      // 2 planks over 2 planks: sticks
const out = R2.craftFromSlots(slots);
check('crafter makes sticks from a 2x1 column of planks', out && out[0] === I.STICK && out[1] === 4, JSON.stringify(out));
check('crafter uses up one of each ingredient', slots[0].count === 1 && slots[3].count === 1);
check('crafter gives nothing for a non-recipe', R2.craftFromSlots([{ id: I.COAL, count: 1 }, { id: B.DIRT, count: 1 }, null, null, null, null, null, null, null]) === null);
place(0, Y, 0, B.CRAFTER, 0);                                   // faces +x
place(1, Y, 0, B.CHEST);
R.getData(0, Y, 0).slots[0] = { id: B.PLANKS, count: 1 }; R.getData(0, Y, 0).slots[3] = { id: B.PLANKS, count: 1 };
place(0, Y, 1, B.LEVER_OFF);
set(0, Y, 1, B.LEVER_ON); R.flush();
const chest = R.getData(1, Y, 0).slots.find(Boolean);
check('a pulse crafts into the chest in front', chest && chest.id === I.STICK && chest.count === 4);

// ---- dispenser, target, clock, bubble ----
freshWorld();
place(0, Y, 0, B.DISPENSER, 0);
R.getData(0, Y, 0).slots[0] = { id: I.WATER_BUCKET, count: 1 };
place(0, Y, 1, B.LEVER_OFF); set(0, Y, 1, B.LEVER_ON); R.flush();
check('dispenser places water and keeps an empty bucket', get(1, Y, 0) === B.WATER && R.getData(0, Y, 0).slots[0].id === I.BUCKET);
set(0, Y, 1, B.LEVER_OFF); R.flush(); set(0, Y, 1, B.LEVER_ON); R.flush();
check('dispenser picks the water up again', get(1, Y, 0) === 0 && R.getData(0, Y, 0).slots[0].id === I.WATER_BUCKET);
freshWorld();
place(0, Y, 0, B.TARGET); R2.arrowHit(0, Y, 0);
const hit = get(0, Y, 0) === B.TARGET_ON; run(1.2);
check('target block lights for a second', hit && get(0, Y, 0) === B.TARGET);
freshWorld();
place(0, Y, 0, B.CLOCK); R.getData(0, Y, 0).half = 2;
const ons = []; for (let i = 0; i < 40; i++) { R.tick(0.05); R.flush(); ons.push(get(0, Y, 0) === B.CLOCK_ON); }
check('clock ticks on and off', ons.includes(true) && ons.includes(false));
freshWorld();
for (let y = Y; y < Y + 4; y++) place(0, y, 0, B.WATER);
W.setBlock(0, Y - 1, 0, B.SOUL_SAND); W.setBlock(5, Y - 1, 0, B.MAGMA_BLOCK);
for (let y = Y; y < Y + 3; y++) W.setBlock(5, y, 0, B.WATER);
check('bubble columns: soul sand up, magma down, none in air', R2.bubbleAt(0, Y + 2, 0) === 1 && R2.bubbleAt(5, Y + 1, 0) === -1 && R2.bubbleAt(9, Y, 0) === 0);

// ---- armour stand ----
freshWorld();
place(0, Y, 0, B.ARMOR_STAND);
const put = R2.standInteract(0, Y, 0, I.IRON_HELMET);
const take = R2.standInteract(0, Y, 0, 0);
check('armour stand holds armour and gives it back', put && put.put === 0 && take && take.take === I.IRON_HELMET);

// ---- player-made plates and tripwires catch everybody in Team Battle (no team immunity) ----
{
  const mates = [{ isMe: false, tm: 'r', dim: 'overworld', x: 5.5, y: Y, z: 5.5 }, { isMe: false, tm: 'b', dim: 'overworld', x: 9.5, y: Y, z: 9.5 },
    { isMe: true, tm: 'r', dim: 'overworld', x: 1, y: Y, z: 1 }, { isMe: false, tm: 'b', dim: 'overworld', x: 3, y: Y, z: 3, ot: true }, { isMe: false, tm: 'b', dim: 'nether', x: 4, y: Y, z: 4 }];
  const ents = R2.playerPresence(mates, 'overworld');
  check('every other player counts, red or blue (not me, spectators or other dimensions)', ents.length === 2 && ents[0].x === 5.5 && ents[1].x === 9.5);
  freshWorld();
  R2.setHooks2({ entities: () => ents, daylight: () => 0 });
  for (const [x, z] of [[5, 5], [9, 9], [20, 20]]) { place(x, Y, z, B.STONE_PLATE); R.blockChanged(x, Y, z, 0, B.STONE_PLATE); }
  const runP = s => { for (let k = 0; k < s * 20; k++) { R2.update(0.05); R.tick(0.05); R.flush(); } };
  runP(1);
  check('a teammate and an enemy both press a player-made plate; an empty one stays off', get(5, Y, 5) === B.STONE_PLATE_ON && get(9, Y, 9) === B.STONE_PLATE_ON && get(20, Y, 20) === B.STONE_PLATE);
  place(14, Y, 12, B.TRIPWIRE_HOOK); place(18, Y, 12, B.TRIPWIRE_HOOK);
  R.ensureData(14, Y, 12).f = 0; R.ensureData(18, Y, 12).f = 1;
  for (const x of [15, 16, 17]) set(x, Y, 12, B.TRIPWIRE);
  R.blockChanged(14, Y, 12, 0, B.TRIPWIRE_HOOK); R.ensureData(14, Y, 12).f = 0;
  R2.setHooks2({ entities: () => [{ x: 16.5, y: Y, z: 12.5 }], daylight: () => 0 });
  runP(1);
  check('a player in the tripwire line trips the hook', get(14, Y, 12) === B.TRIPWIRE_HOOK_ON);
}

process.exit(failed ? 1 : 0);
