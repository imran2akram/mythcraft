// Recipe Book tests (Node only): recipes from every source, search, can-craft, craft-max and ingredient removal.
// Point THREE_MODULE at a local three.module.js (version 0.160.0).
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('recipebook tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { B } = await import('../blocks.js');
const { I } = await import('../items.js');
const R = await import('../recipebook.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

const all = R.collectRecipes();
const by = st => all.filter(e => e.station === st);
const outs = (st, id) => by(st).some(e => e.out[0] === id);

// ---- every source is collected ----
for (const st of ['hand', 'crafting', 'cartography', 'fletching', 'smithing', 'brewing', 'stonecutter', 'loom', 'furnace', 'smoker', 'blast', 'campfire', 'cooking', 'anvil']) {
  check(`recipes from ${st}`, by(st).length > 0, `(${by(st).length})`);
}
check('plank recipe is shapeless on the hand grid', all.some(e => e.station === 'hand' && e.out[0] === B.PLANKS && e.list && e.list[0] === B.WOOD));
check('pickaxe is shaped 3x3 with sticks', all.some(e => e.out[0] === I.IRON_PICKAXE && e.rows && e.rows.length === 3 && e.rows[0].length === 3 && e.rows[1][1] === I.STICK));
check('shaped grids are trimmed (sticks are 1x2)', all.some(e => e.out[0] === I.STICK && e.rows.length === 2 && e.rows[0].length === 1));
check('furnace smelts iron', all.some(e => e.station === 'furnace' && e.out[0] === I.IRON_INGOT));
check('smoker and campfire cook beef, not iron', outs('smoker', I.COOKED_BEEF) && outs('campfire', I.COOKED_BEEF) && !outs('smoker', I.IRON_INGOT) && !outs('campfire', I.IRON_INGOT));
check('blast furnace smelts iron', outs('blast', I.IRON_INGOT));
check('smithing upgrades are there', by('smithing').some(e => e.out[0] === I.NETHERITE_PICKAXE));
check('brewing is there', by('brewing').some(e => e.out[0] === I.POTION_HEALING));
check('stonecutter and loom are there', outs('stonecutter', B.STONE_BRICKS) && by('loom').length > 0);
check('cooking pot needs the pot in your pack', by('cooking').every(e => e.stationItem > 0));
check('anvil entries are info only', by('anvil').every(e => e.info));
check('every entry has a name, an output and needs', all.every(e => e.name && e.out[1] >= 1 && e.needs.length > 0));

// ---- search ----
const names = q => R.search(all, q).map(e => e.name);
check('search by output name', names('furnace').length > 0 && R.search(all, 'furnace')[0].name.toLowerCase().includes('furnace'));
check('search is case-insensitive and ignores extra spaces', names('  FURNACE ').length === names('furnace').length);
check('search by alias (workbench finds the Crafting Table)', names('workbench').includes('Crafting Table'));
check('search finds recipes that use an item', R.search(all, 'iron ingot').some(e => e.name === 'Minecart'));
check('output matches come first', R.search(all, 'stick')[0].name.toLowerCase().includes('stick'));
check('empty search lists everything shown', R.search(all, '').length === all.filter(e => !e.mod).length);
check('nonsense finds nothing', R.search(all, 'zzzqqq').length === 0);

// ---- can craft ----
const find = (st, id) => by(st).find(e => e.out[0] === id);
const chestR = find('crafting', B.CHEST);
const inv = () => { const a = new Array(36).fill(null); a[0] = { id: B.PLANKS, count: 20 }; a[1] = { id: B.PLANKS, count: 5 }; return a; };
const near = ids => ids.includes(B.CRAFTING);
const far = () => false;
let have = R.countItems(inv());
check('counts add up across stacks', have[B.PLANKS] === 25);
check('chest is craftable next to a crafting table', R.canCraft(chestR, have, near));
check('not craftable when the table is far', !R.canCraft(chestR, have, far));
check('hand recipes need no station', R.canCraft(find('hand', I.STICK), have, far));
check('missing ingredients are counted', (() => { const m = R.missing(find('crafting', B.BED), have); return m.length === 1 && m[0].need === 3 && m[0].have === 0; })());
check('nothing is missing when you have it', R.missing(chestR, have).length === 0);
check('cooking pot recipe needs the pot too', !R.canCraft(by('cooking')[0], { ...have }, near));

// ---- craft max ----
check('craft max for the chest (8 planks each)', R.craftMax(chestR, have) === 3);
check('craft max is 0 without ingredients', R.craftMax(find('crafting', B.BED), have) === 0);
check('anvil info entries never craft', R.craftMax(by('anvil')[0], { [by('anvil')[0].needs[0].ids[0]]: 5, [by('anvil')[0].needs[1].ids[0]]: 5 }) === 0);

// ---- removal and output ----
const add = items => id => { const s = items.find(x => x && x.id === id); if (s) { s.count++; return true; } const i = items.findIndex(x => !x); if (i < 0) return false; items[i] = { id, count: 1 }; return true; };
let a = inv();
check('craft once removes 8 planks and adds a chest', R.craftOnce(chestR, a, add(a)) && R.countItems(a)[B.PLANKS] === 17 && R.countItems(a)[B.CHEST] === 1);
check('ingredients come out of the first stacks, empty stacks vanish', (() => { const b = inv(); R.craftOnce(find('hand', B.CRAFTING), b, add(b)); return b[0].count === 16; })());
a = inv();
check('craft all makes as many as possible', R.craftAll(chestR, a, add(a)) === 3 && R.countItems(a)[B.CHEST] === 3 && R.countItems(a)[B.PLANKS] === 1);
check('a recipe with 4 outputs adds 4', (() => { const b = [{ id: B.WOOD, count: 1 }]; b.length = 36; for (let i = 1; i < 36; i++) b[i] = null; return R.craftOnce(find('hand', B.PLANKS), b, add(b)) && R.countItems(b)[B.PLANKS] === 4 && !R.countItems(b)[B.WOOD]; })());
check('a full inventory changes nothing', (() => {
  const b = Array.from({ length: 36 }, (_, i) => ({ id: B.COBBLE + 0, count: 1, i }));
  b[0] = { id: B.PLANKS, count: 8 };
  const before = JSON.stringify(b);
  return !R.craftOnce(chestR, b, () => false) && JSON.stringify(b) === before;
})());
check('smelting cards are info only: never green, never craft, never take ingredients', (() => {
  const b = new Array(36).fill(null); b[3] = { id: I.RAW_IRON, count: 2 };
  const es = ['furnace', 'smoker', 'blast', 'campfire'].flatMap(by);
  const e = by('furnace').find(x => x.needs[0].ids[0] === I.RAW_IRON), h = R.countItems(b), near2 = () => true;
  return es.length > 0 && es.every(x => x.info && !R.canCraft(x, { ...h, [x.needs[0].ids[0]]: 9 }, near2) && R.craftMax(x, { [x.needs[0].ids[0]]: 9 }) === 0)
    && !R.craftOnce(e, b, add(b)) && R.craftAll(e, b, add(b)) === 0 && R.countItems(b)[I.RAW_IRON] === 2 && !R.countItems(b)[I.IRON_INGOT];
})());
check('the Cooking Pot cards stay craftable only with the pot in your pack', (() => {
  const e = by('cooking')[0], g = {}; for (const n of e.needs) g[n.ids[0]] = n.n + 1;
  return R.canCraft(e, { ...g, [e.stationItem]: 1 }, () => false) && !R.canCraft(e, g, () => true);
})());
check('cooking pot dish uses any food of the group', (() => {
  const e = by('cooking').find(x => x.name === 'Veggie Soup');
  const b = new Array(36).fill(null); b[0] = { id: I.POTATO, count: 1 }; b[1] = { id: I.CARROT, count: 1 };
  return !!e && R.craftOnce(e, b, add(b)) && !R.countItems(b)[I.POTATO] && R.countItems(b)[e.out[0]] === 1;
})());

process.exit(failed ? 1 : 0);
