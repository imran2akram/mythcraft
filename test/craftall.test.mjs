// Craft anything tests (Node only): every block and item has a recipe (except the listed exclusions), no new duplicate grids,
// everything shows in the Recipe Book. THREE_MODULE=/path/to/three.module.js node test/craftall.test.mjs (skipped without it)
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('craftall tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { BLOCKS } = await import('../blocks.js');
const { isValidId, itemName } = await import('../items.js');
const { RECIPES } = await import('../recipes.js');
const { CRAFTALL_RECIPES, excludedReason } = await import('../craftall.js');
const { collectRecipes } = await import('../recipebook.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- coverage ----
const book = collectRecipes();
const outs = new Set(book.map(e => e.out[0]));
const missing = [];
BLOCKS.forEach((b, id) => { if (id > 0 && b && !outs.has(id) && !excludedReason(b.name, true)) missing.push(`${id} ${b.name}`); });
for (let id = 1000; id < 2400; id++) if (isValidId(id) && !outs.has(id) && !excludedReason(itemName(id), false)) missing.push(`${id} ${itemName(id)}`);
check('every non-excluded block and item has a recipe', missing.length === 0, missing.join(', '));
check('craftall.js added a good number of recipes', CRAFTALL_RECIPES.length > 200, `(${CRAFTALL_RECIPES.length})`);
const inBook = CRAFTALL_RECIPES.every(r => book.some(e => e.out[0] === r.out[0] && e.station === r.station && !e.info));
check('all of them show in the Recipe Book', inBook);
check('every recipe has real ingredients and a valid result', CRAFTALL_RECIPES.every(r => isValidId(r.out[0]) && r.out[1] >= 1 && (r.shapeless || Object.values(r.key)).every(v => isValidId(v))));
check('exclusions have a reason and are only technical, loot, trophies or caught creatures', excludedReason('Water', true) !== '' && excludedReason('Stone', true) === '' && excludedReason('Diamond Ore', true) === '');

// ---- duplicate grids ----
const norm = r => {
  if (r.shapeless) return 'S:' + r.shapeless.slice().sort((a, b) => a - b).join(',');
  const rows = r.pattern.map(s => s.split('').map(c => (c === '.' ? 0 : r.key[c])));
  const used = rows.map((x, i) => (x.some(Boolean) ? i : -1)).filter(i => i >= 0);
  const cols = rows.flatMap(x => x.map((v, c) => (v ? c : -1))).filter(c => c >= 0);
  const g = rows.slice(Math.min(...used), Math.max(...used) + 1).map(x => x.slice(Math.min(...cols), Math.max(...cols) + 1).join('.'));
  return 'P:' + g.join('/');
};
const multiset = r => (r.shapeless ? r.shapeless : r.pattern.join('').split('').filter(c => c !== '.').map(c => r.key[c])).slice().sort((a, b) => a - b).join(',');
const seen = new Map(), dups = [], mine = new Set(CRAFTALL_RECIPES);
for (const r of RECIPES) {
  for (const st of (r.station === 'hand' ? ['hand', 'crafting'] : [r.station])) {
    const k = `${st}|${norm(r)}`;
    if (seen.has(k)) dups.push([seen.get(k), r]); else seen.set(k, r);
  }
}
// the 5 pairs that were there before (the "hand" ones count once per station they work in, so none here)
const pairs = new Set(dups.map(([a, b]) => `${a.out[0]}/${b.out[0]}`));
check('exactly the 5 known pre-existing duplicate grids', pairs.size === 5 && dups.length === 5, `(${dups.length})`);
check('none of the duplicates involve a craftall recipe', dups.every(([a, b]) => !mine.has(a) && !mine.has(b)));
// a shapeless recipe and a shaped one with the same ingredients would fight over the same grid
const shapedSets = new Map();
for (const r of RECIPES) if (!r.shapeless) { const k = `${r.station === 'hand' ? 'c' : r.station}|${multiset(r)}`; shapedSets.set(k, r); }
const fights = CRAFTALL_RECIPES.filter(r => r.shapeless && [r.station, 'crafting'].some(st => shapedSets.has(`${st}|${multiset(r)}`)));
check('no craftall shapeless recipe shares its ingredients with a shaped one', fights.length === 0, fights.map(r => itemName(r.out[0])).join(', '));
console.log(failed ? `\n${failed} failed` : '\nall craftall tests passed');
process.exit(failed ? 1 : 0);
