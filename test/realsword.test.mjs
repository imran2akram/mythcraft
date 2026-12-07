// Real Sword Fighting (realsword.js) and Team Battle jobs (teamjobs.js): part picking, damage, lost limbs, penalties, Wounded,
// healing rules, Downed / Knocked out, the Doctor rules, message checks, and that the option off changes nothing. Pure logic, no browser.
// Self-skipping: the pure modules import nothing, but items.js and mclike.js (the checks on ids and keys) need Three.js:
//   THREE_MODULE=/path/to/three.module.js node test/realsword.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('realsword tests skipped: set THREE_MODULE to a local three.module.js');
  process.exit(0);
}
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`));
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

const R = await import('../realsword.js');
const J = await import('../teamjobs.js');
const KM = await import('../mclike.js');
const { I, itemName, isValidId } = await import('../items.js');
const { RECIPES } = await import('../recipes.js');
const src = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const fresh = () => R.newBody();

// ---- part picking by height ----
check('low hits land on the legs, the side picks which', R.pickPart(0.1, 1) === 'rl' && R.pickPart(0.2, -1) === 'll' && R.pickPart(0.3, 0) === 'rl');
check('middle hits are the body, or an arm out to the side', R.pickPart(0.6, 0) === 'b' && R.pickPart(0.6, 0.9) === 'ra' && R.pickPart(0.6, -0.9) === 'la');
check('top hits are the head', R.pickPart(0.9, 0) === 'h' && R.pickPart(1, 1) === 'h');
check('the part borders sit at the leg and head heights', R.pickPart(R.LEG_TO - 0.01, 0) === 'rl' && R.pickPart(R.LEG_TO, 0) === 'b' && R.pickPart(R.HEAD_FROM - 0.01, 0) === 'b' && R.pickPart(R.HEAD_FROM, 0) === 'h');
check('junk input falls back to the body area', ['b', 'rl'].includes(R.pickPart(NaN, NaN)) && R.pickPart(0.6, NaN) === 'b');
check('sideOf: to the right of a target facing +z is positive', R.sideOf(0.3, 0, 0, 0, 0) > 0 && R.sideOf(-0.3, 0, 0, 0, 0) < 0 && R.sideOf(0, 0.3, 0, 0, Math.PI / 2) < 0);
check('small mobs mostly hit the legs, tall ones hit the body', (() => {
  let legs = 0, body = 0; let n = 0; const r = () => ((n++ * 0.6180339) % 1);
  for (let i = 0; i < 400; i++) { if (R.attackPart(0.5, r).endsWith('l')) legs++; if (R.attackPart(1.95, r) === 'b') body++; }
  return legs > 300 && body > 120;
})());
check('humanoid mob models are told from animals and spiders', (() => {
  const hum = [[0.5, 0.5, 0.5, 0, 1.7, 0, 1], [0.5, 0.75, 0.25, 0, 1.125, 0, 1], [0.2, 0.75, 0.2, -0.35, 1.125, 0, 1], [0.2, 0.75, 0.2, 0.35, 1.125, 0, 1], [0.22, 0.75, 0.22, -0.13, 0.375, 0, 1], [0.22, 0.75, 0.22, 0.13, 0.375, 0, 1]];
  const spider = [[0.8, 0.5, 0.8, 0, 0.5, 0, 1], [0.5, 0.4, 0.5, 0, 0.5, 0.6, 1]];
  return R.isHumanoidParts(hum) && !R.isHumanoidParts(spider) && !R.isHumanoidParts(null);
})());

// ---- damage multipliers ----
{
  const h = R.applyHit(fresh(), 'h', 4), b = R.applyHit(fresh(), 'b', 4), l = R.applyHit(fresh(), 'll', 4);
  check('head hits do x1.5', h.dmg === 6);
  check('body hits are normal', b.dmg === 4 && b.lost.length === 0 && b.extra === 0);
  check('a limb hit is normal to the hearts and the same to the part', l.dmg === 4 && (() => { const x = fresh(); R.applyHit(x, 'ra', 4); return x.hp.ra === R.PART_HP.ra - 4; })());
  check('a bad part id lands on the body', R.applyHit(fresh(), 'zz', 4).part === 'b');
}

// ---- limb loss at 0 ----
{
  const b = fresh();
  let lostAt = -1, last = null;
  for (let i = 1; i <= 10; i++) { const r = R.applyHit(b, 'll', 5); if (r.lost.length && lostAt < 0) { lostAt = i; last = r; } }
  check('a limb comes off exactly when its part hp reaches 0 (20 hp, hits of 5: the 4th)', lostAt === 4 && R.isLost(b, 'll') && b.lost.length === 1);
  check('losing a limb costs a big chunk of hearts (10 hp) on top', last.extra === R.LIMB_LOSS_HP && R.LIMB_LOSS_HP === 10);
  check('hits on a lost limb land on the body instead', R.applyHit(b, 'll', 3).part === 'b');
  const c = fresh(); R.applyHit(c, 'b', 999); R.applyHit(c, 'h', 3);
  check('the head and body never come off', c.lost.length === 0);
}

// ---- penalties ----
{
  const p = o => { const b = fresh(); for (const x of o) b.lost.push(x); return R.penalties(b); };
  check('no lost limb: no penalty', (() => { const x = p([]); return x.speedMul === 1 && x.canSprint && x.canJump && x.meleeMul === 1 && x.canShield; })());
  check('one leg lost: 50% speed and no sprint', p(['ll']).speedMul === 0.5 && !p(['rl']).canSprint && p(['rl']).canJump);
  check('both legs lost: 25% speed and no jump', p(['ll', 'rl']).speedMul === 0.25 && !p(['ll', 'rl']).canJump);
  check('right arm lost: melee x0.5; left arm lost: no shield or off-hand', p(['ra']).meleeMul === 0.5 && p(['la']).meleeMul === 1 && !p(['la']).canShield && p(['ra']).canShield);
}

// ---- Wounded ----
{
  const b = fresh();
  R.applyHit(b, 'rl', 1);
  check('any limb hit makes you Wounded for 10 s; head and body hits do not', b.wl === 10 && R.tickWound(fresh(), 5) === 0 && !R.isWounded((() => { const x = fresh(); R.applyHit(x, 'h', 1); R.applyHit(x, 'b', 1); return x; })()));
  const c = fresh(); R.applyHit(c, 'll', 99);
  check('losing a limb gives 20 s', c.wl === R.WOUND_LOSS && R.WOUND_LOSS === 20);
  const d = fresh(); for (let i = 0; i < 10; i++) R.applyHit(d, 'la', 1);
  check('Wounded does not stack beyond 30 s', d.wl === R.WOUND_CAP && R.WOUND_CAP === 30);
  const e = fresh(); R.addWound(e, 10);
  let lost = 0; for (let i = 0; i < 100; i++) lost += R.tickWound(e, 0.1);
  check('Wounded costs 1 hp every 2 s for its time (10 s = 5 hp), then stops', lost === 5 && !R.isWounded(e) && R.tickWound(e, 5) === 0);
}

// ---- healing rules ----
{
  const b = fresh(); R.applyHit(b, 'rl', 99);
  check('food, Golden Apples and Regeneration never stop Wounded', ['food', 'golden', 'regen', 'natural'].every(s => !R.stopWound(b, s)) && R.isWounded(b));
  check('with a limb missing nothing heals (food, regeneration, Golden Apple)', !R.healsAllowed(b) && R.healAmount(b, 8) === 0);
  check('with no limb missing healing works as usual', R.healAmount(fresh(), 8) === 8);
  check('Golden Apples, Totems, food and respawn do NOT restore limbs', ['golden', 'totem', 'food', 'respawn', 'regen'].every(s => !R.restoreLimbs(b, s)) && b.lost.length === 1);
  const w = fresh(); R.addWound(w, 10);
  check('Wounded with no lost limb just runs out on its own (food does not stop it)', !R.stopWound(w, 'food') && R.isWounded(w) && (() => { for (let i = 0; i < 200; i++) R.tickWound(w, 0.1); return !R.isWounded(w); })());
  check('only a Doctor Potion stops Wounded and restores limbs', R.stopWound(b, 'doctor') && !R.isWounded(b) && (() => { const x = fresh(); R.applyHit(x, 'll', 99); R.restoreLimbs(x, 'doctor'); return x.lost.length === 0 && x.hp.ll === R.PART_HP.ll; })());
  check('the "Only a Doctor can heal you now" message is there', R.ONLY_DOCTOR_HEAL === '🩺 Only a Doctor can heal you now' && /Only a Doctor can heal you now/.test(src('rsrun.js')));
}

// ---- respawn and saving ----
{
  const b = fresh(); R.applyHit(b, 'll', 99); R.applyHit(b, 'b', 5); R.goDown(b);
  R.respawnBody(b);
  check('respawn does NOT restore lost limbs', b.lost.length === 1 && R.isLost(b, 'll') && b.hp.ll === 0);
  check('respawn clears Wounded, Downed and Knocked out, and heals the body parts', !R.isWounded(b) && !b.status && b.hp.b === R.PART_HP.b);
  const k = fresh(); R.applyHit(k, 'rl', 99); R.applyHit(k, 'la', 99);
  const packed = JSON.parse(JSON.stringify(R.packBody(k)));
  const back = R.loadBody(packed);
  check('lost limbs are saved with the player and come back', R.lostString(back) === 'larl' && back.lost.length === 2 && R.isLost(back, 'rl'));
  check('loading junk gives a whole body', R.loadBody(null).lost.length === 0 && R.loadBody({ lost: 'xx', hp: { h: 'no' } }).lost.length === 0 && R.loadBody({ lost: 'llll', hp: { h: 9999, ra: -4 } }).hp.h === R.PART_HP.h);
  check('the lost-limb save field is written and read in main.js', /rs: RSR\.save\(\)/.test(src('main.js')) && /RSR\.start\(meta\.rs === true, save && save\.rs/.test(src('main.js')));
  check('the one-time lone tip says what the brief says', R.LONE_TIP === '🩺 Only a Doctor can fix this. Playing alone? A Doctor Potion can be crafted, but only a Doctor can use it.');
}

// ---- Downed and Knocked out ----
{
  const b = fresh();
  check('a hit in the centre of the chest can down you: always on the final hit, 15% otherwise', R.heartHit('b', 0.6, 0, true) && !R.heartHit('b', 0.6, 0, false, () => 0.9) && R.heartHit('b', 0.6, 0, false, () => 0.1) && R.HEART_HIT_CHANCE === 0.15);
  check('off-centre, head and limb hits never down you', !R.heartHit('b', 0.6, 0.9, true) && !R.heartHit('h', 0.6, 0, true) && !R.heartHit('b', 0.3, 0, true));
  R.goDown(b);
  check('Downed lasts 30 s, crawls slowly and cannot fight', b.status === 'down' && b.st === 30 && R.penalties(b).speedMul < 0.2 && !R.penalties(b).canFight && !R.penalties(b).canJump);
  check('the Downed countdown ends in defeat after 30 s', (() => { let end = false; for (let i = 0; i < 299; i++) end = R.tickStatus(b, 0.1) || end; const before = b.status; const e2 = R.tickStatus(b, 0.2); return !end && before === 'down' && e2 && !b.status; })());
  const k = fresh(); R.goKnockedOut(k);
  check('Knocked out lasts 60 s and you cannot move or act', k.status === 'ko' && k.st === 60 && R.penalties(k).speedMul === 0 && !R.penalties(k).canFight);
  check('the Knocked out countdown ends after 60 s', (() => { let n = 0; while (!R.tickStatus(k, 1)) n++; return n === 59; })());
  const hb = fresh(); let hc = null;
  for (let i = 0; i < 20 && !hc; i++) { const r = R.applyHit(hb, 'h', 4); if (r.headCrit) hc = r; }
  check('a head hit that takes the last head hp is a head critical (Knocked out instead of dying)', !!hc && hb.hp.h === 0 && R.knockedOutInstead(hc, true) && !R.knockedOutInstead({ headCrit: false }, true));
  const dn = fresh(); R.goDown(dn); R.goKnockedOut(dn);
  const dr = R.drinkDoctor(dn);
  check('a Doctor Potion clears Downed and Knocked out, and the head is whole again', !dn.status && dn.hp.h === R.PART_HP.h && dr.status === 'ko');
}

// ---- the Doctor ----
{
  check('Doctor Potion: only a Doctor can use it (toast text)', R.canUsePotion({ job: 'attacker', potions: 5, dist: 1 }).why === 'job' && R.canUsePotion({ job: '', potions: 5, dist: 1 }).why === 'job' && R.ONLY_DOCTOR === 'Only a Doctor can use this');
  check('a Doctor needs a potion and a teammate within 3 blocks', R.canUsePotion({ job: 'doctor', potions: 1, dist: 2.9 }).ok && R.canUsePotion({ job: 'doctor', potions: 1, dist: 3.5 }).why === 'range' && R.canUsePotion({ job: 'doctor', potions: 0, dist: 1 }).why === 'none');
  const x = fresh(); R.applyHit(x, 'rl', 99); R.applyHit(x, 'ra', 99); R.goDown(x);
  const out = R.drinkDoctor(x);
  check('the potion restores all limbs, stops Wounded and clears Downed', out.limbs === 2 && out.wound && x.lost.length === 0 && !R.isWounded(x) && !x.status);
  const s = R.newStock();
  check('a Doctor starts with 5 potions and regrows 1 every 60 s, up to 5', s.n === 5 && R.POTION_MAX === 5 && (() => { s.n = 2; R.tickStock(s, 59); const a = s.n; R.tickStock(s, 1); const b2 = s.n; for (let i = 0; i < 10; i++) R.tickStock(s, 60); return a === 2 && b2 === 3 && s.n === 5; })());
  check('Call Doctor message: only a good { k: dr, x, y, z } counts', JSON.stringify(R.cleanCall({ k: 'dr', x: 1.4, y: 20, z: -3 })) === '{"x":1,"y":20,"z":-3}' && !R.cleanCall({ k: 'dr', x: 'a', y: 1, z: 1 }) && !R.cleanCall({ k: 'dr', x: 1e9, y: 1, z: 1 }) && !R.cleanCall({ k: 'zz', x: 1, y: 1, z: 1 }) && !R.cleanCall(null) && !R.cleanCall({ k: 'dr', x: NaN, y: 1, z: 1 }));
  check('Call Doctor only reaches the sender\'s own team Doctor', R.callReaches({ senderTeam: 'r', myTeam: 'r', myJob: 'doctor' }) && !R.callReaches({ senderTeam: 'b', myTeam: 'r', myJob: 'doctor' }) && !R.callReaches({ senderTeam: 'r', myTeam: 'r', myJob: 'spy' }) && !R.callReaches({ senderTeam: '', myTeam: '', myJob: 'doctor' }));
  check('a heal message must be for me, from my Doctor, close by', R.healValid({ d: { k: 'dx', to: 'me' }, myPeer: 'me', fromJob: 'doctor', fromTeam: 'r', myTeam: 'r', dist: 2 })
    && !R.healValid({ d: { k: 'dx', to: 'you' }, myPeer: 'me', fromJob: 'doctor', fromTeam: 'r', myTeam: 'r', dist: 2 })
    && !R.healValid({ d: { k: 'dx', to: 'me' }, myPeer: 'me', fromJob: 'builder', fromTeam: 'r', myTeam: 'r', dist: 2 })
    && !R.healValid({ d: { k: 'dx', to: 'me' }, myPeer: 'me', fromJob: 'doctor', fromTeam: 'b', myTeam: 'r', dist: 2 })
    && !R.healValid({ d: { k: 'dx', to: 'me' }, myPeer: 'me', fromJob: 'doctor', fromTeam: 'r', myTeam: 'r', dist: 40 }));
  check('the No doctor message', R.NO_DOCTOR === 'No doctor on your team');
  check('Doctor Potion is item 1465 with a recipe and a name', I.DOCTOR_POTION === 1465 && isValidId(1465) && itemName(1465) === 'Doctor Potion' && RECIPES.some(r => r.out && r.out[0] === I.DOCTOR_POTION));
}

// ---- jobs ----
{
  const m = [{ peer: 'a', jt: 1, job: 'doctor' }, { peer: 'b', jt: 2, job: 'doctor' }, { peer: 'c', jt: 3, job: 'spy' }, { peer: 'd', jt: 4, job: 'spy' }, { peer: 'e', jt: 5, job: 'builder' }, { peer: 'f', jt: 6, job: 'builder' }, { peer: 'g', jt: 7, job: 'nonsense' }, { peer: 'h', jt: 8 }];
  const r = J.resolveJobs(m);
  check('max 1 Doctor and 1 Spy per team: the earlier joiner keeps it, the other becomes an Attacker', r.a === 'doctor' && r.b === 'attacker' && r.c === 'spy' && r.d === 'attacker');
  check('other jobs have no limit, junk and no job stay empty', r.e === 'builder' && r.f === 'builder' && r.g === '' && r.h === '');
  check('the join time (then the id) decides, not the list order', J.resolveJobs([{ peer: 'z', jt: 9, job: 'doctor' }, { peer: 'y', jt: 3, job: 'doctor' }]).y === 'doctor');
  check('jobFree says when a limited job is taken by someone else', !J.jobFree('doctor', m, 'x') && J.jobFree('builder', m, 'x') && J.jobFree('doctor', m, 'a'));
  check('five jobs exist with icons', J.JOB_IDS.join() === 'builder,trapper,attacker,spy,doctor' && J.JOB_IDS.every(j => J.JOBS[j].icon && J.JOBS[j].name));
  check('Attacker: melee x1.2 within the cap, never lower', J.attackDamage(5, 10) === 6 && J.attackDamage(9, 9) === 9 && J.attackDamage(8, 9) === 9 && J.attackDamage(7, 10) === 8.4);
  check('Builder places 2x faster: a repeat every 0.2 s', J.BUILD_REPEAT === 0.2);
  const spy = J.newSpy();
  check('Spy: a burst every 60 s, then 5 s of seeing name tags', J.spyUse(spy) && !J.spyUse(spy) && spy.cd === 60 && (() => { J.spyTick(spy, 6.1); const sees = J.spySees(spy); J.spyTick(spy, 5.1); return sees && !J.spySees(spy) && !J.spyUse(spy) && (J.spyTick(spy, 60), J.spyUse(spy)); })());
  check('Trapper kit uses real trap blocks, Doctor starts with 5 potions, Builder has extra blocks', J.KITS.trapper.length >= 3 && J.KITS.doctor[0][0] === 'DOCTOR_POTION' && J.KITS.doctor[0][1] === 5 && J.KITS.builder.some(([, n]) => n >= 64));
  check('trap messages are checked and a team trap near the hurt spot is safe', J.cleanTrapMsg({ k: 'tp', x: 3, y: 20, z: -4 }) && !J.cleanTrapMsg({ k: 'tp', x: 1.5, y: 1, z: 1 }) && !J.cleanTrapMsg({ k: 'tp', x: 1, y: 9999, z: 1 }) && (() => { const t = new Map([['3,-4', 'r']]); return J.teamTrapNear(t, { x: 3.6, z: -3.2 }, 'r') && !J.teamTrapNear(t, { x: 3.6, z: -3.2 }, 'b') && !J.teamTrapNear(t, { x: 20, z: 20 }, 'r'); })());
}

// ---- keys ----
{
  const ids = KM.ACTION_IDS;
  const a = KM.actionById('callDoctor'), s = KM.actionById('spyBurst');
  check('Call Doctor and Spy are actions with a key in both presets', !!a && !!s && a.myth && a.mc && s.myth && s.mc);
  check('no key clashes in either preset', Object.keys(KM.conflicts(KM.presetMap('Mythcraft'))).length === 0 && Object.keys(KM.conflicts(KM.presetMap('Minecraft'))).length === 0);
  check('the new keys are allowed keys', [a.myth, a.mc, s.myth, s.mc].every(k => KM.keyAllowed(k)));
  check('canonical codes stay unique', new Set(KM.ACTIONS.map(x => x.canon)).size === KM.ACTIONS.length && ids.includes('callDoctor'));
}

// ---- multiplayer wiring: no new topics, small fields, validated ----
{
  const mp = src('mp.js'), topics = JSON.parse(src('room-topics.json'));
  check('no new room topics (still the nine fixed ones)', JSON.stringify(Object.keys(topics).sort()) === JSON.stringify(['block', 'chat', 'died', 'emp', 'gm', 'hello', 'hit', 'opts', 'sync']) && !/world\.(on|emit)\('(?!opts|block|hello|sync|hit|died|chat|gm|emp)/.test(mp));
  check('the hit message carries one small validated field p', /RS\.cleanPart\(msg\.data\.p\)/.test(mp) && /\.\.\.\(p \? \{ p \} : \{\}\)/.test(mp));
  check('world options carry rs (host wins), validated as a boolean', /rs: o\.rs === true/.test(mp));
  check('lost limbs ride on one presence string, validated on read', /RS\.parseLost\(pr\.lp\)/.test(mp) && /lp: RSR\.lostString\(\)/.test(src('main.js')));
  check('parseLost accepts only the four limb codes, each once, and a short string', R.parseLost('llra').join() === 'll,ra' && R.parseLost('llll').join() === 'll' && R.parseLost('hb').length === 0 && R.parseLost('x').length === 0 && R.parseLost('llrarlla').length === 4 && R.parseLost('llrarllaxx').length === 0 && R.parseLost(5).length === 0);
  check('cleanPart accepts the six codes only', ['ll', 'rl', 'la', 'ra', 'h', 'b'].every(p => R.cleanPart(p) === p) && R.cleanPart('x') === '' && R.cleanPart({}) === '' && R.cleanPart(undefined) === '');
}

// ---- off changes nothing ----
{
  const rsrun = src('rsrun.js'), main = src('main.js');
  check('off: max hp is 20 and the option makes it 100 (50 hearts)', R.maxHp(false) === 20 && R.maxHp(true) === 100 && R.MAX_HP / 2 === 50);
  check('off: every penalty is neutral and nothing is blocked', /const NEUTRAL = \{ speedMul: 1, canSprint: true, canJump: true, meleeMul: 1, canShield: true, canFight: true \}/.test(rsrun) && /export const canAct = \(\) => !on \|\| !body\.status/.test(rsrun));
  check('off: damage keeps its parts out (part code only runs when active), healing is untouched', /if \(!on \|\| !part\) return out;/.test(rsrun) && /if \(!on\) return n;/.test(rsrun) && /if \(RSR\.active\(\) && src !== 'fall'/.test(main) && /export const healBlocked = \(\) => on &&/.test(rsrun));
  check('off: mobs get no body parts unless the world option is on', /let rsOn = false;/.test(src('mobs.js')) && /const rsMob = \(def\) => rsOn &&/.test(src('mobs.js')) && /setRealSword\(meta\.rs === true\)/.test(main));
  check('off: the HUD outline is hidden', /el\.hidden = !on;/.test(rsrun) && /id="rsHud" hidden/.test(src('index.html')));
  check('off: the world option is saved with the world and starts OFF', /rs: cw\.rs/.test(main) && /rs: false, robot: false/.test(main) && /id="cwRealSword" type="button">OFF/.test(src('index.html')));
  check('the option sits on the World tab next to the other world options', (() => { const h = src('index.html'); const w = h.indexOf('class="tab panel" data-tab="world"'), b = h.indexOf('id="cwRealSword"'), p = h.indexOf('class="tab panel" data-tab="player"'); return w > 0 && b > w && b < p; })());
  check('the hit message gets the part ("in the leg")', R.hitPhrase('ll') === 'in the left leg' && R.hitPhrase('h') === 'in the head' && /RW\.hitPhrase\(part\)/.test(main));
  check('bleeding is called Wounded, with hearts and a bandage icon, nothing gory', /🩹/.test(rsrun) && /woundHeart/.test(rsrun) && !/blood|gore/i.test((src('realsword.js') + rsrun + src('limbfx.js')).replace(/(never|no) gore|bleeding/gi, '')));
  check('HUD part colours go green, yellow, red, grey for lost', (() => { const b = fresh(); const g = R.partColor(b, 'ra'); b.hp.ra = 10; const y = R.partColor(b, 'ra'); b.hp.ra = 3; const rd = R.partColor(b, 'ra'); b.lost.push('ra'); return g === '#4cc94c' && y === '#e8c43a' && rd === '#e04848' && R.partColor(b, 'ra') === '#6b6b6b'; })());
}

console.log(failed ? `\n${failed} test(s) FAILED` : '\nall realsword tests passed');
process.exit(failed ? 1 : 0);
