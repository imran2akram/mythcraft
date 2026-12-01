// Character data tests (Node only). Skips itself unless THREE_MODULE points at a local three.module.js (0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/characters.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('characters tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { POWERS } = await import('../powers.js');
const { CHARACTERS, CHALLENGES, canPick } = await import('../progress.js');
const { CIVS, GOD_CIVS, parseLook } = await import('../characters.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// every power a character lists exists
const missing = CHARACTERS.flatMap(c => c.powers.filter(k => !POWERS[k]).map(k => `${c.id}:${k}`));
check('all character powers exist in POWERS', missing.length === 0, missing.join(' '));

// every power has exactly one challenge, and every challenge is for a real power
const counts = {};
for (const ch of CHALLENGES) counts[ch.power] = (counts[ch.power] || 0) + 1;
const bad = Object.keys(POWERS).filter(k => counts[k] !== 1);
check('every power has exactly one challenge', bad.length === 0, bad.join(' '));
check('every challenge is for a real power', CHALLENGES.every(ch => POWERS[ch.power]));
check('challenges are well formed', CHALLENGES.every(ch => ['count', 'lower', 'window', 'race'].includes(ch.type) && ch.stat && ch.goal > 0 && ch.title && ch.text && (ch.type !== 'window' || ch.secs > 0)));

// ids
const ids = CHARACTERS.map(c => c.id);
check('character ids are unique', new Set(ids).size === ids.length);
check('old character ids still exist', ['player', 'dragon', 'phoenix', 'hydra', 'necromancer', 'lich', 'vampire', 'werewolf', 'wendigo', 'yeti', 'griffin', 'valkyrie', 'djinn', 'pixie', 'centaur', 'unicorn', 'mermaid', 'kraken', 'troll', 'minotaur', 'golem', 'sphinx', 'kitsune'].every(id => ids.includes(id)));

// gods
const civIds = new Set(CIVS.map(c => c.id));
const gods = CHARACTERS.filter(c => c.kind === 'god');
check('gods only from ancient religions', gods.length > 0 && gods.every(c => GOD_CIVS.has(c.civ)), gods.filter(c => !GOD_CIVS.has(c.civ)).map(c => c.id).join(' '));
for (const living of ['hindu', 'african', 'polynesian', 'aboriginal', 'native', 'japanese', 'chinese', 'persian']) {
  check(`no gods in ${living}`, !GOD_CIVS.has(living) && !CHARACTERS.some(c => c.civ === living && c.kind === 'god'));
}
check('gods have lore and 3-4 powers', gods.every(c => c.lore && c.powers.length >= 3 && c.powers.length <= 4));
check('other characters have at most 2 powers', CHARACTERS.filter(c => c.kind !== 'god').every(c => c.powers.length <= 2));
check('every character has a known civilisation, kind and blurb', CHARACTERS.every(c => civIds.has(c.civ) && ['creature', 'god', 'hero'].includes(c.kind) && c.blurb && c.name));
check('no duplicate powers on one character', CHARACTERS.every(c => new Set(c.powers).size === c.powers.length));

// hunters and players
const hunters = CHARACTERS.filter(c => c.hunter);
check('there are at least 8 hunter characters', hunters.length >= 8);
check('hunter characters have 2 hunter-only powers', hunters.every(c => c.powers.length === 2 && c.powers.every(k => POWERS[k].hunter)));
check('only hunter characters use hunter powers', CHARACTERS.filter(c => !c.hunter).every(c => c.powers.every(k => !POWERS[k].hunter)));
const myths = CHARACTERS.filter(c => !c.hunter && c.id !== 'player');
check('players can pick every myth and no hunter character', myths.every(c => canPick(c, 'player')) && hunters.every(c => !canPick(c, 'player')));
check('hunters can pick hunter characters and the plain player, no myths', hunters.every(c => canPick(c, 'hunter')) && canPick(CHARACTERS[0], 'hunter') && myths.every(c => !canPick(c, 'hunter')));

// the new powers can be run by powerfx.js
const KINDS = new Set(['proj', 'area', 'lunge', 'buff', 'status', 'radar', 'build', 'emp', 'loot', 'heal', 'summon']);
const generic = Object.entries(POWERS).filter(([, p]) => p.fx);
check('generic powers use known effect kinds and have a cooldown', generic.every(([, p]) => p.fx.length > 0 && p.fx.every(f => KINDS.has(f.kind)) && p.cd > 0));
check('there are about 36 new myth powers', generic.filter(([, p]) => !p.hunter).length >= 28 && generic.filter(([, p]) => !p.hunter).length <= 40);

// look strings parse
check('look strings parse to colours', CHARACTERS.filter(c => c.look).every(c => { const l = parseLook(c.look); return Number.isFinite(l.skin) && Number.isFinite(l.shirt) && Number.isFinite(l.pants); }));

// counts per civilisation
const per = {};
for (const c of CHARACTERS) per[c.civ] = (per[c.civ] || 0) + 1;
console.log('characters per civilisation:', JSON.stringify(per));
check('each civilisation has 8 or more characters', CIVS.filter(c => !['classic', 'custom'].includes(c.id)).every(c => per[c.id] >= 8));

if (failed) { console.log(`${failed} check(s) failed`); process.exit(1); }
console.log('all character tests passed');
