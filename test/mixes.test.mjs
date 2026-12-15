// Character Mixes tests (Node only). Skips itself unless THREE_MODULE is set:
//   THREE_MODULE=/path/to/three.module.js node test/mixes.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('mixes tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); } };

const MX = await import('../mixes.js');
const { CHARACTERS, characterById, canPick } = await import('../progress.js');
const { POWERS } = await import('../powers.js');
const { capFx } = await import('../balance.js');
const { createTeamBattle, rolesOf } = await import('../teambattle.js');
const { lookFor } = await import('../characters.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

const players = MX.memberList('player'), hunters = MX.memberList('hunter');
const [zeus, phoenix, mermaid, a4, a5, a6] = ['zeus', 'phoenix', 'mermaid'].map(id => characterById(id)).concat(players.filter(c => !['zeus', 'phoenix', 'mermaid'].includes(c.id)).slice(0, 3));
check('members exist', zeus.id === 'zeus' && phoenix.id === 'phoenix' && mermaid.id === 'mermaid', `${phoenix.id}/${mermaid.id}`);
const ids3 = [zeus.id, phoenix.id, mermaid.id], ids5 = [...ids3, a4.id, a5.id];
const all = new Set(Object.keys(POWERS));

// limits: 3 normal, 5 captain only
check('limits', MX.memberLimit(false) === 3 && MX.memberLimit(true) === 5);
check('3-mix valid', !!MX.makeMix(null, 'player', ids3, []));
const five = MX.makeMix(null, 'player', ids5, []);
check('5-mix is storable', !!five && five.members.length === 5);
check('6 members refused', !MX.makeMix(null, 'player', [...ids5, a6.id], []));
const trimmed = MX.fitToLimit(five, MX.memberLimit(false));
check('not captain: trimmed to 3', trimmed.def.members.length === 3 && trimmed.dropped === 2);
check('captain: kept 5', MX.fitToLimit(five, MX.memberLimit(true)).def.members.length === 5);
check('5th slot only for 5-mix', MX.slotCount(3) === 4 && MX.slotCount(4) === 4 && MX.slotCount(5) === 5);

// the real Captain check in Team Battle
{
  const mk = me => createTeamBattle({ me: () => me, name: () => me, players: () => [{ peer: 'a', name: 'a', isMe: me === 'a', tm: 'r', jt: 1 }, { peer: 'b', name: 'b', isMe: me === 'b', tm: 'r', jt: 2 }],
    send() {}, chat() {}, toast() {}, now: () => 0, onWin() {}, setRole() {}, resetMe() {}, roleSetup() {}, clearItems() {}, eliminate() {}, g: {} });
  const ra = rolesOf([{ peer: 'a', jt: 1 }, { peer: 'b', jt: 2 }]);
  check('captain is first joiner', ra.c === 'a' && ra.d === 'b');
  check('isCaptain exists on the Team Battle api', typeof mk('a').isCaptain === 'function' && mk('a').isCaptain() === false, '(false with no team yet)');
}

// roles
const hid = hunters.slice(0, 2).map(c => c.id);
check('hunters mix hunter characters', !!MX.makeMix(null, 'hunter', hid, []) && hunters.every(c => c.hunter));
check('hunter cannot mix player characters', !MX.makeMix(null, 'hunter', ids3, []));
check('player cannot mix hunter characters', !MX.makeMix(null, 'player', hid, []));
check('the plain Player is not a hunter member', !MX.makeMix(null, 'hunter', ['player'], []));
const hm = MX.registerMix(MX.makeMix(null, 'hunter', hid, []));
const pm = MX.registerMix(MX.makeMix(null, 'player', ids3, []));
check('registered mix follows canPick', canPick(hm, 'hunter') && !canPick(hm, 'player') && canPick(pm, 'player') && !canPick(pm, 'hunter'));

// look merge
const looks = ids3.map(id => MX.lookText(characterById(id)));
const merged = MX.mergeLooks(looks);
check('body colours from the first', merged.split(' ').slice(0, 3).join(' ') === looks[0].split(' ').slice(0, 3).join(' '), merged);
const partKeys = s => s.split(' ').slice(3).map(t => t.split(':')[0]).filter(k => k !== 'scale');
const wanted = new Set(looks.flatMap(partKeys).filter(k => ['wings', 'horns', 'antlers', 'tail', 'ears', 'snout', 'beak', 'fin', 'cape', 'crown', 'halo', 'helmet', 'hat'].includes(k)));
check('parts from all members', [...wanted].slice(0, MX.MAX_PARTS).every(k => partKeys(merged).includes(k)), partKeys(merged).join(','));
const many = MX.mergeLooks(['111111 222222 333333 wings:aaaaaa horns:aaaaaa tail:aaaaaa ears:aaaaaa', '111111 222222 333333 halo:bbbbbb crown:bbbbbb cape:bbbbbb hat:bbbbbb', '111111 222222 333333 fin:cccccc']);
check('part count capped', partKeys(many).length === MX.MAX_PARTS, partKeys(many).join(','));
check('same part only once', partKeys(MX.mergeLooks(['111111 222222 333333 wings:aaaaaa', '111111 222222 333333 wings:bbbbbb'])).length === 1);

// powers: pooling, slots, unlocked, no repeats, caps
const pool = MX.poolOf(ids3, 'player');
const expectPool = [...new Set(ids3.flatMap(id => characterById(id).powers))].filter(k => !POWERS[k].hunter);
check('pool is all the powers once', pool.length === expectPool.length && expectPool.every(k => pool.includes(k)), pool.join(','));
check('pool bigger than one character', pool.length > zeus.powers.length);
const unl = new Set(pool.slice(0, 2));
const slots = MX.pickSlots(pool, ids3, 'player', unl);
check('only unlocked powers slotted', slots.length === 2 && slots.every(k => unl.has(k)));
check('all in Creative/cheats', MX.pickSlots(pool, ids3, 'player', new Set(), true).length === Math.min(4, pool.length));
check('4 slots for a 3-mix', MX.pickSlots(pool, ids3, 'player', null, true).length <= 4);
const pool5 = MX.poolOf(ids5, 'player');
check('5 slots for a 5-mix', MX.pickSlots(pool5, ids5, 'player', null, true).length === Math.min(5, pool5.length) && pool5.length >= 5);
check('no power twice', MX.pickSlots([pool[0], pool[0], pool[1]], ids3, 'player', null, true).length === 2);
check('power outside the pool is refused', !MX.makeMix(null, 'player', ids3, ['dash', 'dash']) && MX.pickSlots(['not-a-power'], ids3, 'player', null, true).length === 0);
check('too many slots refused', !MX.makeMix(null, 'player', ids3, pool.slice(0, 5)) || pool.length < 5);
check('duplicate slotted power refused', !MX.makeMix(null, 'player', ids3, [pool[0], pool[0]]));
check('valid slotted mix', !!MX.makeMix(null, 'player', ids3, pool.slice(0, 4)));
let capsOk = true;
for (const k of pool5) for (const f of POWERS[k].fx || []) { const c = capFx(f); if (JSON.stringify(capFx(c)) !== JSON.stringify(c) || (c.dmg || 0) > 10 || (c.r || 0) > 6) capsOk = false; }
check('power caps still apply to every pooled power', capsOk);
const hpool = MX.poolOf(hid, 'hunter');
check('hunter pool can hold hunter powers', hpool.some(k => POWERS[k].hunter));
check('trimming drops powers of removed members', (() => { const d = MX.makeMix(null, 'player', ids5, MX.poolOf(ids5, 'player').slice(-5)); const t = MX.fitToLimit(d, 3).def; return t.powers.every(k => MX.poolOf(t.members, 'player').includes(k)); })());

// name
check('name', MX.makeMix(null, 'player', [zeus.id, phoenix.id], []).name === `${zeus.name} + ${phoenix.name}`);
check('long name shortened', MX.mixName(['Alexander', 'Bartholomew', 'Constantine', 'Dionysus', 'Epaminondas']).length <= MX.MAX_NAME);
check('short names not shortened', MX.mixName(['Zeus', 'Phoenix', 'Mermaid']) === 'Zeus + Phoenix + Mermaid');

// save round trip: localStorage and world save
store.clear();
const def = MX.makeMix(null, 'player', ids3, pool.slice(0, MX.slotCount(3)));       // all keys filled, so loading changes nothing
check('save ok', MX.upsertMix(def) === 'ok');
check('loaded back equal', JSON.stringify(MX.loadMixes()) === JSON.stringify([def]));
const reg = characterById(def.id);
check('registered with look and powers', reg.mix && reg.powers.join() === def.powers.join() && !!lookFor(def.id));
const worldDef = JSON.parse(JSON.stringify(MX.mixDefOf(reg)));
MX.deleteMix(def.id);
check('deleted', MX.loadMixes().length === 0 && characterById(def.id).id !== def.id);
check('world save restores it', MX.registerMix(worldDef) && characterById(def.id).powers.join() === def.powers.join());
store.set(MX.MIX_KEY, JSON.stringify([def, def, { id: 'bad' }, null, { ...def, id: 'mx-zzzzzz', members: ['zeus', 'wolf'] }]));
check('bad storage entries dropped', MX.loadMixes().length === 1);
store.set(MX.MIX_KEY, 'not json');
check('broken storage gives []', MX.loadMixes().length === 0);
store.clear();
let n = 0;
for (let i = 0; i < 33; i++) if (MX.upsertMix({ ...def, id: `mx-t${String(i).padStart(4, '0')}` }) === 'ok') n++;
check('max 30 saved', n === MX.MAX_MIXES && MX.loadMixes().length === 30);
check('customs are not mixed in', !MX.makeMix(null, 'player', ['cc-abc123'], []));

// Mix powers need no unlock list (Survival, nothing unlocked): the members' own powers, each once, members taking turns
{
  store.clear();
  const ids2 = [phoenix.id, mermaid.id], lists = ids2.map(id => MX.poolOf([id], 'player')), want = [];
  for (let i = 0; want.length < MX.slotCount(2) && lists.some(l => i < l.length); i++)
    for (const l of lists) if (want.length < MX.slotCount(2) && i < l.length && !want.includes(l[i])) want.push(l[i]);  // members take turns
  const got = MX.fillSlots([], ids2, 'player');
  check('survival, empty unlock list: mix gets both members powers', got.join() === want.join() && mermaid.powers.some(k => got.includes(k)) && phoenix.powers.some(k => got.includes(k)), got.join(','));
  { const zp = MX.fillSlots([], [zeus.id, phoenix.id], 'player');
    check('Zeus + Phoenix: both bring powers', zeus.powers.some(k => zp.includes(k)) && phoenix.powers.some(k => zp.includes(k)), zp.join(',')); }
  check('fillSlots keeps wanted, fills the rest, no repeats', (() => { const o = MX.fillSlots([got[1]], ids2, 'player'); return o[0] === got[1] && new Set(o).size === o.length && o.length === got.length; })());
  check('fillSlots ignores powers outside the pool', MX.fillSlots(['not-a-power'], ids2, 'player').join() === got.join());
  // custom-character rule: a custom character is never a member, so its powers are never pooled
  check('custom character powers are not pooled', MX.poolOf(['cc-abc123'], 'player').length === 0 && !MX.makeMix(null, 'player', [zeus.id, 'cc-abc123'], []));
  // an old mix with empty powers gets filled on load
  const old = MX.makeMix(null, 'player', ids2, []);
  store.set(MX.MIX_KEY, JSON.stringify([old]));
  const loaded = MX.loadMixes();
  check('old mix with empty powers is filled on load', loaded.length === 1 && loaded[0].powers.join() === got.join(), loaded[0] && loaded[0].powers.join(','));
  store.set(MX.MIX_KEY, JSON.stringify([{ ...old, powers: [got[1]] }]));
  check('partial mix is topped up on load', MX.loadMixes()[0].powers[0] === got[1] && MX.loadMixes()[0].powers.length === got.length);
  check('autofillMix of junk is null', MX.autofillMix(null) === null && MX.autofillMix({ id: 'bad' }) === null);
  store.clear();
}

// presence
const pf = MX.presenceFields(reg);
check('presence fields', pf.cl === reg.look && pf.cp === reg.powers.join(' '));
check('non-mix sends nothing', Object.keys(MX.presenceFields(zeus)).length === 0);
const rd = MX.readMixPresence({ c: def.id, cl: pf.cl, cp: pf.cp });
check('presence read back', rd && rd.powers.join() === def.powers.join() && typeof rd.look.skin === 'number');
check('bad id refused', MX.readMixPresence({ c: 'zeus', cl: pf.cl, cp: pf.cp }) === null && MX.readMixPresence({ c: 'mx-', cl: pf.cl }) === null);
check('bad look refused', MX.readMixPresence({ c: def.id, cl: 'zzz', cp: '' }) === null && MX.readMixPresence({ c: def.id, cl: 'x'.repeat(300) }) === null);
const junk = MX.readMixPresence({ c: def.id, cl: pf.cl, cp: `${pool[0]} ${pool[0]} fake <b> ${pool.join(' ')}` });
check('bad powers filtered, no repeats, max 5', junk.powers.every(k => POWERS[k]) && new Set(junk.powers).size === junk.powers.length && junk.powers.length <= 5);
check('non-string cp tolerated', MX.readMixPresence({ c: def.id, cl: pf.cl, cp: 42 }).powers.length === 0);

// creature name, rename, story, bonus, migration
{
  const blend = ns => MX.blendName(ns);
  check('Zeus + Phoenix = Zeunix', blend(['Zeus', 'Phoenix']) === 'Zeunix', blend(['Zeus', 'Phoenix']));
  check('blend is deterministic', blend(['Wolf', 'Eagle', 'Shark']) === blend(['Wolf', 'Eagle', 'Shark']) && /^[A-Z][a-z]+$/.test(blend(['Wolf', 'Eagle', 'Shark'])), blend(['Wolf', 'Eagle', 'Shark']));
  const allNames = players.map(c => c.name);
  let lenOk = true;
  for (let i = 0; i < allNames.length - 4; i++) for (const k of [2, 3, 5]) { const b = blend(allNames.slice(i, i + k)); if (b.length < 3 || b.length > 14 || b[0] !== b[0].toUpperCase()) lenOk = false; }
  check('blend is 3 to 14 letters, capitalised', lenOk && blend(['Al']).length >= 3 && blend(['A', 'B']).length >= 3 && blend([]) === 'Hybrid');
  const d = MX.makeMix(null, 'player', ids3, []);
  check('mix gets a creature name', d.cname === blend(ids3.map(id => characterById(id).name)) && d.name === 'Zeus + Phoenix + Mermaid');
  check('rename keeps valid text', MX.renameMix(d, '  Sparky   Boy 7 ').cname === 'Sparky Boy 7');
  check('rename strips bad characters', MX.renameMix(d, 'Bo<b>b!').cname === 'Bobb');
  check('rename max 16', MX.renameMix(d, 'A'.repeat(40)).cname.length === 16 && MX.cleanCname('x'.repeat(50)).length === 16);
  check('rename with nothing valid refused', MX.renameMix(d, '!!! ') === null && MX.renameMix(d, 42) === null && MX.cleanCname(null) === '');
  const c = MX.toCharacter(MX.renameMix(d, 'Sparky'));
  check('character uses creature name, label, story, bonus', c.name === 'Sparky' && c.civLabel === 'Mythcraft Hybrids' && c.madeFrom === d.name && /^A rare hybrid of Zeus, Phoenix and Mermaid, born /.test(c.story) && !!c.bonus.id);
  check('story for two', MX.storyFor(['zeus', 'phoenix']).startsWith('A rare hybrid of Zeus and Phoenix, born when '), MX.storyFor(['zeus', 'phoenix']));
  check('story is deterministic', MX.storyFor(ids3) === MX.storyFor(ids3) && MX.storyFor([]) === '');
  check('god gives +2 hearts', MX.bonusFor(['zeus', 'phoenix']).hp === 4);
  check('flier or runner gives speed', MX.bonusFor(['pegasus']).speed === 0.1 || MX.bonusFor(['pegasus']).hp === 4);
  check('sea creature gives water breathing', MX.bonusFor(['kraken', 'troll']).water === true);
  check('night creature gives night vision', MX.bonusFor(['vampire', 'yeti']).night === true || MX.bonusFor(['vampire']).night === true);
  check('bonus is deterministic', JSON.stringify(MX.bonusFor(ids5)) === JSON.stringify(MX.bonusFor(ids5)));
  let capped = true;
  for (const cc of players) for (const o of [players[0], players[7], players[20]]) { const b = MX.bonusFor([cc.id, o.id]); if ((b.speed || 0) > MX.BONUS_CAPS.speed || (b.hp || 0) > MX.BONUS_CAPS.hp) capped = false; }
  check('bonuses stay within caps', capped);
  // presence
  const pr = MX.presenceFields(c);
  check('presence sends creature name (max 16)', pr.cn === 'Sparky' && MX.presenceFields({ ...c, name: 'N'.repeat(30) }).cn.length === 16);
  check('presence name read back', MX.readMixPresence({ c: d.id, cl: pr.cl, cp: '', cn: 'Zeunix' }).cname === 'Zeunix');
  check('presence name validated', MX.readMixPresence({ c: d.id, cl: pr.cl, cn: '<script>alert(1)</script>' }).cname === 'scriptalert1script'.slice(0, 16) && MX.readMixPresence({ c: d.id, cl: pr.cl, cn: 'y'.repeat(99) }).cname.length === 16
    && MX.readMixPresence({ c: d.id, cl: pr.cl, cn: 5 }).cname === '' && MX.readMixPresence({ c: d.id, cl: pr.cl }).cname === '');
  // old mixes (no cname) get one on load; a saved cname is kept
  store.clear();
  const { cname, ...old } = d;
  store.set(MX.MIX_KEY, JSON.stringify([old]));
  check('old mix gets a generated name on load', MX.loadMixes()[0].cname === d.cname);
  store.set(MX.MIX_KEY, JSON.stringify([{ ...old, cname: 'Mine 2' }]));
  check('saved name kept on load', MX.loadMixes()[0].cname === 'Mine 2');
  const rd2 = MX.registerMix({ ...old, cname: 'Mine 2' });
  check('world save round trip keeps cname', MX.registerMix(JSON.parse(JSON.stringify(MX.mixDefOf(rd2)))).name === 'Mine 2');
  store.clear();
}

console.log(failed ? `${failed} FAILED` : 'all mixes tests passed');
process.exit(failed ? 1 : 0);
