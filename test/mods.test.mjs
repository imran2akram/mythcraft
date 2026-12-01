// Mods tests (Node only, no Three.js needed): combining modifiers, custom mods, saved data cleaning.
// Run: node test/mods.test.mjs
let store = {};
globalThis.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
};
const M = await import('../mods.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const near = (a, b) => Math.abs(a - b) < 1e-9;

// every built-in mod: unique id, category, description, known modifiers
const ids = new Set(M.MODS.map(m => m.id));
check('mod ids are unique', ids.size === M.MODS.length);
check('at least 30 mods', M.MODS.length >= 30, String(M.MODS.length));
check('every mod has category and desc', M.MODS.every(m => M.CATEGORIES.includes(m.cat) && m.desc && m.name));
check('every modifier is known', M.MODS.every(m => Object.keys(m.mods).every(k => k in M.DEFAULTS)));
check('every control has a default', M.MOD_CONTROLS.every(c => c.key in M.DEFAULTS));

// no mods: all defaults
check('no mods gives defaults', JSON.stringify(M.combineMods(new Set())) === JSON.stringify(M.DEFAULTS));

// numbers multiply, booleans turn on, nightLight takes the maximum
const a = M.combineMods(new Set(['glass_cannon', 'iron_skin', 'speedy_feet', 'no_regen', 'bright_nights']));
check('takeMul multiplies (2 x 0.5)', near(a.takeMul, 1));
check('hitMul from Glass Cannon', a.hitMul === 2);
check('walkMul', near(a.walkMul, 1.3));
check('boolean on', a.noRegen === true && a.noFall === false);
check('nightLight', a.nightLight === 0.5);
check('No Hunger mod exists', M.combineMods(new Set(['no_hunger'])).noHunger === true && M.combineMods(new Set()).noHunger === false);
const b = M.combineMods(new Set(['quick_hands', 'super_tools']));
check('mineMul 2 x 3', b.mineMul === 6);

// custom mods combine with built-ins
const custom = M.cleanCustomMod({ id: 'custom_abc', name: '  Zoom Zoom  ', color: '#ff0000', mods: { walkMul: 2, noFall: true, bogus: 5 } });
check('custom mod cleaned', custom && custom.name === 'Zoom Zoom' && custom.mods.walkMul === 2 && !('bogus' in custom.mods));
const c = M.combineMods(new Set(['speedy_feet', 'custom_abc']), [custom]);
check('custom combines with built-in', near(c.walkMul, 2.6) && c.noFall === true);
check('inactive custom mod does nothing', M.combineMods(new Set(), [custom]).walkMul === 1);

// cleaning: name length, bad colour, out-of-range and wrong-type values
const long = M.cleanCustomMod({ name: 'x'.repeat(40), color: 'red', mods: { walkMul: 999, jumpMul: 'fast', oneHit: 'yes', takeMul: -5 } });
check('name cut to 24', long.name.length === 24);
check('bad colour replaced', /^#[0-9a-f]{6}$/i.test(long.color));
check('numbers clamped', long.mods.walkMul === 3 && long.mods.takeMul === 0.25 && !('jumpMul' in long.mods));
check('non-boolean true ignored', !('oneHit' in long.mods));
check('empty name rejected', M.cleanCustomMod({ name: '   ', mods: {} }) === null);

// saving and loading custom mods
M.saveCustomMods([custom, long]);
check('stored under blockRealms.customMods', 'blockRealms.customMods' in store);
const loaded = M.loadCustomMods();
check('custom mods round trip', loaded.length === 2 && loaded[0].mods.walkMul === 2 && loaded[0].custom === true);
store['blockRealms.customMods'] = '{not json';
check('broken storage gives empty list', M.loadCustomMods().length === 0);
store['blockRealms.customMods'] = '{"a":1}';
check('wrong shape gives empty list', M.loadCustomMods().length === 0);

// active mod ids
M.saveMods(new Set(['tiny_me']));
check('active ids round trip', M.loadMods().has('tiny_me'));

console.log(failed ? `${failed} failed` : 'mods tests OK');
process.exit(failed ? 1 : 0);
