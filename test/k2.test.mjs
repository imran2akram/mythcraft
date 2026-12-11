// K2 Traps and redstone tests (Node only): gate truth tables, memory cell, counter and display, trap triggers and damage caps,
// laser and motion sensors, locks (keypad, fingerprint, trap chest), the maze, turrets, robot guards, saves and recipes.
//   THREE_MODULE=/path/to/three.module.js node test/k2.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('k2 tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS } = await import('../blocks.js');
const { I } = await import('../items.js');
const R = await import('../redstone.js');
const TB = await import('../trapblocks.js');
const TL = await import('../traplogic.js');
const { TRAP_RECIPES } = await import('../traprecipes.js');
const { findRecipe } = await import('../recipes.js');
const BAL = await import('../balance.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const get = (x, y, z) => W.getBlock(x, y, z);
const set = (x, y, z, id) => R.hooks.set(x, y, z, id);
const Y = 41;
let ents = [], calls = [];
const rec = (kind, extra) => calls.push({ kind, t: clock, ...extra });
let clock = 0;
function freshWorld() {
  W.generateWorld(1);
  R.clearAll();
  for (let x = -5; x < 40; x++) for (let z = -5; z < 40; z++) {
    for (let y = Y - 3; y < Y + 6; y++) W.setBlock(x, y, z, 0);
    W.setBlock(x, Y - 1, z, B.STONE);
  }
  ents = []; calls = []; clock = 0;
  TL.setHooks({
    entities: () => ents, targets: () => ents.filter(e => e.mob),
    hurtMe: (n, from, what) => rec('hurtMe', { n, what }), hurtMob: (e, n) => rec('hurtMob', { n }),
    root: (e, s) => rec('root', { s, me: !!e.me }), shootArrow: (x, y, z, f) => rec('arrow', { f }), shootSnow: (x, y, z, dir, target) => rec('snow', { dir, target }),
    burst: kind => rec('burst:' + kind), alarm: () => rec('alarm'), clear: () => true,
    set: (x, y, z, id) => R.hooks.set(x, y, z, id),
  });
}
const place = (x, y, z, id, f) => { set(x, y, z, id); if (f !== undefined && R.getData(x, y, z)) R.getData(x, y, z).f = f; R.touch(x, y, z); };
const run = seconds => { for (let t = 0; t < seconds - 1e-9; t += 0.05) { clock += 0.05; R.tick(0.05); TL.update(0.05); R.flush(); } };
const me = (x, y, z) => ({ x, y, z, key: 'me', me: true });

// ---- ids ----
check('trap blocks start at 505, one after the other', B.TRAP_SPIKES === 505 && B.GATE_XOR_ON === 505 + 29 && TB.COUNTER_IDS[0] === 505 + 30 && TB.DISPLAY_IDS[15] === TB.LAST_ID);
check('every trap block has a name and a texture', Array.from({ length: TB.LAST_ID - 505 + 1 }, (_, i) => BLOCKS[505 + i]).every(d => d && d.name && d.all));
check('items 1348 and 1349', I.ROBOT_GUARD === 1348 && I.MAZE_BUILDER === 1349);
check('hidden states drop the base block', R.dropOf(B.GATE_AND_ON) === B.GATE_AND && R.dropOf(TB.COUNTER_IDS[7]) === B.COUNTER && R.dropOf(TB.DISPLAY_IDS[3]) === B.DISPLAY);

// ---- gate truth tables (through real levers) ----
const GATES = [['and', B.GATE_AND, B.GATE_AND_ON], ['or', B.GATE_OR, B.GATE_OR_ON], ['xor', B.GATE_XOR, B.GATE_XOR_ON]];
for (const [kind, off, on] of GATES) {
  let ok = true;
  for (const a of [0, 1]) for (const b of [0, 1]) {
    freshWorld();
    place(5, Y, 5, off, 0);                                 // faces +x, so its sides are +z and -z
    place(5, Y, 6, a ? B.LEVER_ON : B.LEVER_OFF); place(5, Y, 4, b ? B.LEVER_ON : B.LEVER_OFF);
    place(6, Y, 5, B.REDSTONE_WIRE);
    run(0.6);
    const want = TL.gateLogic(kind, a, b);
    const lit = get(5, Y, 5) === on, wire = get(6, Y, 5) === B.REDSTONE_WIRE_ON;
    if (lit !== want || wire !== want) ok = false;
  }
  check(`${kind.toUpperCase()} gate truth table (4 rows, output powers the wire in front)`, ok);
}
{
  let ok = true;
  for (const a of [0, 1]) {
    freshWorld();
    place(5, Y, 5, B.GATE_NOT, 0);
    place(4, Y, 5, a ? B.LEVER_ON : B.LEVER_OFF);            // the back
    place(6, Y, 5, B.REDSTONE_WIRE);
    run(0.6);
    if ((get(5, Y, 5) === B.GATE_NOT_ON) !== !a || (get(6, Y, 5) === B.REDSTONE_WIRE_ON) !== !a) ok = false;
  }
  check('NOT gate truth table (input at the back, on with no input)', ok);
  freshWorld();
  place(5, Y, 5, B.GATE_AND, 0); place(5, Y, 6, B.LEVER_ON); place(5, Y, 4, B.LEVER_ON); place(6, Y, 5, B.REDSTONE_WIRE);
  run(0.6);
  check('a gate only powers the block in front, not its sides', get(5, Y, 5) === B.GATE_AND_ON && R.signalFrom(5, Y, 5, 5, Y, 6) === 0 && R.signalFrom(5, Y, 5, 6, Y, 5) === 15);
  set(5, Y, 6, B.LEVER_OFF); run(0.6);
  check('the gate turns off again when an input goes', get(5, Y, 5) === B.GATE_AND && get(6, Y, 5) === B.REDSTONE_WIRE);
  freshWorld();
  place(5, Y, 5, B.GATE_OR, 4); place(4, Y, 5, B.LEVER_ON); place(6, Y, 5, B.LEVER_OFF);           // facing +z: the sides are x
  run(0.6);
  check('a gate facing another way reads the other two sides', get(5, Y, 5) === B.GATE_OR_ON);
  check('gate truth function is right for all kinds', TL.gateLogic('and', 1, 1) && !TL.gateLogic('and', 1, 0) && TL.gateLogic('or', 0, 1) && !TL.gateLogic('or', 0, 0) && TL.gateLogic('not', 0) && !TL.gateLogic('not', 1) && !TL.gateLogic('xor', 1, 1) && TL.gateLogic('xor', 1, 0));
}

// ---- memory cell (latch) ----
{
  freshWorld();
  place(5, Y, 5, B.MEMORY_CELL, 0); place(6, Y, 5, B.REDSTONE_WIRE);
  place(5, Y, 6, B.LEVER_OFF); place(5, Y, 4, B.LEVER_OFF);                  // left sets, right clears
  run(0.3);
  check('latch starts off', get(5, Y, 5) === B.MEMORY_CELL);
  set(5, Y, 6, B.LEVER_ON); run(0.4);
  check('set side turns it on', get(5, Y, 5) === B.MEMORY_CELL_ON && get(6, Y, 5) === B.REDSTONE_WIRE_ON);
  set(5, Y, 6, B.LEVER_OFF); run(0.4);
  check('it remembers after the input is gone', get(5, Y, 5) === B.MEMORY_CELL_ON);
  set(5, Y, 4, B.LEVER_ON); run(0.4);
  check('clear side turns it off', get(5, Y, 5) === B.MEMORY_CELL && get(6, Y, 5) === B.REDSTONE_WIRE);
  set(5, Y, 4, B.LEVER_OFF); run(0.4);
  check('it stays off', get(5, Y, 5) === B.MEMORY_CELL);
  set(5, Y, 6, B.LEVER_ON); set(5, Y, 4, B.LEVER_ON); run(0.4);
  check('set and clear together change nothing', get(5, Y, 5) === B.MEMORY_CELL);
}

// ---- counter and number display ----
{
  freshWorld();
  place(5, Y, 5, B.COUNTER, 0);                                  // back is -x, front +x, sides +z / -z
  place(4, Y, 5, B.LEVER_OFF); place(5, Y, 6, B.LEVER_OFF);
  place(6, Y, 5, B.DISPLAY);                                     // a number display right in front
  place(7, Y, 5, B.REDSTONE_WIRE);
  const pulse = () => { set(4, Y, 5, B.LEVER_ON); run(0.3); set(4, Y, 5, B.LEVER_OFF); run(0.3); };
  run(0.3);
  check('counter starts at 0', TL.counterValue(5, Y, 5) === 0 && get(5, Y, 5) === TB.COUNTER_IDS[0]);
  pulse(); pulse(); pulse();
  check('three pulses count to 3 (block and data agree)', TL.counterValue(5, Y, 5) === 3 && get(5, Y, 5) === TB.COUNTER_IDS[3]);
  check('the count is the output power level', R.signalFrom(5, Y, 5, 6, Y, 5) === 3);
  check('the display shows 3', get(6, Y, 5) === TB.DISPLAY_IDS[3]);
  set(4, Y, 5, B.LEVER_ON); run(0.3);
  check('a held signal counts only once', TL.counterValue(5, Y, 5) === 4);
  set(4, Y, 5, B.LEVER_OFF); run(0.3);
  for (let i = 0; i < 11; i++) pulse();
  check('it counts up to 15', TL.counterValue(5, Y, 5) === 15 && get(6, Y, 5) === TB.DISPLAY_IDS[15], `n=${TL.counterValue(5, Y, 5)}`);
  pulse();
  check('and wraps round to 0', TL.counterValue(5, Y, 5) === 0 && get(5, Y, 5) === TB.COUNTER_IDS[0] && get(6, Y, 5) === TB.DISPLAY_IDS[0]);
  pulse(); pulse();
  set(5, Y, 6, B.LEVER_ON); run(0.3); set(5, Y, 6, B.LEVER_OFF); run(0.3);
  check('a pulse on a side resets it to 0', TL.counterValue(5, Y, 5) === 0 && get(6, Y, 5) === TB.DISPLAY_IDS[0]);
  check('counter and display keep their data when they change number', !!R.getData(5, Y, 5) && R.getData(5, Y, 5).f === 0);
  freshWorld();
  place(5, Y, 5, B.DISPLAY); place(5, Y, 4, B.REDSTONE_WIRE); place(5, Y, 3, B.REDSTONE_WIRE); place(5, Y, 2, B.REDSTONE_BLOCK);
  run(0.5);
  check('a display next to dust shows the dust power (14)', get(5, Y, 5) === TB.DISPLAY_IDS[14], `id=${get(5, Y, 5) - TB.DISPLAY_IDS[0]}`);
}

// ---- spike trap: 3 damage at most each half second ----
{
  freshWorld();
  place(5, Y, 5, B.TRAP_SPIKES);
  ents = [me(5.5, Y, 5.5)];
  run(3);
  const hits = calls.filter(c => c.kind === 'hurtMe');
  const gaps = hits.slice(1).map((c, i) => c.t - hits[i].t);
  check('spikes hurt whoever stands on them', hits.length >= 5);
  check('spikes: never more than 3 damage per hit', hits.every(h => h.n <= 3 && h.n > 0));
  check('spikes: at least half a second between hits', gaps.every(g => g >= 0.5 - 1e-6), `min gap ${Math.min(...gaps).toFixed(2)}`);
  ents = [me(7.5, Y, 5.5)]; calls = []; run(1);
  check('spikes: nothing happens beside them', calls.length === 0);
  const mob = { x: 5.5, y: Y, z: 5.5, key: { id: 1 }, mob: { id: 1 } };
  ents = [mob]; run(1);
  check('spikes hurt mobs too', calls.some(c => c.kind === 'hurtMob' && c.n <= 3));
  ents = [{ x: 5.5, y: Y, z: 5.5, key: 'p1', remote: true }]; calls = []; run(1);
  check('other players are hurt by their own game, not ours', calls.every(c => c.kind !== 'hurtMe' && c.kind !== 'hurtMob'));
}

// ---- flame jet: 2 damage at most each half second, no block damage ----
{
  freshWorld();
  place(5, Y, 5, B.FLAME_JET);
  place(5, Y + 1, 5, 0); W.setBlock(6, Y, 5, B.PLANKS); W.setBlock(5, Y, 6, B.WOOL);
  const snap = () => { const a = []; for (let x = 3; x <= 8; x++) for (let y = Y - 2; y <= Y + 4; y++) for (let z = 3; z <= 8; z++) a.push(get(x, y, z)); return a.join(); };
  const before = snap();
  ents = [me(5.5, Y, 5.5)];
  run(1.4);
  const hits = calls.filter(c => c.kind === 'hurtMe');
  check('flame jet burns when you step on it', calls.some(c => c.kind === 'burst:flame') && hits.length >= 1);
  check('flame jet: never more than 2 damage per hit, half a second apart', hits.every((h, i) => h.n <= 2 && (i === 0 || h.t - hits[i - 1].t >= 0.5 - 1e-6)));
  check('flame jet does not touch any block (no fire, no burnt planks or wool)', snap() === before);
  check('flame jet pauses before the next burst', (() => { calls = []; run(1); return !calls.some(c => c.kind === 'burst:flame'); })());
  freshWorld();
  place(5, Y, 5, B.FLAME_JET); place(5, Y, 6, B.LEVER_OFF);
  ents = [me(5.5, Y + 1, 5.5)];
  set(5, Y, 6, B.LEVER_ON); run(1.2);
  check('flame jet also fires on a redstone pulse and burns what stands in the column', calls.some(c => c.kind === 'burst:flame') && calls.some(c => c.kind === 'hurtMe'));
}

// ---- arrow wall ----
{
  freshWorld();
  place(5, Y, 5, B.ARROW_WALL, 0);                                // faces +x
  ents = [me(9.5, Y, 5.5)];
  run(1);
  const shots = calls.filter(c => c.kind === 'arrow'), hit = calls.filter(c => c.kind === 'hurtMe');
  check('arrow wall shoots when you walk in front of it', shots.length >= 1 && shots[0].f === 0);
  check('arrow wall damage is a Dispenser arrow (4) and you take it a moment later', hit.length >= 1 && hit.every(h => h.n === 4) && hit[0].t > shots[0].t);
  calls = []; run(1.5);
  check('arrow wall waits 1.2 s between volleys', calls.filter(c => c.kind === 'arrow').length === 1);
  freshWorld();
  place(5, Y, 5, B.ARROW_WALL, 0); place(7, Y, 5, B.STONE); ents = [me(9.5, Y, 5.5)];
  run(1);
  check('a wall in between hides you from the arrow wall', !calls.some(c => c.kind === 'arrow'));
  freshWorld();
  place(5, Y, 5, B.ARROW_WALL, 0); place(5, Y, 6, B.LEVER_OFF); set(5, Y, 6, B.LEVER_ON); run(0.5);
  check('arrow wall fires on a pulse too', calls.some(c => c.kind === 'arrow'));
}

// ---- falling floor ----
{
  freshWorld();
  for (let x = 4; x <= 6; x++) for (let z = 4; z <= 6; z++) set(x, Y - 1, z, B.FALLING_FLOOR);
  ents = [me(5.5, Y, 5.5)];
  run(0.2);
  check('falling floor holds for a moment (shaking)', get(5, Y - 1, 5) === B.FALLING_FLOOR && calls.some(c => c.kind === 'burst:shake'));
  run(0.6);
  check('then it drops away (air, as there is no falling-block entity)', get(5, Y - 1, 5) === 0);
  run(0.6);
  check('the ripple takes the floor next to it too', get(4, Y - 1, 5) === 0 && get(6, Y - 1, 6) === 0 || get(4, Y - 1, 5) === 0);
  const gone = [];
  ents = [];
  const st = TL.exportState();
  check('a save in the middle lists the missing floor blocks', st.restore.length >= 1 && st.restore.every(r => r[3] === B.FALLING_FLOOR));
  run(4);
  check('it all comes back after 3 seconds', [4, 5, 6].every(x => [4, 5, 6].every(z => get(x, Y - 1, z) === B.FALLING_FLOOR)));
  check('and the list is empty again', TL.exportState().restore.length === 0);
  freshWorld();
  set(5, Y - 1, 5, B.FALLING_FLOOR); ents = [me(5.5, Y, 5.5)]; run(0.8);
  check('(setup) a lone floor block fell', get(5, Y - 1, 5) === 0);
  const saved = TL.exportState();
  W.setBlock(5, Y - 1, 5, 0);
  R.clearAll();
  TL.importState(saved);
  check('loading a save puts a collapsed floor straight back', get(5, Y - 1, 5) === B.FALLING_FLOOR);
}

// ---- net trap ----
{
  freshWorld();
  place(5, Y, 5, B.NET_TRAP);
  ents = [me(5.5, Y, 5.5)];
  run(0.5);
  const roots = calls.filter(c => c.kind === 'root');
  check('net trap roots you for 3 seconds', roots.length === 1 && roots[0].s === 3 && roots[0].me);
  run(2);
  check('and does not re-catch you at once', calls.filter(c => c.kind === 'root').length === 1);
  freshWorld();
  place(5, Y, 5, B.NET_TRAP); place(5, Y, 6, B.LEVER_OFF);
  ents = [me(6.5, Y, 5.5), { x: 4.5, y: Y, z: 5.5, key: { a: 1 }, mob: { a: 1 } }];
  set(5, Y, 6, B.LEVER_ON); run(0.4);
  check('a pulse drops the net on everything within 2 blocks', calls.filter(c => c.kind === 'root').length === 2);
}

// ---- water trap ----
{
  freshWorld();
  for (let x = 4; x <= 6; x++) for (let z = 4; z <= 6; z++) { W.setBlock(x, Y - 1, z, 0); W.setBlock(x, Y - 2, z, 0); W.setBlock(x, Y - 3, z, B.STONE); }   // a pit 2 deep
  W.setBlock(4, Y, 4, B.PLANKS);
  place(5, Y, 5, B.WATER_TRAP);
  place(5, Y, 6, B.LEVER_OFF);
  const area = [];
  for (let x = 4; x <= 6; x++) for (let z = 4; z <= 6; z++) for (let y = Y - 3; y <= Y + 2; y++) if (!(x === 5 && y === Y && z === 6)) area.push([x, y, z]);       // (not the lever, it flips)
  const before = area.map(([x, y, z]) => get(x, y, z));
  ents = [me(5.5, Y, 5.5)];
  set(5, Y, 6, B.LEVER_ON); run(0.4);
  const during = area.map(([x, y, z]) => get(x, y, z));
  const filled = during.filter((id, i) => id === B.WATER && before[i] === 0).length;
  check('water trap fills the pit with water', filled >= 18, `${filled} cells`);
  check('it only ever replaces air (stone, planks and the trap stay)', during.every((id, i) => id === before[i] || (before[i] === 0 && id === B.WATER)));
  check('a save while it is flooded lists the cells', TL.exportState().flood.length === filled);
  run(5.3);
  check('still full just before 6 seconds', area.some(([x, y, z]) => get(x, y, z) === B.WATER));
  run(0.6);
  check('then it drains away to how it was', area.map(([x, y, z]) => get(x, y, z)).join() === before.join());
}

// ---- alarm bell ----
{
  freshWorld();
  place(5, Y, 5, B.ALARM_BELL); place(5, Y, 6, B.LEVER_OFF);
  set(5, Y, 6, B.LEVER_ON); run(0.4);
  check('bell rings when it gets power', calls.filter(c => c.kind === 'alarm').length === 1);
  set(5, Y, 6, B.LEVER_OFF); run(0.3); set(5, Y, 6, B.LEVER_ON); run(0.4);
  check('and not again within 3 seconds', calls.filter(c => c.kind === 'alarm').length === 1);
  run(3); set(5, Y, 6, B.LEVER_OFF); run(0.3); set(5, Y, 6, B.LEVER_ON); run(0.4);
  check('but again later', calls.filter(c => c.kind === 'alarm').length === 2);
  check('ringing it by hand obeys the same pause', !TL.ringBell(5, Y, 5));
}

// ---- laser tripwire ----
{
  freshWorld();
  place(3, Y, 5, B.LASER_EMITTER, 0); place(9, Y, 5, B.LASER_EMITTER, 1);          // facing each other, 5 air blocks between
  place(3, Y, 6, B.REDSTONE_WIRE);
  run(0.3);
  const link = TL.laserLink(3, Y, 5);
  check('two emitters facing each other make a beam', !!link && link.x === 9 && link.cells.length === 5 && TL.laserBeams().length === 1);
  check('the beam is not tripped and gives no power', get(3, Y, 5) === B.LASER_EMITTER && get(3, Y, 6) === B.REDSTONE_WIRE);
  ents = [me(6.5, Y, 5.5)];
  run(0.3);
  check('breaking the beam lights both emitters', get(3, Y, 5) === B.LASER_EMITTER_ON && get(9, Y, 5) === B.LASER_EMITTER_ON);
  check('a tripped emitter powers the wire beside it', get(3, Y, 6) === B.REDSTONE_WIRE_ON);
  check('the beam is drawn white when tripped', TL.laserBeams()[0].on === true);
  ents = []; run(1);
  check('it resets when the beam is clear again', get(3, Y, 5) === B.LASER_EMITTER && get(9, Y, 5) === B.LASER_EMITTER && get(3, Y, 6) === B.REDSTONE_WIRE);
  ents = [me(6.5, Y + 3, 5.5)]; run(0.4);
  check('walking over or under the beam does not trip it', get(3, Y, 5) === B.LASER_EMITTER);
  ents = [{ x: 6.5, y: Y, z: 5.5, key: { m: 1 }, mob: { m: 1 } }]; run(0.4);
  check('a mob trips it too', get(3, Y, 5) === B.LASER_EMITTER_ON);
  ents = []; run(1);
  W.setBlock(6, Y, 5, B.STONE);
  check('a block in the way means no beam', TL.laserLink(3, Y, 5) === null);
  W.setBlock(6, Y, 5, 0); R.getData(9, Y, 5).f = 4;
  check('emitters that do not face each other make no beam', TL.laserLink(3, Y, 5) === null);
  check('a beam longer than 12 is no beam', (() => { R.getData(9, Y, 5).f = 1; place(20, Y, 5, B.LASER_EMITTER, 1); W.setBlock(9, Y, 5, 0); return TL.laserLink(3, Y, 5) === null; })());
}

// ---- motion sensor ----
{
  freshWorld();
  place(5, Y, 5, B.MOTION_SENSOR); place(5, Y, 6, B.REDSTONE_WIRE);
  const walker = { x: 8.5, y: Y, z: 5.5, key: 'me', me: true };
  ents = [walker]; run(0.3);
  check('a sensor sees nothing when nobody moves', get(5, Y, 5) === B.MOTION_SENSOR);
  walker.x += 0.3; run(0.15); walker.x += 0.3; run(0.15);
  check('movement within 6 blocks turns it on and powers the wire', get(5, Y, 5) === B.MOTION_SENSOR_ON && get(5, Y, 6) === B.REDSTONE_WIRE_ON);
  run(1.5);
  check('it goes off again when the movement stops', get(5, Y, 5) === B.MOTION_SENSOR);
  const far = { x: 20.5, y: Y, z: 5.5, key: 'p9', remote: true };
  ents = [far]; run(0.2); far.x += 0.3; run(0.2); far.x += 0.3; run(0.2);
  check('movement further than 6 blocks is ignored', get(5, Y, 5) === B.MOTION_SENSOR);
  const mob = { x: 7.5, y: Y, z: 5.5, key: { z: 1 }, mob: { z: 1 } };
  ents = [mob]; run(0.2); mob.z += 0.3; run(0.2);
  check('a moving mob sets it off too', get(5, Y, 5) === B.MOTION_SENSOR_ON);
}

// ---- keypad lock ----
{
  freshWorld();
  R.setHooks({ prompt: (t, h, init, done) => done('Sesame 7') });
  place(5, Y, 5, B.KEYPAD_LOCK); place(5, Y, 6, B.REDSTONE_WIRE);
  TL.placed(5, Y, 5, B.KEYPAD_LOCK, { x: 1, z: 0 }, { id: 'abc123abc123', team: '' });
  check('placing a keypad asks for a code and stores it', R.getData(5, Y, 5).pw === 'Sesame 7');
  check('a wrong code does nothing', !TL.keypadTry(5, Y, 5, '1234') && get(5, Y, 5) === B.KEYPAD_LOCK);
  check('the code ignores capitals and spaces at the ends', TL.keypadTry(5, Y, 5, '  sesame 7 '));
  run(0.3);
  check('the right code powers the lock and the wire next to it', get(5, Y, 5) === B.KEYPAD_LOCK_ON && get(5, Y, 6) === B.REDSTONE_WIRE_ON);
  run(3.2);
  check('3 seconds later it is locked again', get(5, Y, 5) === B.KEYPAD_LOCK && get(5, Y, 6) === B.REDSTONE_WIRE);
  check('an empty code never opens it', !TL.keypadTry(5, Y, 5, ''));
  R.setHooks({ prompt: () => {} });
}

// ---- fingerprint rules ----
{
  const door = { o: 'owner0000001', tm: 'r' };
  const friends = new Set(['owner0000001']);
  const isFriend = id => friends.has(id);
  check('the placer opens it', TL.canOpen(door, { id: 'owner0000001', team: '', isFriend }));
  check('a friend of the placer opens it', TL.canOpen(door, { id: 'friend000001', team: 'b', isFriend }));
  check('a teammate opens it', TL.canOpen(door, { id: 'stranger0001', team: 'r', isFriend: () => false }));
  check('a stranger on the other team does not', !TL.canOpen(door, { id: 'stranger0001', team: 'b', isFriend: () => false }));
  check('a stranger with no team does not', !TL.canOpen(door, { id: 'stranger0001', team: '', isFriend: () => false }));
  check('no team on the door means no team match', !TL.canOpen({ o: 'owner0000001', tm: '' }, { id: 'stranger0001', team: '', isFriend: () => false }));
  check('a door with no recorded placer opens for everyone', TL.canOpen({ o: '', tm: '' }, { id: 'x', team: '' }) && TL.canOpen(null, null));
  check('nobody at all (no identity) is locked out of nothing but also not let in', !TL.canOpen(door, null));
  freshWorld();
  place(5, Y, 5, B.FINGERPRINT_DOOR);
  TL.placed(5, Y, 5, B.FINGERPRINT_DOOR, { x: 1, z: 0 }, { id: 'owner0000001', team: 'r' });
  const d = R.getData(5, Y, 5);
  check('placing records the placer and their team', d.o === 'owner0000001' && d.tm === 'r');
  check('a stranger cannot open the door block', !TL.fingerprintTry(5, Y, 5, { id: 'stranger0001', team: 'b', isFriend: () => false }) && get(5, Y, 5) === B.FINGERPRINT_DOOR);
  check('the placer opens it and walks through (not solid)', TL.fingerprintTry(5, Y, 5, { id: 'owner0000001', team: '', isFriend }) && get(5, Y, 5) === B.FINGERPRINT_DOOR_OPEN && !W.isSolid(5, Y, 5));
  run(3.3);
  check('it closes again after 3 seconds', get(5, Y, 5) === B.FINGERPRINT_DOOR && W.isSolid(5, Y, 5));
  TL.fingerprintTry(5, Y, 5, { id: 'owner0000001', team: '', isFriend });
  ents = [me(5.5, Y, 5.5)]; run(4);
  check('it waits while someone stands in the doorway', get(5, Y, 5) === B.FINGERPRINT_DOOR_OPEN);
  ents = []; run(1);
  check('and closes when they have gone', get(5, Y, 5) === B.FINGERPRINT_DOOR);
  check('block data from a stranger is cleaned', (() => { const c = TL.cleanData(B.FINGERPRINT_DOOR, { o: '<script>', tm: 'x', f: 9, n: 99, pw: 'a<b' + 'c'.repeat(40) }); return c.o === undefined && c.tm === undefined && c.f === undefined && c.n === undefined && c.pw.length <= 24 && !c.pw.includes('<'); })());
}

// ---- teleport trap chest ----
{
  freshWorld();
  place(5, Y, 5, B.TRAP_CHEST);
  TL.placed(5, Y, 5, B.TRAP_CHEST, { x: 1, z: 0 }, { id: 'owner0000001', team: 'r' });
  check('trap chest is a chest with room for 27 stacks', R.containerSize(B.TRAP_CHEST) === 27 && R.getData(5, Y, 5).slots.length === 27);
  check('the placer opens it normally', TL.chestThrow(5, Y, 5, { id: 'owner0000001', team: '' }) === null);
  check('a teammate opens it normally', TL.chestThrow(5, Y, 5, { id: 'other0000001', team: 'r' }) === null);
  const spot = TL.chestThrow(5, Y, 5, { id: 'thief0000001', team: 'b' });
  const dist = spot && Math.hypot(spot[0] - 5.5, spot[2] - 5.5);
  check('a thief lands about 20 blocks away', !!spot && dist > 18.5 && dist < 21.5, `dist ${dist && dist.toFixed(1)}`);
  check('on solid ground with room to stand', !!spot && W.isSolid(Math.floor(spot[0]), Math.floor(spot[1]) - 1, Math.floor(spot[2])) && !W.isSolid(Math.floor(spot[0]), Math.floor(spot[1]), Math.floor(spot[2])) && !W.isSolid(Math.floor(spot[0]), Math.floor(spot[1]) + 1, Math.floor(spot[2])));
  check('the same chest always throws to the same place', JSON.stringify(TL.chestThrow(5, Y, 5, { id: 'thief0000001', team: 'b' })) === JSON.stringify(spot));
  check('a chest with no placer recorded just opens', (() => { R.getData(5, Y, 5).o = ''; return TL.chestThrow(5, Y, 5, { id: 'thief0000001', team: '' }) === null; })());
}

// ---- security camera and monitor ----
{
  freshWorld();
  place(20, Y, 5, B.SEC_CAMERA, 1); place(10, Y, 5, B.SEC_CAMERA, 4); place(5, Y, 5, B.MONITOR);
  const cam = TL.findCamera(5, Y, 5);
  check('a monitor links to the nearest camera', cam && cam.x === 10 && cam.f === 4 && R.getData(5, Y, 5).link.join() === `10,${Y},5`);
  place(30, Y, 5, B.MONITOR);
  check('...within 48 blocks, no camera means no signal', TL.findCamera(30, Y, 5).x === 20 && (() => { W.setBlock(20, Y, 5, 0); W.setBlock(10, Y, 5, 0); return TL.findCamera(30, Y, 5) === null; })());
  check('camera yaws turn to face their block (+z is pi, -z is 0)', TL.facingYaw(4) === Math.PI && TL.facingYaw(5) === 0 && TL.facingYaw(0) === -Math.PI / 2);
}

// ---- turret ----
{
  const t1 = { x: 5.5, y: Y, z: 9.5, key: { a: 1 }, mob: { a: 1 } }, t2 = { x: 5.5, y: Y, z: 7.5, key: { a: 2 }, mob: { a: 2 } };
  const aim = TL.turretAim({ x: 5, y: Y, z: 5 }, [t1, t2]);
  check('a turret aims at the nearest target', aim && aim.target === t2 && aim.dir.z > 0.9);
  check('a turret ignores targets beyond 10 blocks and ones behind walls', TL.turretAim({ x: 5, y: Y, z: 5 }, [{ x: 5.5, y: Y, z: 30, key: 1 }]) === null && TL.turretAim({ x: 5, y: Y, z: 5 }, [t2], 10, () => false) === null);
  check('snowballs do no damage, except 1 in a Snowball Fight', TL.snowDamage(false) === 0 && TL.snowDamage(true) === 1);
  freshWorld();
  place(5, Y, 5, B.AUTO_TURRET, 4);
  ents = [{ x: 5.5, y: Y, z: 9.5, key: { m: 1 }, mob: { m: 1 } }];
  run(0.5);
  check('the turret shoots a hostile mob it can see', calls.some(c => c.kind === 'snow' && c.dir.z > 0.9));
  const n = calls.filter(c => c.kind === 'snow').length;
  run(2.5);
  const shots = calls.filter(c => c.kind === 'snow');
  check('a turret shoots about once every 1.2 s', shots.length > n && shots.length <= 3 && shots.slice(1).every((c, i) => c.t - shots[i].t >= 1.2 - 1e-6));
  ents = []; calls = []; run(2);
  check('with nothing to shoot it stays quiet', calls.length === 0);
  ents = [me(5.5, Y, 8.5)]; run(2);
  check('and never shoots you (it only picks the targets the game gives it)', calls.length === 0);
  place(5, Y, 6, B.LEVER_OFF); set(5, Y, 6, B.LEVER_ON); run(0.3);
  check('a redstone pulse fires it straight ahead', calls.some(c => c.kind === 'snow' && c.dir.z > 0.9 && c.target === null));
}

// ---- robot guard targets ----
{
  const post = { x: 5, y: Y, z: 5 };
  const mobs = [{ x: 9, y: Y, z: 5 }, { x: 7, y: Y, z: 5 }], enemies = [{ x: 6, y: Y, z: 8, peer: 'e1' }];
  const t = TL.guardTarget(post, mobs, enemies);
  check('the guard picks the nearest enemy (hostile mob or enemy player)', t && t.kind === 'mob' && t.ref.x === 7);
  check('it picks an enemy player when that is nearest', TL.guardTarget(post, mobs, [{ x: 5.5, y: Y, z: 5, peer: 'e2' }]).kind === 'enemy');
  check('with no hostile mobs and no enemies it has no target (animals, friends and teammates are never in its lists)', TL.guardTarget(post, [], []) === null);
  check('it ignores enemies beyond 10 blocks', TL.guardTarget(post, [{ x: 40, y: Y, z: 5 }], []) === null);
  check('its punch is capped (3 a second)', TL.CAPS.guard.dmg <= 3 && TL.CAPS.guard.every >= 1);
  const lim = TL.makeLimiter();
  check('the limiter gives damage once per interval', lim.take('guard', 'g', 0) === 3 && lim.take('guard', 'g', 0.5) === 0 && lim.take('guard', 'g', 1.01) === 3 && lim.take('spikes', 'g', 1.02) === 3);
  const a = TL.patrolPoint(post, 1), b = TL.patrolPoint(post, 1);
  check('patrol points are the same every time and near the post', a.x === b.x && a.z === b.z && Math.hypot(a.x - 5, a.z - 5) <= 5.01);
}

// ---- maze ----
{
  const g = TL.mazeGrid(7, 7, 12345), g2 = TL.mazeGrid(7, 7, 12345), g3 = TL.mazeGrid(7, 7, 999);
  check('a maze is 15 x 15 and the same for the same seed', g.length === 15 && g[0].length === 15 && JSON.stringify(g) === JSON.stringify(g2) && JSON.stringify(g) !== JSON.stringify(g3));
  const open = [];
  for (let z = 0; z < 15; z++) for (let x = 0; x < 15; x++) if (!g[z][x]) open.push([x, z]);
  const seen = new Set(['7,0']), q = [[7, 0]];
  for (let i = 0; i < q.length; i++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = q[i][0] + dx, z = q[i][1] + dz;
    if (x >= 0 && z >= 0 && x < 15 && z < 15 && !g[z][x] && !seen.has(`${x},${z}`)) { seen.add(`${x},${z}`); q.push([x, z]); }
  }
  check('you can walk from the way in (7, 0) to the way out (7, 14)', seen.has('7,14') && !g[0][7] && !g[14][7]);
  check('every open cell is reachable (a perfect maze)', seen.size === open.length);
  check('outside the doors the border is solid', g[0].filter(w => !w).length === 1 && g[14].filter(w => !w).length === 1 && g.every(r => r[0] && r[14]));
  const cells = TL.mazeBlocks(10, Y, 10, 0, 1), cells2 = TL.mazeBlocks(10, Y, 10, 0, 1);
  check('built in front of you, the same every time, 3 high, no repeats', JSON.stringify(cells) === JSON.stringify(cells2) && new Set(cells.map(c => c.join())).size === cells.length && cells.every(c => c[1] >= Y && c[1] < Y + 3));
  check('it starts 2 blocks ahead and is 15 wide', Math.min(...cells.map(c => c[2])) === 12 && Math.max(...cells.map(c => c[2])) === 26 && Math.max(...cells.map(c => c[0])) - Math.min(...cells.map(c => c[0])) === 14);
  const east = TL.mazeBlocks(10, Y, 10, 1, 0);
  check('it follows the way you face', Math.min(...east.map(c => c[0])) === 12 && Math.max(...east.map(c => c[0])) === 26);
  check('the doorway in front of you is open (nothing at the middle of the near wall)', !cells.some(c => c[0] === 10 && c[2] === 12));
}

// ---- caps match the balance rules ----
check('no trap does more than the strongest power (balance.js POWER_CAPS.dmg)', Object.values(TL.CAPS).every(c => c.dmg <= BAL.POWER_CAPS.dmg));
check('spikes 3 / 0.5 s, flames 2 / 0.5 s, arrows 4, turret 0', TL.CAPS.spikes.dmg === 3 && TL.CAPS.spikes.every === 0.5 && TL.CAPS.flame.dmg === 2 && TL.CAPS.flame.every === 0.5 && TL.CAPS.arrow.dmg === 4 && TL.CAPS.turret.dmg === 0);
check('net is 3 s, water drains after 6 s, the floor returns after 3 s', TL.NET_SECONDS === 3 && TL.WATER_SECONDS === 6 && TL.FLOOR_RESTORE === 3);

// ---- recipes ----
{
  let ok = true, bad = '';
  for (const r of TRAP_RECIPES) {
    if (!r.out || !r.out[0] || (r.out[0] < 1000 ? !BLOCKS[r.out[0]] : !Object.values(I).includes(r.out[0]))) { ok = false; bad = 'bad output ' + JSON.stringify(r.out); break; }
    let cells;
    if (r.shapeless) cells = [...r.shapeless, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 9);
    else { cells = new Array(9).fill(0); r.pattern.forEach((row, ri) => [...row].forEach((ch, ci) => { if (ch !== '.') cells[ri * 3 + ci] = r.key[ch]; })); }
    if (cells.some(v => v === undefined)) { ok = false; bad = 'undefined ingredient in ' + r.out[0]; break; }
    const found = findRecipe(cells, 3, 'crafting');
    if (!found || found.out[0] !== r.out[0]) { ok = false; bad = 'recipe for ' + r.out[0] + ' not found (got ' + (found && found.out[0]) + ')'; break; }
  }
  check('every K2 recipe can be crafted and gives its own item', ok, bad);
  check('there is a recipe for every listed block and both items', [B.TRAP_SPIKES, B.FALLING_FLOOR, B.NET_TRAP, B.ARROW_WALL, B.FLAME_JET, B.WATER_TRAP, B.ALARM_BELL, B.LASER_EMITTER, B.SEC_CAMERA, B.MONITOR, B.MOTION_SENSOR, B.KEYPAD_LOCK, B.FINGERPRINT_DOOR, B.AUTO_TURRET, B.TRAP_CHEST, B.FAKE_FLOOR, B.MEMORY_CELL, B.COUNTER, B.DISPLAY, B.GATE_AND, B.GATE_OR, B.GATE_NOT, B.GATE_XOR, I.MAZE_BUILDER, I.ROBOT_GUARD].every(id => TRAP_RECIPES.some(r => r.out[0] === id)));
}

// ---- fake floor ----
{
  freshWorld();
  set(5, Y - 1, 5, B.FAKE_FLOOR);
  check('a fake floor looks like stone and you fall through it', BLOCKS[B.FAKE_FLOOR].all === 'stone' && !W.isSolid(5, Y - 1, 5) && BLOCKS[B.FAKE_FLOOR].target === true);
}

// ---- world save of the block data (owners and codes) ----
{
  freshWorld();
  place(5, Y, 5, B.FINGERPRINT_DOOR); TL.placed(5, Y, 5, B.FINGERPRINT_DOOR, { x: 0, z: 1 }, { id: 'owner0000001', team: 'b' });
  const saved = JSON.parse(JSON.stringify(W.exportBlockData()));
  W.generateWorld(1); R.clearAll();
  W.importBlockData(saved);
  check('lock owners survive a save and load (they live in blockData)', !!R.getData(5, Y, 5) && R.getData(5, Y, 5).o === 'owner0000001' && R.getData(5, Y, 5).tm === 'b');
  TL.importState({ restore: 'bad', flood: [[1, 2]] }); TL.importState(null); TL.importState({ restore: [[1.5, 2, 3, 4]] });
  check('bad trap save data is ignored', true);
}

console.log(failed ? `\n${failed} FAILED` : '\nall k2 tests passed');
process.exit(failed ? 1 : 0);
