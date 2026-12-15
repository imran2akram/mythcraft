// Section K tests: 50 more characters and the Character Maker (Node only). Skips itself unless THREE_MODULE is set:
//   THREE_MODULE=/path/to/three.module.js node test/chars2.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('chars2 tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

// a tiny localStorage
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); } };

const { NEW_POWERS2, LEGEND, MYTHCRAFT, HUNTERS2 } = await import('../chars2.js');
const { POWERS } = await import('../powers.js');
const { CHARACTERS, CHALLENGES, canPick, characterById } = await import('../progress.js');
const C = await import('../customchars.js');
const { lookFor, GOD_CIVS } = await import('../characters.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// counts
const rows = [...LEGEND, ...MYTHCRAFT, ...HUNTERS2];
check('50 new characters', rows.length === 50, String(rows.length));
check('new characters are in the game and ids are unique', rows.every(r => CHARACTERS.some(c => c.id === r.id)) && new Set(CHARACTERS.map(c => c.id)).size === CHARACTERS.length);
check('no new gods', rows.every(r => r.kind !== 'god') && !GOD_CIVS.has('legend') && !GOD_CIVS.has('mythcraft'));
check('every new character has a look', rows.every(r => lookFor(r.id)));

// new powers: at most 10, one challenge each
const keys = Object.keys(NEW_POWERS2);
check('at most 10 new powers', keys.length > 0 && keys.length <= 10, String(keys.length));
check('each new power has exactly one challenge', keys.every(k => CHALLENGES.filter(c => c.power === k).length === 1));
check('new powers are in POWERS with generic effects', keys.every(k => POWERS[k] && POWERS[k].fx && POWERS[k].fx.length && POWERS[k].cd > 0));

// hunters and players stay apart
const newHunters = HUNTERS2.map(r => characterById(r.id));
check('new hunter characters are hunter-only with 2 hunter powers', newHunters.every(c => c.hunter && c.powers.length === 2 && c.powers.every(k => POWERS[k].hunter) && canPick(c, 'hunter') && !canPick(c, 'player')));
check('new heroes and originals are for players only', [...LEGEND, ...MYTHCRAFT].map(r => characterById(r.id)).every(c => !c.hunter && canPick(c, 'player') && !canPick(c, 'hunter') && c.powers.every(k => !POWERS[k].hunter)));

// custom characters
const good = { id: 'cc-abc123', name: 'Sparky', role: 'player', look: 'd9a477 3cb4c8 3a3a8a wings:cfd8dc crown:f5c542 scale:1.2', powers: ['dash', 'glide'] };
check('a good definition validates', C.validateDef(good) && C.validateDef(good).name === 'Sparky');
check('ids never collide with built-ins', !CHARACTERS.some(c => !c.custom && C.isCustomId(c.id)) && !C.isCustomId('wolf'));
const bads = {
  'bad id': { ...good, id: 'wolf' }, 'long name cut': null, 'empty name': { ...good, name: '  ' }, 'bad role': { ...good, role: 'god' },
  'bad colour': { ...good, look: 'zzzzzz 3cb4c8 3a3a8a' }, 'unknown part': { ...good, look: 'd9a477 3cb4c8 3a3a8a laser:ffffff' },
  'big scale': { ...good, look: 'd9a477 3cb4c8 3a3a8a scale:5' }, 'unknown power': { ...good, powers: ['nope'] }, 'three powers': { ...good, powers: ['dash', 'glide', 'blink'] },
  'hunter power on player': { ...good, powers: ['scent'] }, 'duplicate part': { ...good, look: 'd9a477 3cb4c8 3a3a8a wings:cfd8dc wings:cfd8dc' },
};
for (const [n, d] of Object.entries(bads)) if (d) check(`rejects: ${n}`, C.validateDef(d) === null);
check('long names are cut to 16', C.validateDef({ ...good, name: 'x'.repeat(40) }).name.length === 16);
check('hunter powers are allowed for the hunter role', C.validateDef({ ...good, role: 'hunter', powers: ['scent', 'pounce'] }) !== null);
check('makeLook output is valid', C.cleanLook(C.makeLook('d9a477', '3cb4c8', '3a3a8a', { wings: 'cfd8dc', tail: '8a6a4a' }, 1.3)) !== null);

// storage: save, load, max, validate on load
check('empty storage loads as empty', C.loadCustom().length === 0);
check('upsert saves and registers', C.upsertCustom(good) === 'ok' && characterById('cc-abc123').custom && C.loadCustom().length === 1);
check('a custom hunter is only for hunters', (C.upsertCustom({ ...good, id: 'cc-hunt01', role: 'hunter', powers: ['ram'] }), canPick(characterById('cc-hunt01'), 'hunter') && !canPick(characterById('cc-hunt01'), 'player')));
store.set(C.CUSTOM_KEY, JSON.stringify([good, { id: 'bad', name: 'x' }, 7, null, { ...good, id: 'cc-zzz999', powers: ['nope'] }]));
check('invalid entries are dropped on load', C.loadCustom().length === 1);
store.set(C.CUSTOM_KEY, '{not json');
check('corrupt storage loads as empty', C.loadCustom().length === 0);
store.clear();
let res = 'ok';
for (let i = 0; i < 31; i++) res = C.upsertCustom({ ...good, id: `cc-n${String(i).padStart(4, '0')}` });
check('max 30 characters', res === 'full' && C.loadCustom().length === 30);
C.deleteCustom('cc-n0000');
check('delete removes it', C.loadCustom().length === 29 && !CHARACTERS.some(c => c.id === 'cc-n0000'));

// world save round trip: the definition travels with the world and works with empty storage
const c = characterById('cc-abc123');
const saved = JSON.parse(JSON.stringify({ custom: C.defOf(c) }));
store.clear();
CHARACTERS.splice(CHARACTERS.findIndex(x => x.id === 'cc-abc123'), 1);
check('character is gone from the game and storage', !CHARACTERS.some(x => x.id === 'cc-abc123') && C.loadCustom().length === 0);
const back = C.registerCustom(saved.custom);
check('world save restores the custom character', back && back.id === 'cc-abc123' && back.powers.join() === 'dash,glide' && characterById('cc-abc123').name === 'Sparky' && lookFor('cc-abc123').wings === 0xcfd8dc);
check('defOf is null for built-ins', C.defOf(characterById('wolf')) === null);
check('a tampered save is refused', C.registerCustom({ ...saved.custom, look: 'bad' }) === null && C.registerCustom({ ...saved.custom, id: 'wolf' }) === null);

// multiplayer presence
const pf = C.presenceFields(back);
check('presence carries look and powers, small', pf.cl === back.look && pf.cp === 'dash glide' && JSON.stringify(pf).length < 120);
check('presence is empty for built-ins', Object.keys(C.presenceFields(characterById('wolf'))).length === 0);
const rd = C.readPresence({ c: 'cc-abc123', ...pf });
check('presence is read back', rd && rd.look.wings === 0xcfd8dc && rd.powers.length === 2);
check('bad presence is refused', C.readPresence({ c: 'cc-abc123', cl: 'nonsense' }) === null && C.readPresence({ c: 'wolf', cl: back.look }) === null && C.readPresence({ c: 'cc-abc123', cl: 5 }) === null && C.readPresence(null) === null);

if (failed) { console.log(`${failed} check(s) failed`); process.exit(1); }
console.log('all chars2 tests passed');
