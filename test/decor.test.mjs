// Decoration tests (Node only): recipes, block details and the save round-trip.
// world.js imports Three.js, so point THREE_MODULE at a local three.module.js (version 0.160.0).
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('decor tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS } = await import('../blocks.js');
const { I } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const D = await import('../decor.js');
const Wx = await import('../weather.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- recipes ----
const P = B.PLANKS, S = I.STICK;
const grid = rows => rows.flatMap(r => r.map(c => c || 0));
const out = (rows, screen = 'crafting') => { const r = findRecipe(grid(rows), 3, screen); return r && r.out[0]; };
check('banner', out([[P, P, P], [P, P, P], [0, S, 0]]) === B.BANNER);
check('sign', out([[P, P, P], [0, S, 0], [0, 0, 0]]) === B.SIGN);
check('item frame', out([[S, S, S], [S, P, S], [0, S, 0]]) === B.ITEM_FRAME);
check('painting', out([[S, S, S], [S, P, S], [S, S, S]]) === B.PAINTING);
check('ladder', out([[S, 0, S], [S, S, S], [S, 0, S]]) === B.LADDER);
check('scaffolding', out([[P, S, P], [S, 0, S], [S, 0, S]]) === B.SCAFFOLDING);
check('birthday cake', out([[B.SNOW, B.SNOW, B.SNOW], [I.REDSTONE, 0, I.REDSTONE], [P, P, P]]) === B.BIRTHDAY_CAKE);
check('grappling hook', out([[0, I.IRON_INGOT, I.IRON_INGOT], [0, S, I.IRON_INGOT], [S, 0, 0]]) === I.GRAPPLING_HOOK);
check('lava surfboard', out([[B.OBSIDIAN, 0, B.OBSIDIAN], [P, P, P], [0, 0, 0]]) === I.LAVA_SURFBOARD);
check('glow paint (hand)', findRecipe(grid([[B.GLOWSTONE, I.REDSTONE], [0, 0]]), 2, 'hand')?.out[0] === I.GLOW_PAINT);
check('weather wand (hand)', findRecipe(grid([[I.BLAZE_ROD, I.DIAMOND], [0, 0]]), 2, 'hand')?.out[0] === I.WEATHER_WAND);
check('existing recipes still work', out([[P, P, P], [0, S, 0], [0, S, 0]]) === I.WOOD_PICKAXE);

// ---- ids are contiguous and every new block has a definition ----
check('decor block ids are consecutive', B.BIRTHDAY_CAKE === B.BANNER + 6 && BLOCKS[B.BIRTHDAY_CAKE].name === 'Birthday Cake');
check('decorations can be aimed at', [B.BANNER, B.SIGN, B.ITEM_FRAME, B.PAINTING, B.LADDER, B.SCAFFOLDING, B.BIRTHDAY_CAKE].every(id => BLOCKS[id].pick && BLOCKS[id].solid === false));

// ---- block details: setting, clearing, save round-trip ----
W.generateWorld(1);
const y = W.surfaceY(0, 0) + 2;
W.setBlock(0, y, 0, B.SIGN);
W.setData(0, y, 0, { f: 4, r: 0, t: ['Hello', 'Mythcraft', '', 'abcdefghijklmno'] });
W.setBlock(1, y, 0, B.BANNER);
W.setData(1, y, 0, D.cleanData(B.BANNER, { f: 2, r: 1, c: 3, p: 5 }));
W.setBlock(2, y, 0, B.STONE);
W.setData(2, y, 0, { g: 1 });
W.setBlockIn('nether', 5, 30, 5, B.BIRTHDAY_CAKE);
W.setData(5, 30, 5, { f: 2, r: 0, s: 4 }, 'nether');
check('getData reads back', W.getData(0, y, 0).t[1] === 'Mythcraft');
const saved = JSON.parse(JSON.stringify({ blocks: W.exportBlocks(), dimBlocks: W.exportOtherBlocks(), blockData: W.exportBlockData() }));
W.generateWorld(1);
check('data is gone after a new world', W.getData(0, y, 0) === null);
W.importBlocks(saved.blocks);
for (const [d, list] of Object.entries(saved.dimBlocks)) W.importBlocks(list, d);
W.importBlockData(saved.blockData);
check('sign text survives save and load', W.getBlock(0, y, 0) === B.SIGN && W.getData(0, y, 0).t.join('|') === 'Hello|Mythcraft||abcdefghijklmno');
check('banner colour and pattern survive', W.getData(1, y, 0).c === 3 && W.getData(1, y, 0).p === 5);
check('glow paint survives', W.getData(2, y, 0).g === 1);
check('other dimension data survives', W.getData(5, 30, 5, 'nether').s === 4);
W.setBlock(0, y, 0, 0);
check('breaking a block removes its data', W.getData(0, y, 0) === null);
W.setBlock(2, y, 0, B.DIRT);
check('replacing a painted block removes the paint', W.getData(2, y, 0) === null);

// ---- decoration data helpers ----
const bd = D.initData(B.BANNER, [0, 1, 0], 0);
check('banner starts valid', bd.f === 2 && bd.c >= 0 && bd.c < 8 && bd.p === 0);
let cyc = { c: 0, p: 0 };
for (let i = 0; i < D.PATTERNS.length; i++) D.cycleBanner(cyc);
check('banner cycles patterns then colour', cyc.p === 0 && cyc.c === 1);
check('cleanData limits sign text', D.cleanData(B.SIGN, { t: ['x'.repeat(40), 1, null, 'ok', 'extra'] }).t.every(l => l.length <= 15));
check('cleanData rejects junk', D.cleanData(B.BANNER, 'nope') === null && D.cleanData(B.PAINTING, { k: 99 }).k === 0);
check('cake has 7 slices', D.initData(B.BIRTHDAY_CAKE, [0, 1, 0]).s === 7);

// ---- ladders and raycast ----
W.setBlock(3, y, 0, B.LADDER);
const hit = W.raycast({ x: 3.5, y: y + 0.5, z: -2 }, { x: 0, y: 0, z: 1 }, 5);
check('rays hit a ladder', hit && hit.x === 3 && hit.y === y);

// ---- weather ----
check('weather cycles clear, rain, snow, thunder', ['rain', 'snow', 'thunder', 'clear'].every(k => Wx.nextWeather() === k));
Wx.setWeather('thunder');
check('thunder darkens the sky', Wx.weatherDarkness() > 0.5);
Wx.setWeather('clear');

process.exit(failed ? 1 : 0);
