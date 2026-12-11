// Team Battle peace time rules: "no following" and hidden enemies (peace.js + teambattle.js, Survive only; the Base Flag was removed). Pure logic, no browser.
// Self-skipping: teambattle.js and peace.js import nothing from Three.js, but blocks.js (the id check) does, so
// point THREE_MODULE at a local three.module.js:  THREE_MODULE=/path/to/three.module.js node test/peace.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('peace tests skipped: set THREE_MODULE to a local three.module.js');
  process.exit(0);
}
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`));
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

const P = await import('../peace.js');
const TBL = await import('../teambattle.js');
const { B, BLOCKS } = await import('../blocks.js');

check('the Base Flag is gone: block 464 and the flag tiles do not exist', B.BASE_FLAG === undefined && !BLOCKS.some(b => b && /base flag/i.test(b.name)) && !P.inZone && !P.blockedZone && !P.pushOutOfZone && !P.PEACE_BLOCKS);
check('peace.js still has the no-following rules', typeof P.canSee === 'function' && typeof P.followPush === 'function' && typeof P.trackable === 'function');

// ---- visibility and tracking ----
check('enemies are hidden from each other in peace time', !P.canSee('r', 'b', 'peace') && !P.canSee('b', 'r', 'peace'));
check('teammates, battle phase and spectators see normally', P.canSee('r', 'r', 'peace') && P.canSee('r', 'b', 'battle') && P.canSee('r', 'b', 'peace', true) && P.canSee('r', 'b', 'peace', false, true));
const list = [{ name: 'A', tm: 'r' }, { name: 'B', tm: 'b' }, { name: 'C', tm: 'b', ot: true }, { name: 'D', tm: '' }];
check('tracking shows nothing from the other team in peace time', P.trackable('r', 'peace', false, list).map(o => o.name).join() === 'A,C,D');
check('tracking works again in battle', P.trackable('r', 'battle', false, list).length === 4);

// ---- no following ----
const v = P.followPush({ x: 20, z: 0 }, { x: 10, z: 0 }, { x: 0, z: 0 });
check('closer than 16 and moving closer: a gentle push away', v && v.x > 0 && v.z === 0 && Math.hypot(v.x, v.z) <= P.PUSH_STEP + 1e-9);
check('no push when moving away, standing still or still far', !P.followPush({ x: 10, z: 0 }, { x: 12, z: 0 }, { x: 0, z: 0 }) && !P.followPush({ x: 10, z: 0 }, { x: 10, z: 0 }, { x: 0, z: 0 }) && !P.followPush({ x: 30, z: 0 }, { x: 20, z: 0 }, { x: 0, z: 0 }));

// ---- two windows, one bus ----
function window(peer, name, players, bus, clock) {
  const log = { toasts: [] };
  const env = {
    now: () => clock.t, me: () => peer, name: () => name, players: () => players(peer),
    send: m => bus.push({ from: peer, m }), chat: () => {}, toast: (a) => log.toasts.push(a), onWin: () => {}, setRole: () => {},
    resetMe: () => {}, roleSetup: () => {}, clearItems: () => {}, eliminate: () => {},
    g: { sites: () => ({ r: { x: 0, y: 30, z: 0 }, b: { x: 100, y: 30, z: 0 } }), fx: () => {}, pos: () => ({ x: 0, y: 30, z: 0 }), dead: () => false, tp: () => {}, groundY: () => 30, topUp: () => {}, count: () => 0, ids: () => ({}) },
  };
  return { tb: TBL.createTeamBattle(env), log };
}
const clock = { t: 1000 }, bus = [];
const roster = { A: { tm: 'r', name: 'A', jt: 1 }, B: { tm: 'b', name: 'B', jt: 2 }, C: { tm: 'r', name: 'C', jt: 3 } };
const players = me => Object.entries(roster).map(([peer, r]) => ({ peer, isMe: peer === me, ...r, ot: false, x: r.x, z: r.z, dim: 'overworld' }));
const A = window('A', 'A', players, bus, clock), Bw = window('B', 'B', players, bus, clock), C = window('C', 'C', players, bus, clock);
const wins = { A, B: Bw, C };
const pump = () => { while (bus.length) { const { from, m } = bus.shift(); for (const [p, w] of Object.entries(wins)) if (p !== from) w.tb.handle(m, from); } };
for (const [p, w] of Object.entries(wins)) w.tb.start({ gd: 3, pd: 1, want: roster[p].tm, hf: 'r' });
pump();
// the Captain vote: let the wait pass, everybody votes for A (red); C then gets the deputy-only vote
clock.t += 2000; for (const w of Object.values(wins)) w.tb.update(0.1);
for (const w of Object.values(wins)) { w.tb.vote('A'); pump(); }
for (const w of Object.values(wins)) { w.tb.vote('C'); pump(); }
A.tb.startBattle(); pump();
check('Survive is the default battle type and peace time is on after the start', A.tb.type() === 'survive' && A.tb.phase() === 'peace');
check('there is no flag API any more', A.tb.placeFlag === undefined && A.tb.flags === undefined && A.tb.giveFlag === undefined);
// movement: positions of the others
roster.A.x = 60; roster.A.z = 60; roster.B.x = -50; roster.B.z = -50; roster.C.x = 60; roster.C.z = 60;
check('enemies are hidden and untrackable in peace time (both ways)', A.tb.peaceHides('B') && Bw.tb.peaceHides('A') && !A.tb.peaceHides('C'));
const walk = Bw.tb.peaceMove({ x: -20, z: -20 }, { x: 55, z: 55 }, 'overworld');
check('walking into the enemy side is no longer blocked by a zone (only the follow nudge remains)', !walk || (walk.why === 'follow' && walk.to === undefined));
roster.B.x = 70; roster.B.z = 60;                                        // an enemy 10 blocks from C
const fp = C.tb.peaceMove({ x: 60, z: 60 }, { x: 65, z: 60 }, 'overworld');
check('an enemy getting within 16 blocks is nudged away', fp && fp.why === 'follow' && fp.x < 0);
// peace ends
clock.t += 1 * TBL.DAY_MS + 10;
check('all rules switch off when peace time ends', A.tb.phase() === 'battle' && !A.tb.peaceHides('B') && !C.tb.peaceMove({ x: 66, z: 60 }, { x: 65, z: 60 }, 'overworld'));
// round 2: the rules are back in the new peace time
A.tb.finishRound('r', clock.t);
check('and the rules are back in round 2 peace time', A.tb.phase() === 'peace' && A.tb.peaceHides('B'));
// spectators
const S = window('A', 'A', players, [], clock); S.tb.start({ gd: 3, pd: 1, want: 'r', hf: 'r' }); S.tb.begin(clock.t); S.tb.state.meOut = true;
check('spectators are not affected', !S.tb.peaceHides('B') && !S.tb.peaceMove({ x: 0, z: 0 }, { x: 60, z: 60 }, 'overworld'));
// Capture the Flag and Hide and Seek have no peace time at all
for (const bt of ['ctf', 'hs']) {
  const N = window('A', 'A', players, [], clock);
  N.tb.start({ gd: 3, pd: 2, want: 'r', hf: 'r', bt });
  check(`${bt}: no peace time and no hidden enemies`, N.tb.state.pd === 0 && N.tb.phase() === 'lobby' && !N.tb.peaceHides('B'));
}

console.log(failed ? `\n${failed} test(s) FAILED` : '\nall peace tests passed');
process.exit(failed ? 1 : 0);
