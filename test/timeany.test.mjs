// Time Machine "any time" tests (Node only, pure): snapshot pick, block log, undo order, radius, cooldown formula.
import * as T from '../timelogic.js';
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

const h = T.newHistory();
for (let i = 0; i < 400; i++) T.recordSnap(h, 1, { dim: 'o', x: i, y: 5, z: 0, health: 10, food: 10 });
const last = h.snaps[h.snaps.length - 1].x;
check('ring keeps 300 s + now', h.snaps.length === 301);
for (const s of [1, 5, 30, 60, 300, 123]) check(`pick ${s} s back`, last - T.rewindTarget(h, s).snap.x === s);
check('more than 300 is clamped to 300, less than 1 to 1', T.rewindTarget(h, 9999).secs === 300 && T.rewindTarget(h, 0).secs === 1);
const h2 = T.newHistory();
for (let i = 0; i < 11; i++) T.recordSnap(h2, 1, { dim: 'o', x: i, y: 5, z: 0, health: 10, food: 10 });
const r2 = T.rewindTarget(h2, 60);
check('too far back uses the oldest and says so', r2.short && r2.snap === h2.snaps[0] && r2.secs === 10);
check('no history gives null', T.rewindTarget(T.newHistory(), 5) === null);

const log = T.newLog();
const at = (t, ...a) => { log.now = t; T.logChange(log, ...a); };
at(0, 'o', 1, 5, 1, 1, 2);          // dirt -> stone
at(10, 'o', 1, 5, 1, 2, 0);         // stone -> air (changed twice)
at(11, 'o', 2, 5, 2, 3, 0);
at(12, 'o', 200, 5, 0, 3, 0);       // too far
at(13, 'n', 2, 5, 2, 3, 0);         // other dimension
at(14, 'o', 3, 5, 3, 4, 4);         // no change: ignored
log.now = 15;
check('a no-op change is not logged', log.list.length === 5);
const u = T.undoList(log, 10, 'o', 0, 0);
check('undo list: newest first, radius and dimension filtered', u.length === 2 && u[0].x === 2 && u[1].t === 10, JSON.stringify(u.map(e => e.t)));
const u2 = T.undoList(log, 30, 'o', 0, 0);
const w = new Map([['1,5,1', 0], ['2,5,2', 0]]);
for (const e of u2) w.set(`${e.x},${e.y},${e.z}`, e.old);
check('a block changed twice ends at its oldest value', w.get('1,5,1') === 1 && w.get('2,5,2') === 3);
T.dropUndone(log, u2);
check('undone changes are forgotten', log.list.length === 2);

const big = T.newLog();
for (let i = 0; i < 40000; i++) { big.now = i / 100; T.logChange(big, 'o', i, 5, 0, 1, 2); }
check('log is capped', big.list.length <= T.LOG_CAP * 1.25 && big.list.length >= T.LOG_CAP && big.list[big.list.length - 1].x === 39999);
check('undo list never exceeds the cap', T.undoList(big, 300, 'o', 20000, 0, 1e9).length <= T.LOG_CAP);

check('cooldown: 1 s is 10.2, 30 s is 16, 5 min is 70, max 70', Math.abs(T.rewindCooldown(1) - 10.2) < 1e-9 && T.rewindCooldown(30) === 16 && T.rewindCooldown(300) === 70 && T.rewindCooldown(9999) === 70);
check('time text', T.timeText(1) === '1 second' && T.timeText(12) === '12 seconds' && T.timeText(60) === '1 minute' && T.timeText(150) === '2 minutes 30 seconds');

console.log(failed ? `${failed} timeany test(s) FAILED` : 'all timeany tests passed');
process.exit(failed ? 1 : 0);
