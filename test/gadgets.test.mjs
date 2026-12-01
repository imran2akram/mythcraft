// Gadget tests (Node only): ids, recipes and the pure rules in gadgets.js. items.js imports blocks.js which is fine without
// Three.js, but recipes pull in world code, so point THREE_MODULE at a local three.module.js (version 0.160.0) like the others:
//   THREE_MODULE=/path/to/three.module.js node test/gadgets.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('gadgets tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { B, BLOCKS } = await import('../blocks.js');
const { I, itemName, isValidId } = await import('../items.js');
const { findRecipe, RECIPES } = await import('../recipes.js');
const GI = await import('../gadgetitems.js');
const G = await import('../gadgets.js');
const { GADGET_RECIPES } = await import('../gadgetrecipes.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- ids and names ----
const ids = Object.values(GI.GI);
check('25 gadget items, contiguous ids', ids.length === 25 && ids.every((id, i) => id === GI.FIRST_ITEM_ID + i));
check('ids are after the creatures items', GI.FIRST_ITEM_ID === 1160 && ids.every(id => !(id in {}) && id >= 1160));
check('every gadget is a valid item with a name', ids.every(id => isValidId(id) && itemName(id) !== 'Unknown' && I[Object.keys(GI.GI).find(k => GI.GI[k] === id)] === id));
check('items.js has the gadget ids', I.CAMERA === GI.GI.CAMERA && I.MAGIC_MIRROR === GI.GI.MAGIC_MIRROR);

// ---- recipes: each gadget crafts from its own pattern ----
const gridOf = (rec, size = 3) => {
  const cells = Array(size * size).fill(0);
  rec.pattern.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') cells[y * size + x] = rec.key[ch]; }));
  return cells;
};
for (const rec of GADGET_RECIPES.filter(r => r.pattern)) {
  const out = findRecipe(gridOf(rec), 3, 'crafting');
  check(`recipe for ${itemName(rec.out[0])}`, out && out.out[0] === rec.out[0]);
}
check('photo album recipe (hand)', findRecipe([I.BOOK, B.GLASS, 0, 0], 2, 'hand')?.out[0] === I.PHOTO_ALBUM);
check('every gadget has a recipe', ids.filter(id => !G.DISH_FOODS[id]).every(id => GADGET_RECIPES.some(r => r.out[0] === id)));

// ---- rays ----
check('shrink steps down, grow steps up, both stop at the ends', G.stepLevel(1, -1) === 0 && G.stepLevel(0, -1) === 0 && G.stepLevel(1, 1) === 2 && G.stepLevel(2, 1) === 2);
check('tiny is half size, giant is double', G.SCALE_LEVELS[0] === 0.5 && G.SCALE_LEVELS[2] === 2);
check('hp follows size', G.scaledHp(20, 1, 0.5) === 10 && G.scaledHp(20, 1, 2) === 40 && G.scaledHp(1, 1, 0.5) === 1);

// ---- builder wand ----
const hit = { x: 10, y: 5, z: 10, nx: 0, ny: 0, nz: 1 };
const row = G.rowCells(hit, 1, 0);
check('row of 5 beside the face along x', row.length === 5 && row.every(c => c[1] === 5 && c[2] === 11) && row[0][0] === 8 && row[4][0] === 12);
check('row follows the other axis', G.rowCells(hit, 0.1, -1).every(c => c[0] === 10) && G.rowCells(hit, 0.1, -1)[0][2] === 9);

// ---- portal gun ----
const wall = { x: 0, y: 4, z: 0, nx: 1, ny: 0, nz: 0, dim: 'overworld' };
const floor = { x: 20, y: 3, z: 20, nx: 0, ny: 1, nz: 0, dim: 'overworld' };
check('step into a wall portal', G.portalTouch(wall, { x: 1.3, y: 4, z: 0.5 }, 0.3, 1.8));
check('not touching from far away or above the tile', !G.portalTouch(wall, { x: 3, y: 4, z: 0.5 }, 0.3, 1.8) && !G.portalTouch(wall, { x: 1.6, y: 6, z: 0.5 }, 0.3, 1.8));
check('step onto a floor portal', G.portalTouch(floor, { x: 20.5, y: 4, z: 20.5 }, 0.3, 1.8) && !G.portalTouch(floor, { x: 25, y: 4, z: 20.5 }, 0.3, 1.8));
const ex = G.portalExit(wall, 1.8);
check('exit is in front of the face, moving away', ex.x > 1.2 && ex.vx > 0 && Math.abs(ex.z - 0.5) < 1e-9);
const ex2 = G.portalExit(floor, 1.8);
check('floor exit is above, moving up', ex2.y > 4 && ex2.vy > 0);
check('other portal is the other colour', G.otherPortal([wall, floor], 0) === floor && G.otherPortal([wall, null], 0) === null);

// ---- x-ray ----
const world = new Map([['5,5,5', B.DIAMOND], ['6,5,5', B.COAL], ['50,5,5', B.DIAMOND], ['5,6,5', B.STONE]]);
const get = (x, y, z) => world.get(`${x},${y},${z}`) || 0;
const found = G.findOres(get, id => id === B.DIAMOND || id === B.COAL, 5, 5, 5, 12);
check('finds ores nearby, not far away', found.length === 2);
check('stops at the cap', G.findOres(get, id => id !== B.STONE, 5, 5, 5, 12, 1).length === 1);
check('ore names are recognised', [B.GOLD_ORE, B.COAL, B.IRON, B.DIAMOND].every(id => G.isOreName(BLOCKS[id].name)) && !G.isOreName(BLOCKS[B.STONE].name));

// ---- paint ----
const paint = [];
G.addPaint(paint, 1, 2, 3, 'overworld', 4); G.addPaint(paint, 1, 2, 3, 'overworld', 5);
check('painting a block again changes its colour', paint.length === 1 && paint[0].c === 5);
for (let i = 0; i < G.PAINT_MAX + 20; i++) G.addPaint(paint, i, 0, 0, 'overworld', 1);
check('paint is capped, oldest goes first', paint.length === G.PAINT_MAX && paint[0].x === 20);
check('bad paint data is dropped', G.cleanPaint([{ x: 1, y: 2, z: 3, d: 'overworld', c: 2 }, { x: 'a' }, null, { x: 1, y: 1, z: 1, d: 'overworld', c: 99 }]).length === 1 && G.cleanPaint('x').length === 0);

// ---- cooking pot ----
const groups = { meat: [I.RAW_BEEF, I.RAW_PORK], fish: [I.RAW_FISH], potato: [I.POTATO], carrot: [I.CARROT], apple: [I.APPLE], wheat: [I.WHEAT] };
check('meat stew needs meat, potato and carrot', G.findCook(groups, { [I.RAW_PORK]: 1, [I.POTATO]: 1, [I.CARROT]: 1 })?.recipe.out === I.MEAT_STEW);
check('veggie soup without meat', G.findCook(groups, { [I.POTATO]: 2, [I.CARROT]: 1 })?.recipe.out === I.VEGGIE_SOUP);
check('apple pie needs 2 wheat', !G.findCook(groups, { [I.APPLE]: 1, [I.WHEAT]: 1 }) && G.findCook(groups, { [I.APPLE]: 1, [I.WHEAT]: 2 })?.recipe.out === I.APPLE_PIE);
check('the pot takes exactly what it uses', JSON.stringify(G.findCook(groups, { [I.RAW_FISH]: 3, [I.POTATO]: 3 }).take) === JSON.stringify({ [I.RAW_FISH]: 1, [I.POTATO]: 1 }));
check('nothing to cook', G.findCook(groups, {}) === null);
check('dishes give food points', Object.values(G.DISH_FOODS).every(n => n > 5) && Object.keys(G.DISH_FOODS).length === 4);

// ---- camera and album ----
const url = n => 'data:image/jpeg;base64,' + 'A'.repeat(n);
let album = [];
for (let i = 0; i < 15; i++) album = G.addPhoto(album, url(1000 + i));
check('album keeps the last 12', album.length === G.ALBUM_MAX && album[11].length === url(1014).length);
check('not a picture is ignored', G.addPhoto(album, 'hello').length === album.length);
let big = [];
for (let i = 0; i < 12; i++) big = G.addPhoto(big, url(300000));
check('album stays under the size cap', big.reduce((n, u) => n + u.length, 0) <= G.ALBUM_BYTES && big.length >= 1);
const store = { data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { if (v.length > 5000) throw new Error('full'); this.data[k] = v; } };
const kept = G.saveAlbum(store, [url(2000), url(2000), url(2000)]);
check('saving drops old photos when the browser is full', kept.length === 2 && G.loadAlbum(store).length === 2);
check('a broken store gives an empty album', G.loadAlbum({ getItem() { throw new Error('x'); } }).length === 0 && G.loadAlbum({ getItem: () => 'not json' }).length === 0);

// ---- megaphone ----
check('big text from chat', G.bigText('<Sam> 📢 Hello everyone!') === 'Hello everyone!' && G.bigText('📢 hi') === 'hi');
check('normal chat is not big', G.bigText('<Sam> hello') === null && G.bigText('<Sam> 📢') === null);
check('big text is cut short', G.bigText('📢 ' + 'x'.repeat(200)).length === G.BIG_MAX);

// ---- boots ----
let r = G.rocketStep(G.ROCKET_FUEL, true, false, 0.5);
check('rocket boots climb and burn fuel', r.vy === G.ROCKET_THRUST && r.fuel === G.ROCKET_FUEL - 0.5);
check('no fuel, no thrust', G.rocketStep(0, true, false, 0.1).vy === null);
check('fuel refills on the ground', G.rocketStep(0, true, true, 1).fuel > 0 && G.rocketStep(G.ROCKET_FUEL, false, true, 5).fuel === G.ROCKET_FUEL);
check('skates are fastest on ice', G.SKATE_ICE > G.SKATE_OTHER && G.SKATE_OTHER > 1);

process.exit(failed ? 1 : 0);
