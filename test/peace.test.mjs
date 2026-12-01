// Team Battle peace time rules: Base Flag zones and "no following" (peace.js + teambattle.js). Pure logic, no browser.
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

check('the Base Flag is a block with the next free id', B.BASE_FLAG === 464 && BLOCKS[464].name === 'Base Flag');

// ---- zones ----
const flag = { x: 100, z: 100 };
check('inside the 24 block zone, not outside; no flag = no zone', P.inZone({ x: 110, z: 100 }, flag) && !P.inZone({ x: 125, z: 100 }, flag) && !P.inZone({ x: 100, z: 100 }, null));
const flags = { r: flag, b: null };
check('an enemy is blocked in peace time only', P.blockedZone('b', flags, 'peace', { x: 105, z: 100 }) === 'r' && !P.blockedZone('b', flags, 'battle', { x: 105, z: 100 }) && !P.blockedZone('b', flags, 'lobby', { x: 105, z: 100 }));
check('your own team is never blocked; spectators are not either', !P.blockedZone('r', flags, 'peace', { x: 105, z: 100 }) && !P.blockedZone('b', flags, 'peace', { x: 105, z: 100 }, true));
check('a team without a flag has no zone', !P.blockedZone('r', flags, 'peace', { x: 0, z: 0 }) && !P.blockedZone('r', { r: flag, b: null }, 'peace', { x: 100, z: 100 }));
const out = P.pushOutOfZone({ x: 110, z: 100 }, flag);
check('push-out: straight away from the flag to just outside the zone', Math.abs(out.x - (100 + 24.4)) < 1e-9 && out.z === 100 && !P.inZone(out, flag));
const dia = P.pushOutOfZone({ x: 100, z: 90 }, flag);
check('push-out works in any direction and at the exact centre', dia.x === 100 && dia.z < 100 - 24 && P.pushOutOfZone(flag, flag).x > 124 && P.pushOutOfZone({ x: 200, z: 200 }, flag) === null);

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
  const log = { flagsGiven: 0, removed: [], toasts: [] };
  const env = {
    now: () => clock.t, me: () => peer, name: () => name, players: () => players(peer),
    send: m => bus.push({ from: peer, m }), chat: () => {}, toast: (a) => log.toasts.push(a), onWin: () => {}, setRole: () => {},
    resetMe: () => {}, roleSetup: () => {}, clearItems: () => {}, eliminate: () => {},
    giveFlag: () => { log.flagsGiven++; }, removeFlag: f => log.removed.push(f),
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
A.tb.startBattle(); pump();
check('every player gets a Base Flag when the round starts', A.log.flagsGiven === 1 && Bw.log.flagsGiven === 1 && C.log.flagsGiven === 1);
check('peace time is on after the start', A.tb.phase() === 'peace');
check('flags can only be placed in a team (and are synced to everybody)', A.tb.placeFlag(100, 30, 100) && (pump(), true) && [A, Bw, C].every(w => w.tb.flags().r && w.tb.flags().r.x === 100) && !Bw.tb.flags().b);
check('one flag per team: placing again moves it (old block removed) for everybody', C.tb.placeFlag(60, 30, 60) && (pump(), true) && C.log.removed.length === 1 && [A, Bw, C].every(w => w.tb.flags().r.x === 60));
check('the other team can set its own flag', Bw.tb.placeFlag(-50, 30, -50) && (pump(), true) && A.tb.flags().b.x === -50);
// movement
roster.A.x = 60; roster.A.z = 60; roster.B.x = -50; roster.B.z = -50; roster.C.x = 60; roster.C.z = 60;
const mv = Bw.tb.peaceMove({ x: -20, z: -20 }, { x: 55, z: 55 }, 'overworld');
// Blue standing inside the Red zone (60,60) is pushed out
check('an enemy inside the zone is pushed out with a message', mv && mv.why === 'zone' && !P.inZone(mv.to, { x: 60, z: 60 }) && Bw.log.toasts.some(t => t.includes('No entering during peace time')));
check('teammates walk into their own zone freely', !A.tb.peaceMove({ x: 55, z: 55 }, { x: 58, z: 58 }, 'overworld'));
check('enemies are hidden and untrackable in peace time (both ways)', A.tb.peaceHides('B') && Bw.tb.peaceHides('A') && !A.tb.peaceHides('C'));
roster.B.x = 70; roster.B.z = 60;                                        // an enemy 10 blocks from C
const fp = C.tb.peaceMove({ x: 60, z: 60 }, { x: 65, z: 60 }, 'overworld');
check('an enemy getting within 16 blocks is nudged away', fp && fp.why === 'follow' && fp.x < 0);
// peace ends
clock.t += 1 * TBL.DAY_MS + 10;
check('all rules switch off when peace time ends', A.tb.phase() === 'battle' && !Bw.tb.peaceMove({ x: -20, z: -20 }, { x: 55, z: 55 }, 'overworld') && !A.tb.peaceHides('B') && !C.tb.peaceMove({ x: 66, z: 60 }, { x: 65, z: 60 }, 'overworld'));
check('flags can not be placed after peace time', !A.tb.placeFlag(1, 1, 1));
// round 2: flags reset and handed out again
A.tb.finishRound('r', clock.t);
check('a new round clears the flags (blocks removed) and hands out new ones', A.tb.flags().r === null && A.tb.flags().b === null && A.log.removed.length === 2 && A.log.flagsGiven === 2 && A.tb.phase() === 'peace');
check('and the rules are back in round 2 peace time', A.tb.peaceHides('B'));
// spectators
const S = window('A', 'A', players, [], clock); S.tb.start({ gd: 3, pd: 1, want: 'r', hf: 'r' }); S.tb.begin(clock.t); S.tb.state.meOut = true;
check('spectators are not affected', !S.tb.peaceHides('B') && !S.tb.peaceMove({ x: 0, z: 0 }, { x: 60, z: 60 }, 'overworld'));
// no peace time -> no flag
const N = window('A', 'A', players, [], clock); N.tb.start({ gd: 3, pd: 0, want: 'r', hf: 'r' }); N.tb.begin(clock.t);
check('no flag is given when there is no peace time', N.log.flagsGiven === 0);

console.log(failed ? `\n${failed} test(s) FAILED` : '\nall peace tests passed');
process.exit(failed ? 1 : 0);
