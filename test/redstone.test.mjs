// Redstone machine tests (Node only): wire power, piston limits, rail shapes, hoppers, doors, saving.
// world.js imports Three.js, so point THREE_MODULE at a local three.module.js (version 0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/redstone.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('redstone tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS } = await import('../blocks.js');
const { I } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const R = await import('../redstone.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const get = (x, y, z) => W.getBlock(x, y, z);
const set = (x, y, z, id) => R.hooks.set(x, y, z, id);        // the default hook tells the machines about the change
const Y = 41;                                                  // a stone floor at y = 40, high above the hills

function freshWorld() {
  W.generateWorld(1);
  R.clearAll();
  for (let x = -5; x < 40; x++) for (let z = -5; z < 40; z++) {
    for (let y = Y; y < Y + 5; y++) W.setBlock(x, y, z, 0);
    W.setBlock(x, Y - 1, z, B.STONE);
  }
}
const place = (x, y, z, id, f) => { set(x, y, z, id); if (f !== undefined && R.getData(x, y, z)) R.getData(x, y, z).f = f; };

// ---- ids ----
check('machine blocks are consecutive and line up with BLOCKS', B.PASSWORD_DOOR_OPEN === B.REDSTONE_WIRE + 25 && BLOCKS[B.REDSTONE_WIRE].name === 'Redstone Dust' && BLOCKS[B.PASSWORD_DOOR_OPEN].name === 'Password Door (open)');
check('every machine block has a name', BLOCKS.slice(58).every(b => b && b.name));
check('items follow the other features (consecutive)', I.JETPACK === I.MINECART + 1 && I.MINECART >= 1000);

// ---- wire power ----
freshWorld();
place(0, Y, 0, B.LEVER_ON);
for (let x = 1; x <= 18; x++) place(x, Y, 0, B.REDSTONE_WIRE);
R.flush();
let lit = 0;
for (let x = 1; x <= 18; x++) if (get(x, Y, 0) === B.REDSTONE_WIRE_ON) lit++;
check('dust carries power 15 blocks', lit === 15 && get(15, Y, 0) === B.REDSTONE_WIRE_ON && get(16, Y, 0) === B.REDSTONE_WIRE, `lit=${lit}`);
set(0, Y, 0, B.LEVER_OFF);
R.flush();
check('wire goes dark when the lever is off', [1, 5, 15].every(x => get(x, Y, 0) === B.REDSTONE_WIRE));
set(0, Y, 0, B.LEVER_ON);
set(9, Y, 0, 0);                                               // break the line
R.flush();
check('breaking the wire cuts the power', get(8, Y, 0) === B.REDSTONE_WIRE_ON && get(10, Y, 0) === B.REDSTONE_WIRE);
set(9, Y, 0, B.REDSTONE_WIRE);
R.flush();
check('mending it restores it', get(10, Y, 0) === B.REDSTONE_WIRE_ON);
// a wire can climb a step
place(0, Y, 5, B.REDSTONE_BLOCK);
place(1, Y, 5, B.REDSTONE_WIRE); place(2, Y + 1, 5, B.REDSTONE_WIRE); place(3, Y + 1, 5, B.REDSTONE_WIRE);
R.flush();
check('wire climbs up a step', get(3, Y + 1, 5) === B.REDSTONE_WIRE_ON);

// ---- note block ----
freshWorld();
const heard = [];
R.setHooks({ note: (n, inst) => heard.push([n, inst]) });
place(5, Y, 5, B.NOTE_BLOCK);
W.setBlock(5, Y - 1, 5, B.PLANKS);
R.tuneNoteBlock(5, Y, 5);
check('right click raises the note', R.getData(5, Y, 5).n === 1 && heard.length === 1 && heard[0][1] === 'bass', JSON.stringify(heard));
for (let i = 0; i < 24; i++) R.tuneNoteBlock(5, Y, 5);
check('notes wrap round after 25 steps', R.getData(5, Y, 5).n === 0);
heard.length = 0;
place(6, Y, 5, B.REDSTONE_BLOCK);
R.flush();
check('a powered note block plays once', heard.length === 1);
check('instruments follow the block below', R.instrumentFor(B.STONE) === 'drum' && R.instrumentFor(B.SAND) === 'snare' && R.instrumentFor(B.GLOWSTONE) === 'flute' && R.instrumentFor(B.LAVA) === 'bell');
check('note names', R.noteName(0) === 'F#' && R.noteName(7) === 'C#');
R.setHooks({ note: () => {} });

// ---- pistons ----
function pistonRow(n, sticky = false, extra = B.COBBLE) {
  freshWorld();
  place(0, Y, 10, sticky ? B.STICKY_PISTON : B.PISTON, 0);
  for (let i = 1; i <= n; i++) set(i, Y, 10, extra);
}
pistonRow(12);
place(0, Y, 11, B.REDSTONE_BLOCK);
R.flush();
check('a piston pushes 12 blocks', get(1, Y, 10) === B.PISTON_HEAD && get(13, Y, 10) === B.COBBLE && get(2, Y, 10) === B.COBBLE && R.getData(0, Y, 10).ext === true);
set(0, Y, 11, 0);
R.flush();
check('and retracts when unpowered', get(1, Y, 10) === 0 && R.getData(0, Y, 10).ext === false && get(13, Y, 10) === B.COBBLE);
pistonRow(13);
place(0, Y, 11, B.REDSTONE_BLOCK);
R.flush();
check('13 blocks are too many', get(1, Y, 10) === B.COBBLE && get(14, Y, 10) === 0 && R.getData(0, Y, 10).ext === false);
pistonRow(3, false, B.BEDROCK);
place(0, Y, 11, B.REDSTONE_BLOCK);
R.flush();
check('bedrock cannot be pushed', get(1, Y, 10) === B.BEDROCK && get(4, Y, 10) === 0);
pistonRow(2, false, B.OBSIDIAN);
place(0, Y, 11, B.REDSTONE_BLOCK);
R.flush();
check('obsidian cannot be pushed', get(1, Y, 10) === B.OBSIDIAN && get(3, Y, 10) === 0);
pistonRow(1, true);
place(0, Y, 11, B.REDSTONE_BLOCK);
R.flush();
check('a sticky piston pushes', get(2, Y, 10) === B.COBBLE && get(1, Y, 10) === B.PISTON_HEAD);
set(0, Y, 11, 0);
R.flush();
check('and pulls the block back', get(1, Y, 10) === B.COBBLE && get(2, Y, 10) === 0);
// chests keep their things when pushed
pistonRow(0);
place(1, Y, 10, B.CHEST);
R.insertItem(R.getData(1, Y, 10).slots, I.DIAMOND);
place(0, Y, 11, B.REDSTONE_BLOCK);
R.flush();
check('a pushed chest keeps its contents', get(2, Y, 10) === B.CHEST && R.getData(2, Y, 10).slots[0].id === I.DIAMOND && R.getData(1, Y, 10).sticky === false);
// powered by a lever and wire, up and down
freshWorld();
place(5, Y, 5, B.PISTON, 2);
place(5, Y + 1, 5, B.STONE);
place(5, Y, 6, B.REDSTONE_WIRE);
place(5, Y, 8, B.LEVER_ON);
place(5, Y, 7, B.REDSTONE_WIRE);
R.flush();
check('lever through wire pushes upward', get(5, Y + 1, 5) === B.PISTON_HEAD && get(5, Y + 2, 5) === B.STONE);
check('piston facing is one of six directions', R.facingFromLook(0, 1, 0) === 2 && R.facingFromLook(0, -1, 0) === 3 && R.facingFromLook(-1, 0, 0.2) === 1 && R.facingFromLook(0.1, 0, -1) === 5);

// ---- rails ----
freshWorld();
for (let x = 0; x < 3; x++) place(x, Y, 20, B.RAIL_NS), R.placeRail(x, Y, 20);
check('a line of rails runs straight', [0, 1, 2].every(x => get(x, Y, 20) === B.RAIL_EW));
place(2, Y, 21, B.RAIL_NS); R.placeRail(2, Y, 21);
check('a turn makes a curve', get(2, Y, 20) === B.RAIL_SW && get(2, Y, 21) === B.RAIL_NS, `${get(2, Y, 20)} ${get(2, Y, 21)}`);
check('curves connect south and west', JSON.stringify(R.railConnections(B.RAIL_SW)) === JSON.stringify([2, 3]));
place(10, Y, 20, B.RAIL_NS); R.placeRail(10, Y, 20);
check('a lonely rail points north-south', get(10, Y, 20) === B.RAIL_NS);
place(10, Y, 21, B.RAIL_NS); R.placeRail(10, Y, 21);
place(11, Y, 21, B.RAIL_NS); R.placeRail(11, Y, 21);
check('rail corner north-east', get(10, Y, 21) === B.RAIL_NE && get(11, Y, 21) === B.RAIL_EW, `${get(10, Y, 21)} ${get(11, Y, 21)}`);
set(10, Y, 21, 0);
check('breaking a rail straightens its neighbour', get(10, Y, 20) === B.RAIL_NS && get(11, Y, 21) === B.RAIL_EW);
// powered rails
place(20, Y, 20, B.POWERED_RAIL_NS); R.placeRail(20, Y, 20);
place(21, Y, 20, B.RAIL_NS); R.placeRail(21, Y, 20);
check('a powered rail stays straight beside a rail', get(20, Y, 20) === B.POWERED_RAIL_EW);
place(20, Y, 21, B.REDSTONE_BLOCK);
R.flush();
check('a powered rail lights up when powered', get(20, Y, 20) === B.POWERED_RAIL_EW_ON);
set(20, Y, 21, 0);
R.flush();
check('and goes dark again', get(20, Y, 20) === B.POWERED_RAIL_EW);

// ---- hoppers and droppers ----
freshWorld();
place(5, Y + 1, 5, B.CHEST);                 // above
place(5, Y, 5, B.HOPPER, 3);                 // faces down
place(5, Y - 1, 5, B.CHEST);                 // below (inside the floor)
const top = R.getData(5, Y + 1, 5);
R.insertItem(top.slots, I.COAL); R.insertItem(top.slots, I.COAL);
const hop = R.getData(5, Y, 5);
R.stepHopper(5, Y, 5, hop);                  // pulls one in
check('a hopper pulls from the chest above', top.slots[0].count === 1 && hop.slots[0].count === 1);
R.stepHopper(5, Y, 5, hop);                  // pushes it down
const bottom = R.getData(5, Y - 1, 5);
check('and pushes into the chest it faces', bottom.slots[0] && bottom.slots[0].id === I.COAL && !hop.slots[0]);
place(8, Y, 8, B.DROPPER, 0);
place(9, Y, 8, B.CHEST);
R.insertItem(R.getData(8, Y, 8).slots, I.IRON_INGOT);
place(8, Y, 9, B.REDSTONE_BLOCK);
R.flush();
check('a powered dropper hands an item to the chest it faces', R.getData(9, Y, 8).slots[0] && R.getData(9, Y, 8).slots[0].id === I.IRON_INGOT && !R.getData(8, Y, 8).slots.some(Boolean));
set(9, Y, 8, 0);
check('breaking a chest tidies its data', !R.getData(9, Y, 8));

// ---- teleporter pads ----
freshWorld();
const toasts = [];
R.setHooks({ toast: (t, s) => toasts.push(s) });
place(3, Y, 3, B.TELEPAD); R.placePad(3, Y, 3);
place(20, Y, 20, B.TELEPAD); R.placePad(20, Y, 20);
check('pads link in pairs', JSON.stringify(R.padTarget(3, Y, 3)) === JSON.stringify([20, Y, 20]) && JSON.stringify(R.padTarget(20, Y, 20)) === JSON.stringify([3, Y, 3]));
check('the message names both pads', toasts.some(t => t.includes('Pad A linked to pad B')), toasts.join(' | '));
set(20, Y, 20, 0);
check('breaking one pad unlinks the other', R.padTarget(3, Y, 3) === null);

// ---- password doors ----
freshWorld();
R.setHooks({ prompt: () => {} });
place(10, Y, 10, B.PASSWORD_DOOR);
R.placed(10, Y, 10, B.PASSWORD_DOOR, { x: 0, y: 0, z: 1 });
R.getData(10, Y, 10).pw = 'Sesame';
check('a door is two blocks high', get(10, Y + 1, 10) === B.PASSWORD_DOOR);
check('right password', R.checkPassword(10, Y, 10, ' sesame ') && !R.checkPassword(10, Y, 10, 'cheese'));
check('saying it far away does nothing', R.hear('open sesame', { x: 30, y: Y, z: 30 }) === 0 && get(10, Y, 10) === B.PASSWORD_DOOR);
check('saying it close by opens the door', R.hear('Open Sesame!!', { x: 12, y: Y, z: 10 }) === 1 && get(10, Y, 10) === B.PASSWORD_DOOR_OPEN && get(10, Y + 1, 10) === B.PASSWORD_DOOR_OPEN);
R.tick(5.2);
check('it shuts after 5 seconds', get(10, Y, 10) === B.PASSWORD_DOOR && get(10, Y + 1, 10) === B.PASSWORD_DOOR && R.getData(10, Y, 10).pw === 'Sesame');
// buttons
place(20, Y, 20, B.BUTTON); place(21, Y, 20, B.PISTON, 0);
R.pressButton(20, Y, 20);
check('a button is on for one second', get(20, Y, 20) === B.BUTTON_ON);
R.tick(1.1);
check('then pops back out', get(20, Y, 20) === B.BUTTON);

// ---- saving ----
freshWorld();
place(2, Y, 2, B.CHEST); R.insertItem(R.getData(2, Y, 2).slots, I.REDSTONE); R.insertItem(R.getData(2, Y, 2).slots, I.REDSTONE);
place(4, Y, 2, B.NOTE_BLOCK); R.getData(4, Y, 2).n = 13;
place(6, Y, 2, B.PISTON, 4);
place(8, Y, 2, B.TELEPAD); R.placePad(8, Y, 2);
place(9, Y, 2, B.TELEPAD); R.placePad(9, Y, 2);
place(11, Y, 2, B.PASSWORD_DOOR); R.placed(11, Y, 2, B.PASSWORD_DOOR, { x: 0, y: 0, z: 1 }); R.getData(11, Y, 2).pw = 'banana';
const savedBlocks = W.exportBlocks();
const saved = JSON.parse(JSON.stringify(W.exportBlockData()));      // world.js keeps the block data (shared with decorations)
check('blockData is { dimension: [[x, y, z, {...}]] }', Array.isArray(saved.overworld) && saved.overworld.every(e => e.length === 4 && typeof e[3] === 'object'));
W.generateWorld(1);                     // a new world: the block data goes with it
R.clearAll();
check('clearing forgets everything', !R.getData(2, Y, 2) && !R.getData(4, Y, 2));
W.importBlocks(savedBlocks); W.importBlockData(saved); R.afterLoad();
check('chest contents survive a save', R.getData(2, Y, 2).slots[0].id === I.REDSTONE && R.getData(2, Y, 2).slots[0].count === 2);
check('note, facing, links and password survive',
  R.getData(4, Y, 2).n === 13 && R.getData(6, Y, 2).f === 4 && JSON.stringify(R.padTarget(8, Y, 2)) === JSON.stringify([9, Y, 2]) && R.getData(11, Y, 2).pw === 'banana');
check('other dimensions are kept apart', !saved.nether && !saved.end);

// ---- recipes ----
const grid = (rows, key) => { const c = []; for (const r of rows) for (const ch of r) c.push(ch === '.' ? 0 : key[ch]); return c; };
const rec = (rows, key, size = 3) => { const r = findRecipe(grid(rows, key), size, 'crafting'); return r ? r.out : null; };
check('TNT: coal and sand', JSON.stringify(rec(['CSC', 'SCS', 'CSC'], { C: I.COAL, S: B.SAND })) === JSON.stringify([B.TNT, 1]));
check('Cannon: iron and TNT', rec(['I.I', 'ITI', 'III'], { I: I.IRON_INGOT, T: B.TNT })[0] === B.CANNON);
check('Telepads come in pairs', JSON.stringify(rec(['I.I', 'RER', 'III'], { I: I.IRON_INGOT, R: I.REDSTONE, E: I.ENDER_PEARL })) === JSON.stringify([B.TELEPAD, 2]));
check('Jetpack and minecart', rec(['IRI', 'IBI', 'R.R'], { I: I.IRON_INGOT, R: I.REDSTONE, B: I.BLAZE_POWDER })[0] === I.JETPACK && rec(['I.I', 'III'], { I: I.IRON_INGOT })[0] === I.MINECART);
check('rails and powered rails differ', rec(['I.I', 'ISI', 'I.I'], { I: I.IRON_INGOT, S: I.STICK })[0] === B.RAIL_NS && rec(['I.I', 'ISI', 'IRI'], { I: I.IRON_INGOT, S: I.STICK, R: I.REDSTONE })[0] === B.POWERED_RAIL_NS);

console.log(failed ? `\n${failed} FAILED` : '\nall redstone tests passed');
process.exit(failed ? 1 : 0);
