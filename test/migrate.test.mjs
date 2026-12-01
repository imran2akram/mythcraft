// Old saves (item ids 100-159) load with the ids moved up by 900.
// THREE_MODULE=/path/to/three.module.js node test/migrate.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('migrate tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { migrateSave, migrateId, SAVE_VERSION } = await import('../saves.js');
const { I, ITEM_BASE, isValidId, itemName } = await import('../items.js');
const { isBlock } = await import('../blocks.js');

let bad = 0;
const check = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${ok ? '' : extra}`); };

const old = { blocks: [], inv: [{ id: 104, count: 3 }, { id: 5, count: 9 }, null, { id: 160, count: 1 }, { id: 5000, count: 1 }],
  furnaces: [['overworld', 1, 2, 3, { slots: [{ id: 103, count: 4 }, { id: 101, count: 2 }, null], burn: 0, burnMax: 0, cook: 0 }]] };
old.blockData = { overworld: [[1, 2, 3, { f: 4, r: 0, i: 102 }], [4, 5, 6, { f: 4, r: 0, i: 5 }], [7, 8, 9, { slots: [{ id: 104, count: 2 }, null] }]] };
migrateSave(old);
check('item 104 (iron ingot) becomes 1004', old.inv[0].id === 1004 && old.inv[0].id === I.IRON_INGOT);
check('block ids stay', old.inv[1].id === 5);
check('hoe 160 becomes 1060', old.inv[3].id === I.DIAMOND_HOE);
check('furnace stacks move too', old.furnaces[0][4].slots[0].id === I.RAW_IRON && old.furnaces[0][4].slots[1].id === I.COAL);
check('item frame contents move too (blocks do not)', old.blockData.overworld[0][3].i === I.DIAMOND && old.blockData.overworld[1][3].i === 5);
check('chest contents move too', old.blockData.overworld[2][3].slots[0].id === I.IRON_INGOT);
check('save gets the version', old.v === SAVE_VERSION && SAVE_VERSION === 2);
check('unknown future ids are kept but not valid', old.inv[4].id === 5000 && !isValidId(5000) && itemName(5000) === 'Unknown');
const again = JSON.parse(JSON.stringify(old)); migrateSave(again);
check('a v2 save is not migrated twice', again.inv[0].id === 1004);
check('null and junk do not crash', migrateSave(null) === null && migrateId('x') === 'x');
const { migrateStats } = await import('../progress.js');
const st = migrateStats({ 'item:104': 5, 'craft:105': 2, 'item:5': 9, 'item:1004': 1, 'mine:5': 7 });
check('old stats keyed by item id move up too', st['item:1004'] === 6 && st['craft:1005'] === 2 && st['item:5'] === 9 && st['mine:5'] === 7 && !('item:104' in st));
const st2 = migrateStats({ ...st, 'item:150': 3 });
check('migrated stats are not shifted again', st2['item:150'] === 3 && !('item:1050' in st2) && st2['item:1004'] === 6 && st2._v === 2);
check('boundary', isBlock(999) && !isBlock(ITEM_BASE) && !isBlock(0));
console.log(bad ? `${bad} FAILED` : 'all passed');
process.exit(bad ? 1 : 0);
