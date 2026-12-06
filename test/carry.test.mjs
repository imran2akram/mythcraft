// Carry-a-build tests (Node only): selection, names, encoding, rotation, placing, game modes, and the stack surviving a save.
//   THREE_MODULE=/path/to/three.module.js node test/carry.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('carry tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`));

const L = await import('../carrylogic.js');
const { B } = await import('../blocks.js');
const { I, isValidId } = await import('../items.js');
const F = await import('../fighting.js');
const { UNSTACKABLE } = await import('../magic.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// a tiny world: a Map of "x,y,z" -> id
const world = new Map();
const get = (x, y, z) => world.get(L.key(x, y, z)) || 0;
const put = (x, y, z, id) => world.set(L.key(x, y, z), id);

check('the item exists, is valid and unstackable', isValidId(I.CARRY_BUILD) && UNSTACKABLE.has(I.CARRY_BUILD));

// ---- selecting ----
const sel = L.newSelection();
put(0, 5, 0, B.STONE);
check('tap adds a block', L.toggle(sel, 0, 5, 0, B.STONE) === 'added' && sel.size === 1);
check('tap again removes it', L.toggle(sel, 0, 5, 0, B.STONE) === 'removed' && sel.size === 0);
check('bedrock, portals, water, lava and air are refused', ['BEDROCK', 'NETHER_PORTAL', 'END_PORTAL', 'MOON_PORTAL', 'WATER', 'LAVA', 'END_GATEWAY'].every(k => L.toggle(sel, 1, 1, 1, B[k]) === 'forbidden') && L.toggle(sel, 1, 1, 1, 0) === 'forbidden' && sel.size === 0);
for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 4; z++) put(10 + x, 5 + y, z, B.PLANKS || B.STONE);
put(11, 5, 1, B.BEDROCK); put(12, 6, 3, 0);
const box = L.addBox(sel, [12, 6, 3], [10, 5, 0], get);
check('area pick takes the whole box (corners in any order), skipping air and bedrock', box.added === 3 * 2 * 4 - 2 && box.skipped === 1 && sel.size === box.added, JSON.stringify(box));
check('an area pick over a selected block does not double count', L.addBox(sel, [10, 5, 0], [12, 6, 3], get).added === 0);
// the cap
const big = L.newSelection();
for (let i = 0; i < 2100; i++) put(100 + i, 1, 50, B.STONE);
const r = L.addBox(big, [100, 1, 50], [2200, 1, 50], get);
check('cap is 2000 blocks (area stops, taps say full)', big.size === 2000 && r.full && L.toggle(big, 5000, 1, 1, B.STONE) === 'full');
check('a huge area is refused', L.addBox(L.newSelection(), [0, 0, 0], [500, 40, 500], get).tooBig === true);

// ---- names ----
check('names: letters, numbers, spaces, 1 to 24', L.cleanName('My House 2') === 'My House 2' && L.cleanName('  Hi  ') === 'Hi' && L.cleanName('a'.repeat(24)) === 'a'.repeat(24));
check('names: empty, too long and symbols are refused', L.cleanName('') === null && L.cleanName('   ') === null && L.cleanName('a'.repeat(25)) === null && L.cleanName('hi!') === null && L.cleanName(5) === null);

// ---- encoding relative to the lowest north-west block ----
const s2 = L.newSelection();
const cells = [[20, 7, 30, B.STONE], [21, 7, 30, B.DIRT], [20, 8, 32, B.CHEST], [22, 9, 31, B.STONE]];
cells.forEach(([x, y, z, id]) => { put(x, y, z, id); L.toggle(s2, x, y, z, id); });
const data = { slots: [{ id: B.DIRT, count: 5 }, null] };
const read = (x, y, z) => ({ id: get(x, y, z), data: get(x, y, z) === B.CHEST ? data : null });
check('no name, no carry', L.encode(s2, '', read) === null);
const enc = L.encode(s2, 'Castle', read);
const rel = enc.carry.blocks;
check('blocks are relative to the smallest x, y, z', rel.length === 4 && rel.some(b => b[0] === 0 && b[1] === 0 && b[2] === 0 && b[3] === B.STONE) && rel.some(b => b[0] === 2 && b[1] === 2 && b[2] === 1));
check('chest contents come along (copied)', rel.find(b => b[3] === B.CHEST)[4].slots[0].count === 5 && rel.find(b => b[3] === B.CHEST)[4] !== data);
check('label reads "name (N blocks)"', L.carryLabel(enc.carry) === '📦 Castle (4 blocks)' && L.carryLabel({ name: 'A', blocks: [[0, 0, 0, 1, null]] }) === '📦 A (1 block)');
// round trip: place it somewhere else and compare
const back = L.cellsAt(rel, 20, 7, 30);
check('encode then place at the same corner gives the same blocks', cells.every(([x, y, z, id]) => back.some(c => c[0] === x && c[1] === y && c[2] === z && c[3] === id)));
check('blocks that turned into bedrock are left out', L.encode(s2, 'x', (x, y, z) => ({ id: x === 20 && y === 7 && z === 30 ? B.BEDROCK : get(x, y, z), data: null })).carry.blocks.length === 3);

// ---- rotation ----
const rot = L.rotate(rel, 1);
check('rotation keeps the block count and stays in the corner', rot.length === 4 && Math.min(...rot.map(b => b[0])) === 0 && Math.min(...rot.map(b => b[2])) === 0);
check('rotation swaps width and depth', JSON.stringify(L.sizeOf(L.rotate(rel, 1))) === JSON.stringify([L.sizeOf(rel)[2], L.sizeOf(rel)[1], L.sizeOf(rel)[0]]));
check('four turns are a full circle (and negative turns work)', JSON.stringify(L.rotate(rel, 4)) === JSON.stringify(rel) && JSON.stringify(L.rotate(rel, -1)) === JSON.stringify(L.rotate(rel, 3)));
const line = [[0, 0, 0, 1, null], [1, 0, 0, 2, null], [2, 0, 0, 3, null]];
check('a row along x becomes a row along z', JSON.stringify(L.rotate(line, 1).map(b => [b[0], b[2], b[3]])) === JSON.stringify([[0, 0, 1], [0, 1, 2], [0, 2, 3]]));

// ---- placement collision check ----
const spot = L.cellsAt(rel, 50, 7, 50);
check('empty ground: fine', L.checkPlace(spot, get).ok);
put(51, 7, 50, B.STONE);
const bad = L.checkPlace(spot, get);
check('something in the way is refused and shown', !bad.ok && bad.blocked.length === 1 && bad.blocked[0].join() === '51,7,50');
put(51, 7, 50, B.WATER);
check('water and lava are replaceable', L.checkPlace(spot, get).ok);
check('a spot the game forbids is blocked too', L.checkPlace(spot, get, x => x !== 50).blocked.length >= 1);
check('the build is centred on the aimed spot', L.cornerFor(line, 10, 4, 10).join() === '9,4,10');

// ---- survival and creative ----
check('survival takes blocks out and uses the item up', L.removesBlocks('survival') && L.usesUpItem('survival'));
check('creative copies and keeps the item', !L.removesBlocks('creative') && !L.usesUpItem('creative'));

// ---- the stack survives saves and containers ----
const stack = { id: I.CARRY_BUILD, count: 1, carry: enc.carry };
const saved = JSON.parse(JSON.stringify(F.packStack(stack)));
const loaded = F.unpackStack(saved, isValidId);
check('packStack keeps the carry data', JSON.stringify(saved.carry) === JSON.stringify(enc.carry));
check('unpackStack gives it back, chest data included', loaded && loaded.carry.name === 'Castle' && loaded.carry.blocks.length === 4 && loaded.carry.blocks.find(b => b[3] === B.CHEST)[4].slots[0].count === 5);
check('a carry item with no good blocks is dropped', F.unpackStack({ id: I.CARRY_BUILD, count: 1 }, isValidId) === null && F.unpackStack({ id: I.CARRY_BUILD, count: 1, carry: { name: 'x', blocks: [[0, 0, 0, B.BEDROCK, null]] } }, isValidId) === null);
check('bad names and cheating block lists are cleaned', L.cleanCarry({ name: 'bad!', blocks: [[0, 0, 0, 1, null]] }) === null && L.cleanCarry({ name: 'ok', blocks: [[0, 0, 0, 1, null], 'x', [0, 0, 0, B.NETHER_PORTAL, null], [-1, 0, 0, 1, null]] }).blocks.length === 1);
const inBox = JSON.parse(JSON.stringify(stack));            // shulker boxes and chests copy stacks through JSON
check('a JSON copy (shulker, chest, ender chest) keeps it', L.cleanCarry(inBox.carry).blocks.length === 4);

console.log(failed ? `${failed} FAILED` : 'carry tests passed');
process.exit(failed ? 1 : 0);
