// K1 building tests (Node only): ids, shapes, recipes, bridges, lifts, belts, platforms, warmth caps, statues, wallpaper,
// light switches and the redstone secret doors. world.js imports Three.js, so point THREE_MODULE at a three.module.js (0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/k1.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('k1 tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS, TILE_NAMES, isSolidId } = await import('../blocks.js');
const { I, itemName } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const R = await import('../redstone.js');
const BB = await import('../buildblocks.js');
const K = await import('../k1blocks.js');
const L = await import('../k1logic.js');
let game = null;
try { game = await import('../k1game.js'); } catch (e) { console.log('(k1game.js needs the browser: redstone link tests skipped)', String(e.message).slice(0, 60)); }

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- ids, names, tiles ----
const ids = Object.values(K.K1_B);
check('ids are consecutive from FIRST_ID', ids.every((v, i) => v === K.FIRST_ID + i) && K.LAST_ID === K.FIRST_ID + ids.length - 1 && ids.length === K.K1_BLOCKS.length);
check('every block has a name and its tiles are in the atlas', ids.every(id => BLOCKS[id] && BLOCKS[id].name && [BLOCKS[id].all, BLOCKS[id].alt, BLOCKS[id].top, BLOCKS[id].side].filter(Boolean).every(t => TILE_NAMES.includes(t))));
check('rotating tiles exist for the arrows', ids.every(id => (BLOCKS[id].rotTiles || []).every(t => TILE_NAMES.includes(t))));
check('16 coloured panes, shape pane', K.PANE_IDS.length === 16 && K.PANE_IDS.every(id => BLOCKS[id].shape === 'pane'));
check('chisel and wallpaper are items with names', itemName(I.CHISEL) === 'Sculptor Chisel' && itemName(I.WALLPAPER_ROLL) === 'Wallpaper Roll' && I.CHISEL >= 1000);

// ---- shapes ----
const sliding = BLOCKS[B.SLIDING_DOOR];
check('a sliding door opens by shrinking to the side, not turning', BB.shapeBoxes(sliding, { f: 0, o: 0 })[0][3] === 1 && BB.shapeBoxes(sliding, { f: 0, o: 1 })[0][3] === 0.25);
const conv = BLOCKS[B.CONVEYOR];
check('a conveyor box turns with its facing and shows its own arrow', BB.shapeBoxes(conv, { f: 1 })[0][6] === 'k1_conv_e' && BB.shapeBoxes(conv, { f: 0 })[0][6] === 'k1_conv_n');
check('the glass door is a door', BLOCKS[B.GLASS_DOOR].shape === 'door' && !BLOCKS[B.GLASS_DOOR].slide);

// ---- recipes ----
const grid = (rows, key, size = 3) => { const cells = new Array(size * size).fill(0); rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') cells[r * size + c] = key[ch]; })); return cells; };
const rec = (rows, key) => { const r = findRecipe(grid(rows, key), 3, 'crafting'); return r ? r.out : null; };
check('conveyor belts from iron and redstone', (rec(['III', 'RRR'], { I: I.IRON_INGOT, R: I.REDSTONE }) || [])[0] === B.CONVEYOR);
check('a chisel from iron and a stick', (rec(['I', 'K'], { I: I.IRON_INGOT, K: I.STICK }) || [])[0] === I.CHISEL);
check('16 red panes from red stained glass', (() => { const o = rec(['GGG', 'GGG'], { G: B.STAINED_RED }); return o && o[0] === K.K1_B.PANE_RED && o[1] === 16; })());
check('every K1 recipe makes a known id', (await import('../k1recipes.js')).K1_RECIPES.every(r => r.out[0] > 0 && (r.out[0] < 1000 ? !!BLOCKS[r.out[0]] : !!itemName(r.out[0]))));

// ---- a flat world to test in ----
const Y = 30;
W.generateWorld(1);
for (let x = -2; x < 60; x++) for (let z = -2; z < 20; z++) { for (let y = Y; y < Y + 6; y++) W.setBlock(x, y, z, 0); W.setBlock(x, Y - 1, z, B.STONE); }
const solid = isSolidId;

// ---- bridges ----
// A starter at x=5 facing east (f 1) on the ground (deck y = Y - 1); a gap from x=6 to x=12; land again at x=13.
for (let x = 6; x <= 12; x++) W.setBlock(x, Y - 1, 8, 0);
let st = { x: 5, y: Y, z: 8, f: 1, n: 0 }, steps = 0, res;
for (; steps < 50; steps++) {
  res = L.bridgeStep(st, W.getBlock, solid);
  if (res.done) break;
  W.setBlock(res.place[0], res.place[1], res.place[2], B.PLANKS); st.n++;
}
check('a bridge fills the gap one block at a time and stops at land', res.done && res.why === 'land' && st.n === 7 && W.getBlock(6, Y - 1, 8) === B.PLANKS && W.getBlock(12, Y - 1, 8) === B.PLANKS);
for (let x = 14; x < 60; x++) W.setBlock(x, Y - 1, 10, 0);
st = { x: 13, y: Y, z: 10, f: 1, n: 0 };
for (let i = 0; i < 100; i++) { res = L.bridgeStep(st, W.getBlock, solid); if (res.done) break; W.setBlock(res.place[0], res.place[1], res.place[2], B.PLANKS); st.n++; }
check('a bridge over a very wide gap stops at 32', res.done && res.why === 'long' && st.n === L.BRIDGE_MAX);
W.setBlock(20, Y, 12, B.STONE);
st = { x: 17, y: Y, z: 12, f: 1, n: 0 };
for (let x = 18; x <= 19; x++) W.setBlock(x, Y - 1, 12, 0);
for (let i = 0; i < 10; i++) { res = L.bridgeStep(st, W.getBlock, solid); if (res.done) break; W.setBlock(res.place[0], res.place[1], res.place[2], B.PLANKS); st.n++; }
check('a bridge stops at a wall in its way', res.done && res.why === 'wall' && st.n === 2);
check('bridge speed is one block per 0.3 seconds', L.BRIDGE_STEP === 0.3);

// ---- elevators ----
W.setBlock(30, Y, 5, B.ELEVATOR); W.setBlock(30, Y + 4, 5, B.ELEVATOR);
check('an elevator finds the pad above and below', L.elevatorTarget(30, Y, 5, 1, W.getBlock, solid) === Y + 4 && L.elevatorTarget(30, Y + 4, 5, -1, W.getBlock, solid) === Y);
W.setBlock(30, Y + 5, 5, B.STONE);
check('no lift into a blocked pad, none where there is no pad', L.elevatorTarget(30, Y, 5, 1, W.getBlock, solid) === null && L.elevatorTarget(30, Y, 5, -1, W.getBlock, solid) === null);

// ---- belts, escalators, slides ----
const pe = L.pushOf(B.CONVEYOR, 1), pw = L.pushOf(B.CONVEYOR, 3);
check('a belt pushes the way it faces', pe.x > 0 && pe.z === 0 && pw.x < 0 && L.pushOf(B.CONVEYOR, 0).z < 0);
check('escalators climb, slides go the other way, stone does nothing', L.pushOf(B.ESCALATOR, 2).hop === true && L.pushOf(B.SLIDE, 1).x < 0 && L.pushOf(B.STONE, 0) === null);

// ---- moving platforms ----
W.setBlock(40, Y, 15, B.MOVING_PLATFORM);
const pl = { x: 40, y: Y, z: 15, f: 1, dir: 1, go: 0 };
check('a platform can move into free space', JSON.stringify(L.platformNext(pl, W.getBlock, solid)) === JSON.stringify([41, Y, 15]));
W.setBlock(41, Y + 1, 15, B.STONE);
check('a platform is blocked by a wall over its path', L.platformNext(pl, W.getBlock, solid) === null);

// ---- fireplace and hot tub warmth: capped ----
let r = L.healTick(0, 4.1, true, 10, L.FIRE_HEAL_CAP, L.FIRE_HEAL_EVERY, 1);
check('near a fire you heal half a heart after a few seconds', r.heal === 1 && r.timer === 0);
r = L.healTick(0, 10, true, L.FIRE_HEAL_CAP, L.FIRE_HEAL_CAP, L.FIRE_HEAL_EVERY, 1);
check('the fire never heals above its cap', r.heal === 0 && L.FIRE_HEAL_CAP < 20 && L.TUB_HEAL_CAP < 20);
r = L.healTick(2, 0.5, false, 5, L.TUB_HEAL_CAP, L.TUB_HEAL_EVERY, 1);
check('away from it the timer resets', r.heal === 0 && r.timer === 0);
check('warmth reaches 4 blocks, not 10', L.warmthDistance(3, 0, 0) < L.FIRE_RANGE && L.warmthDistance(10, 0, 0) > L.FIRE_RANGE);

// ---- statues ----
check('the chisel cycles through the kinds and wraps', L.cycleStatue(0) === 1 && L.cycleStatue(L.STATUE_KINDS.length - 1) === 0);
check('statue details are tidied', JSON.stringify(L.cleanStatue({ k: 999, f: 9 })) === JSON.stringify({ s: 1, k: L.STATUE_KINDS.length - 1, f: 3 }) && L.cleanStatue(null).k === 0);

// ---- wallpaper ----
let d = L.paintFace(null, L.faceKey(0, 0, 1), 7);
d = L.paintFace(d, L.faceKey(1, 0, 0), 3);
check('a block can have a different wallpaper on each face', d.wp.s === 7 && d.wp.e === 3 && L.faceKey(0, 1, 0) === 'u' && L.faceKey(0, 0, -1) === 'n');
check('painting keeps other details', L.paintFace({ slots: [1] }, 'u', 1).slots[0] === 1);
check('a bad wallpaper style is ignored', !L.paintFace(null, 'u', 9999).wp.u && !L.paintFace(null, 'x', 1).wp.x);
check('wallpaper details from a friend are cleaned', JSON.stringify(L.cleanWall({ e: 2, u: -1, z: 4, n: 'a' })) === JSON.stringify({ e: 2 }) && L.cleanWall({}) === null);
check('K1 details: statue, fan and wallpaper survive, junk does not', L.cleanK1Data(B.STATUE, { k: 2, f: 1 }).k === 2 && L.cleanK1Data(B.STONE, { wp: { e: 1 } }).wp.e === 1 && L.cleanK1Data(B.STONE, { a: 1 }) === null && L.cleanK1Data(K.K1_B.CEILING_FAN, { o: 1 }).o === 1);
check('painting a stair keeps its facing', L.cleanK1Data(B.STAIRS_PLANKS, { s: 1, f: 2, wp: { u: 0 } }).f === 2);

// ---- light switches ----
const pairs = [[K.K1_B.ROOM_LAMP, K.K1_B.ROOM_LAMP_ON], [B.CANDLE, B.CANDLE_LIT]];
W.setBlock(10, Y, 3, K.K1_B.ROOM_LAMP); W.setBlock(12, Y, 4, B.CANDLE); W.setBlock(40, Y, 3, K.K1_B.ROOM_LAMP);
const lamps = L.lampsAround(10, Y, 5, W.getBlock, pairs);
check('a switch finds the lamps close by, not far ones', lamps.length === 2 && !lamps.some(l => l[0] === 40));
check('all off turns them on; any on turns them all off', L.switchTarget(lamps, pairs) === true && L.switchTarget([[0, 0, 0, K.K1_B.ROOM_LAMP_ON]], pairs) === false);
check('lamp swaps', L.lampSwapped(K.K1_B.ROOM_LAMP, true, pairs) === K.K1_B.ROOM_LAMP_ON && L.lampSwapped(B.CANDLE_LIT, false, pairs) === B.CANDLE && L.lampSwapped(B.STONE, true, pairs) === B.STONE);
check('secret doors toggle between two ids', L.partnerOf(K.K1_B.SECRET_SHELF) === K.K1_B.SECRET_SHELF_OPEN && L.partnerOf(K.K1_B.TRAPDOOR_FLOOR_OPEN) === K.K1_B.TRAPDOOR_FLOOR && L.partnerOf(B.STONE) === 0);
check('a sliding door opens when you are near', L.doorWantsOpen([5, Y, 5], { x: 6, y: Y, z: 5.5 }) && !L.doorWantsOpen([5, Y, 5], { x: 12, y: Y, z: 5 }));

// ---- redstone (needs k1game.js to register) ----
if (game) {
  const set = (x, y, z, id) => R.hooks.set(x, y, z, id);
  R.clearAll();
  set(50, Y, 3, K.K1_B.SECRET_SHELF);
  set(51, Y, 3, B.REDSTONE_BLOCK);
  R.flush();
  check('a secret bookshelf opens when powered', W.getBlock(50, Y, 3) === K.K1_B.SECRET_SHELF_OPEN);
  set(51, Y, 3, 0); R.flush();
  check('and closes when the power goes', W.getBlock(50, Y, 3) === K.K1_B.SECRET_SHELF);
  set(50, Y, 5, K.K1_B.TRAPDOOR_FLOOR); set(50, Y, 6, B.REDSTONE_BLOCK); R.flush();
  check('a trapdoor floor opens too', W.getBlock(50, Y, 5) === K.K1_B.TRAPDOOR_FLOOR_OPEN);
  set(54, Y, 3, K.K1_B.ROOM_LAMP); set(55, Y, 3, K.K1_B.LIGHT_SWITCH_ON); R.flush();
  check('a switch that is on powers the lamp next to it', W.getBlock(54, Y, 3) === K.K1_B.ROOM_LAMP_ON);
  set(55, Y, 3, K.K1_B.LIGHT_SWITCH); R.flush();
  check('switched off, the lamp goes out', W.getBlock(54, Y, 3) === K.K1_B.ROOM_LAMP);
  check('open versions drop the closed block', R.dropOf(K.K1_B.SECRET_SHELF_OPEN) === K.K1_B.SECRET_SHELF && R.dropOf(K.K1_B.LANTERN_OFF) === B.LANTERN && R.HIDDEN_BLOCKS.has(K.K1_B.LIGHT_SWITCH_ON));
}

console.log(failed ? `\n${failed} FAILED` : '\nall K1 tests passed');
process.exit(failed ? 1 : 0);
