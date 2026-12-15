// Building blocks tests (Node only): ids, shapes and walking into them, recipes and dyes, concrete powder, lamps.
// world.js imports Three.js, so point THREE_MODULE at a local three.module.js (version 0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/blocks.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('blocks tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS, TILE_NAMES } = await import('../blocks.js');
const { I, itemName } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const R = await import('../redstone.js');
const BB = await import('../buildblocks.js');
const BL = await import('../buildlogic.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const near = (a, b) => Math.abs(a - b) < 1e-9;

// ---- ids ----
const ids = Object.entries(BB.BUILD_B).filter(([k]) => k !== 'WOOL_WHITE').map(([, v]) => v);
check('building block ids are consecutive from FIRST_ID', ids.every((v, i) => v === BB.FIRST_ID + i) && BB.LAST_ID === BB.FIRST_ID + ids.length - 1);
check('every building block has a name and a tile in the atlas', ids.every(id => BLOCKS[id] && BLOCKS[id].name && [BLOCKS[id].all, BLOCKS[id].top, BLOCKS[id].side].filter(Boolean).every(t => TILE_NAMES.includes(t))));
check('white wool is the survival block', B.WOOL_WHITE === B.WOOL && BB.BUILD_SETS.wool[0] === B.WOOL && BB.BUILD_SETS.wool.length === 16);
check('16 of each colour set', ['carpet', 'concrete', 'powder', 'stained', 'glazed', 'light'].every(k => new Set(BB.BUILD_SETS[k]).size === 16));
check('16 dyes with names', BB.DYE_IDS.length === 16 && BB.DYE_IDS.every(id => itemName(id).endsWith('Dye')) && BB.DYE_IDS[0] === BB.FIRST_ITEM);
check('stairs and slabs for 6 materials', BB.MATERIALS.length === 6 && BB.MATERIALS.every(([k]) => BLOCKS[B[`STAIRS_${k}`]].shape === 'stairs' && BLOCKS[B[`SLAB_${k}`]].shape === 'slab'));
check('shaped blocks are not opaque (neighbours draw their faces)', ids.filter(id => BLOCKS[id].shape && BLOCKS[id].solid !== false).every(id => BLOCKS[id].clear === true));

// ---- shapes ----
const vol = boxes => boxes.reduce((n, b) => n + (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]), 0);
const slab = BLOCKS[B.SLAB_PLANKS], stairs = BLOCKS[B.STAIRS_COBBLE];
check('slab is half a block, upper half when t', near(vol(BB.shapeBoxes(slab, null)), 0.5) && BB.shapeBoxes(slab, { t: 1 })[0][1] === 0.5);
check('stairs are three quarters of a block', near(vol(BB.shapeBoxes(stairs, null)), 0.75));
const north = BB.shapeBoxes(stairs, { f: 0 })[1], east = BB.shapeBoxes(stairs, { f: 1 })[1], south = BB.shapeBoxes(stairs, { f: 2 })[1];
check('stairs turn: the high step is at the back (north -z, east +x, south +z)', north[5] === 0.5 && east[0] === 0.5 && south[2] === 0.5);
check('upside down stairs hang from the top', BB.shapeBoxes(stairs, { f: 0, t: 1 })[0][1] === 0.5 && BB.shapeBoxes(stairs, { f: 0, t: 1 })[1][4] === 0.5);
const fence = BLOCKS[B.FENCE];
check('a fence is 1.5 high to walk into and joins its neighbours', BB.shapeBoxes(fence, null, [0, 0, 0, 0], true)[0][4] === 1.5 && BB.shapeBoxes(fence, null, [true, false, false, true]).length === 1 + 2 * 2);
const pane = BLOCKS[B.GLASS_PANE];
check('a lone pane is a cross, a joined pane has one arm', BB.shapeBoxes(pane, null).length === 5 && BB.shapeBoxes(pane, null, [false, true, false, false]).length === 2);
const door = BLOCKS[B.DOOR];
const shut = BB.shapeBoxes(door, { f: 0, o: 0 })[0], opened = BB.shapeBoxes(door, { f: 0, o: 1 })[0];
check('an open door swings to the side', shut[3] === 1 && shut[5] < 0.2 && opened[3] < 0.2 && opened[5] === 1);
check('an open gate has no bar', BB.shapeBoxes(BLOCKS[B.FENCE_GATE], { f: 0, o: 1 }, undefined, true).length === 2 && BB.shapeBoxes(BLOCKS[B.FENCE_GATE], { f: 0, o: 0 }, undefined, true).length === 3);
check('cleanShape keeps small numbers', JSON.stringify(BB.cleanShape({ f: 9, o: 1, t: -3, u: 5 })) === JSON.stringify({ s: 1, f: 3, t: 0, o: 1, u: 1 }));
check('facing from a look direction', BB.facingOf(0, -1) === 0 && BB.facingOf(1, 0.2) === 1 && BB.facingOf(0.1, 1) === 2 && BB.facingOf(-1, 0) === 3);

// ---- walking into shapes ----
const Y = 41;
W.generateWorld(1);
for (let x = -2; x < 20; x++) for (let z = -2; z < 20; z++) { for (let y = Y; y < Y + 5; y++) W.setBlock(x, y, z, 0); W.setBlock(x, Y - 1, z, B.STONE); }
const body = (x, y, z) => W.collidesBox(x, y, z, 0.3, 1.8);
W.setBlock(3, Y, 3, B.SLAB_PLANKS);
check('standing on a bottom slab (feet at 0.5) is free, lower is blocked', !body(3.5, Y + 0.5, 3.5) && body(3.5, Y + 0.4, 3.5));
W.setBlock(5, Y, 5, B.STAIRS_COBBLE); W.setData(5, Y, 5, { s: 1, f: 0, t: 0, o: 0, u: 0 });
check('stairs: low side (south) is free at 0.5, the high step (north) blocks', !body(5.5, Y + 0.5, 5.8) && body(5.5, Y + 0.5, 5.2) && !body(5.5, Y + 1, 5.2));
W.setBlock(7, Y, 7, B.FENCE);
check('a fence blocks a jump up to 1.5', body(7.5, Y + 1.2, 7.5) && !body(7.5, Y + 1.5, 7.5));
W.setBlock(9, Y, 9, B.DOOR); W.setData(9, Y, 9, { s: 1, f: 0, t: 0, o: 0, u: 0 });
check('closed door panel blocks at its edge only', body(9.5, Y, 9.1) && !body(9.5, Y, 9.7));
W.setData(9, Y, 9, { s: 1, f: 0, t: 0, o: 1, u: 0 });
check('an open door lets you through where it was, and blocks the side it swung to', !body(9.5, Y, 9.1) && body(9.1, Y, 9.5));
W.setBlock(11, Y, 11, B.TORCH);
check('torches and carpets are walk-through', !body(11.5, Y, 11.5) && BLOCKS[B.CARPET_RED].solid === false);
check('placing shaped details marks them for clearing', (() => { W.setBlock(5, Y, 5, B.STONE); return W.getData(5, Y, 5) === null; })());

// ---- recipes ----
const grid = (rows, key, size = 3) => { const cells = new Array(size * size).fill(0); rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') cells[r * size + c] = key[ch]; })); return cells; };
const rec = (rows, key, screen = 'crafting') => { const r = findRecipe(grid(rows, key, screen === 'hand' ? 2 : 3), screen === 'hand' ? 2 : 3, screen); return r ? r.out : null; };
check('stairs: 4 from 6 planks; slabs: 6 from 3', rec(['P..', 'PP.', 'PPP'], { P: B.PLANKS })[0] === B.STAIRS_PLANKS && rec(['P..', 'PP.', 'PPP'], { P: B.PLANKS })[1] === 4 && rec(['PPP'], { P: B.COBBLE })[0] === B.SLAB_COBBLE);
check('fence, gate, door, trapdoor, pane', rec(['PSP', 'PSP'], { P: B.PLANKS, S: I.STICK })[0] === B.FENCE && rec(['SPS', 'SPS'], { P: B.PLANKS, S: I.STICK })[0] === B.FENCE_GATE
  && rec(['PP', 'PP', 'PP'], { P: B.PLANKS })[0] === B.DOOR && rec(['PPP', 'PPP'], { P: B.PLANKS })[0] === B.TRAPDOOR && rec(['GGG', 'GGG'], { G: B.GLASS })[0] === B.GLASS_PANE);
check('torch and lantern', rec(['C', 'S'], { C: I.COAL, S: I.STICK })[0] === B.TORCH && rec(['III', 'ITI', 'III'], { I: I.IRON_INGOT, T: B.TORCH })[0] === B.LANTERN);
// every dye can be made from things in the world (coal, redstone, flowers, cactus, snow, crystals) or by mixing
const makeable = new Set([I.COAL, I.REDSTONE, B.FLOWER_YELLOW, B.FLOWER_PINK, B.CACTUS, I.CRYSTAL, B.SNOW, B.TORCHFLOWER, B.PITCHER_PLANT]);
let grew = true;
const dyeRecipes = BB.DYE_IDS.map(d => [d, null]);
while (grew) {
  grew = false;
  for (const [d] of dyeRecipes) {
    if (makeable.has(d)) continue;
    const ok = findDyeRecipe(d);
    if (ok) { makeable.add(d); grew = true; }
  }
}
function findDyeRecipe(d) {
  // look through every hand recipe that gives this dye and whose inputs are already makeable
  for (const [a, b] of pairs()) {
    const cells = [a, b || 0, 0, 0];
    const r = findRecipe(cells, 2, 'hand');
    if (r && r.out[0] === d) return true;
  }
  return false;
}
function pairs() {
  const all = [...makeable];
  const out = all.map(a => [a, 0]);
  for (const a of all) for (const b of all) out.push([a, b]);
  return out;
}
check('all 16 dyes can be made from the world', BB.DYE_IDS.every(d => makeable.has(d)));
check('red dye is redstone, black is coal', rec(['R.', '..'], { R: I.REDSTONE }, 'hand')[0] === BB.DYE_IDS[14] && rec(['C.', '..'], { C: I.COAL }, 'hand')[0] === BB.DYE_IDS[15]);
check('wool + dye = coloured wool', rec(['WD', '..'], { W: B.WOOL, D: BB.DYE_IDS[14] }, 'hand')[0] === B.WOOL_RED);
check('carpet from 2 wool (3 carpets)', rec(['WW'], { W: B.WOOL_BLUE })[0] === B.CARPET_BLUE && rec(['WW'], { W: B.WOOL_BLUE })[1] === 3);
check('stained glass: glass round a dye', rec(['GGG', 'GDG', 'GGG'], { G: B.GLASS, D: BB.DYE_IDS[11] })[0] === B.STAINED_BLUE);
{
  const cells = [B.SAND, B.SAND, B.SAND, B.SAND, B.GRAVEL, B.GRAVEL, B.GRAVEL, B.GRAVEL, BB.DYE_IDS[9]];
  const r = findRecipe(cells, 3, 'crafting');
  check('4 sand, 4 gravel and a dye give 8 concrete powder', r && r.out[0] === B.POWDER_CYAN && r.out[1] === 8);
}

// ---- concrete powder, campfire, candle ----
const ctx = {
  getBlock: W.getBlock, setBlock: (x, y, z, id) => W.setBlock(x, y, z, id), getData: W.getData, setData: (x, y, z, d) => W.setData(x, y, z, d),
  spawned: [], spawnItem(id) { this.spawned.push(id); }, consume() {}, toast() {}, smoke() {}, editedBlocksOf: W.editedBlocksOf, playerPos: () => ({ x: 0, y: Y, z: 0 }),
};
W.setBlock(14, Y, 14, B.POWDER_RED);
check('powder on dry ground stays powder', !BL.hardenAt(ctx, 14, Y, 14) && W.getBlock(14, Y, 14) === B.POWDER_RED);
W.setBlock(15, Y, 14, B.WATER);
BL.tick(ctx, 1.1);
check('powder next to water hardens into the same colour of concrete', W.getBlock(14, Y, 14) === B.CONCRETE_RED);
W.setBlock(4, Y, 8, B.DOOR);
BL.placed(ctx, 4, Y, 8, B.DOOR, { look: { x: 0, z: -1 }, top: false });
check('placing a door makes two halves, the upper has u: 1', W.getBlock(4, Y + 1, 8) === B.DOOR && W.getData(4, Y + 1, 8).u === 1 && W.getData(4, Y, 8).u === 0);
BL.use(ctx, 4, Y + 1, 8, B.DOOR, 0);
check('using either half opens both', W.getData(4, Y, 8).o === 1 && W.getData(4, Y + 1, 8).o === 1);
W.setBlock(4, Y, 8, 0);
BL.broken(ctx, B.DOOR, 4, Y, 8);
check('breaking the lower half removes the upper', W.getBlock(4, Y + 1, 8) === 0);
W.setBlock(6, Y, 8, B.CANDLE);
BL.use(ctx, 6, Y, 8, B.CANDLE, I.FLINT_STEEL);
check('flint and steel lights a candle', W.getBlock(6, Y, 8) === B.CANDLE_LIT);
check('a lit candle gives a candle back', BL.dropOf(B.CANDLE_LIT) === B.CANDLE && BL.dropOf(B.STONE) === undefined);
W.setBlock(8, Y, 8, B.CAMPFIRE);
check('raw beef can be cooked on a campfire, stone cannot', BL.cookResult(I.RAW_BEEF) === I.COOKED_BEEF && BL.cookResult(B.STONE) === 0);
BL.use(ctx, 8, Y, 8, B.CAMPFIRE, I.RAW_BEEF);
BL.tick(ctx, 3);
const early = ctx.spawned.length;
BL.tick(ctx, 4);
check('the food pops out after a few seconds', early === 0 && ctx.spawned[0] === I.COOKED_BEEF);

// ---- redstone lamp and copper bulb ----
const set = (x, y, z, id) => R.hooks.set(x, y, z, id);
R.clearAll();
set(15, Y, 2, B.REDSTONE_LAMP);
check('an unpowered lamp is off', W.getBlock(15, Y, 2) === B.REDSTONE_LAMP);
set(16, Y, 2, B.REDSTONE_BLOCK);
R.flush();
check('a powered lamp lights', W.getBlock(15, Y, 2) === B.REDSTONE_LAMP_ON);
set(16, Y, 2, 0);
R.flush();
check('and goes out again', W.getBlock(15, Y, 2) === B.REDSTONE_LAMP);
set(15, Y, 4, B.COPPER_BULB);
set(16, Y, 4, B.REDSTONE_BLOCK);
R.flush();
const first = W.getBlock(15, Y, 4);
set(16, Y, 4, 0); R.flush();
const mid = W.getBlock(15, Y, 4);
set(16, Y, 4, B.REDSTONE_BLOCK); R.flush();
check('a copper bulb flips on each new pulse and stays when power goes', first === B.COPPER_BULB_ON && mid === B.COPPER_BULB_ON && W.getBlock(15, Y, 4) === B.COPPER_BULB);

console.log(failed ? `\n${failed} FAILED` : '\nall building block tests passed');
process.exit(failed ? 1 : 0);
