// Team Battle: Capture the Flag and Hide and Seek (teams) rules (teamgames.js). Pure logic, no Three.js, no browser.
//   node test/ctf.test.mjs
const TG = await import('../teamgames.js');
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

const sites = { r: { x: 0.5, y: 30, z: 0.5 }, b: { x: 140.5, y: 30, z: 0.5 } };
const at = (x, z, y = 29) => ({ x, y, z });

// ---- choices and sites ----
check('three battle types: survive, ctf, hs', TG.BT_IDS.join() === 'survive,ctf,hs' && TG.validType('ctf') && !TG.validType('nope'));
check('time choices 5, 10, 15 minutes; 3 captures win', TG.TIME_CHOICES.join() === '5,10,15' && TG.CTF_CAPTURES === 3);
const flatProbe = () => ({ land: true, range: 0 });
const s1 = TG.pickSites(1234, { x: 0, z: 0 }, flatProbe), s2 = TG.pickSites(1234, { x: 0, z: 0 }, flatProbe), s3 = TG.pickSites(99, { x: 0, z: 0 }, flatProbe);
check('flag sites are deterministic from the seed and differ between seeds', JSON.stringify(s1) === JSON.stringify(s2) && JSON.stringify(s1) !== JSON.stringify(s3));
check('the two sites are far apart (100+ blocks)', Math.hypot(s1.r.x - s1.b.x, s1.r.z - s1.b.z) >= 100);
// sea and bumpy ground are avoided: only sites within 70 blocks of the middle count as land here (half of the tried ones)
const landProbe = (x, z) => ({ land: Math.hypot(x, z) < 70, range: 0 });
const pick = TG.pickSites(7, { x: 0, z: 0 }, landProbe, 40);
check('a pair on land is chosen when one exists', landProbe(pick.r.x, pick.r.z).land && landProbe(pick.b.x, pick.b.z).land);
const bumpy = (x, z) => ({ land: true, range: x > 0 ? 8 : 0 });
const pb = TG.pickSites(7, { x: 0, z: 0 }, bumpy, 40);
check('with bumpy ground the best (least bumpy) pair is used', bumpy(pb.r.x, pb.r.z).range + bumpy(pb.b.x, pb.b.z).range <= 8);

// ---- pickup, drop, return ----
const st = TG.newCtf(sites);
check('both flags start at home, 0 captures', st.flags.r.home && st.flags.b.home && st.caps.r === 0 && st.caps.b === 0);
check('nobody near a flag: nothing happens', TG.ctfTouch(st, 'r', null, at(70, 0)) === null);
check('a Red player walking into the Blue flag picks it up', TG.ctfTouch(st, 'r', null, at(139, 0)).k === 'fp' && TG.ctfTouch(st, 'r', null, at(139, 0)).t === 'b');
check('your own flag at home does nothing', TG.ctfTouch(st, 'r', null, at(1, 0)) === null);
check('too high or too low does not count', TG.ctfTouch(st, 'r', null, at(139, 0, 40)) === null && TG.ctfTouch(st, 'r', null, at(139, 0, 20)) === null);
check('a Red player can not take the Red flag (and Blue not Blue)', !TG.ctfApply(st, { k: 'fp', t: 'r' }, 'p1', 'r') && !TG.ctfApply(st, { k: 'fp', t: 'b' }, 'p9', 'b'));
check('pickup works and the flag is carried', TG.ctfApply(st, { k: 'fp', t: 'b' }, 'p1', 'r') && st.flags.b.by === 'p1' && !st.flags.b.home && TG.carriedBy(st, 'p1') === 'b');
check('a carried flag can not be taken again, and a carrier takes no second flag', !TG.ctfApply(st, { k: 'fp', t: 'b' }, 'p2', 'r') && !TG.ctfApply(st, { k: 'fp', t: 'r' }, 'p1', 'b'));
check('carrying: touching the enemy flag spot does not pick anything up', TG.ctfTouch(st, 'r', 'b', at(139, 0)) === null);
check('only the carrier can drop it', !TG.ctfApply(st, { k: 'fd', t: 'b', x: 50, y: 30, z: 5 }, 'p2', 'r') && TG.ctfApply(st, { k: 'fd', t: 'b', x: 50, y: 30, z: 5 }, 'p1', 'r'));
check('a dropped flag stays where it fell, not home', st.flags.b.by === null && !st.flags.b.home && st.flags.b.x === 50 && st.flags.b.z === 5);
check('the enemy can pick a dropped flag up again', TG.ctfTouch(st, 'r', null, at(50, 6)).k === 'fp');
check('Blue touching its own dropped flag returns it', TG.ctfTouch(st, 'b', null, at(51, 5)).k === 'fr' && TG.ctfTouch(st, 'b', null, at(51, 5)).t === 'b');
check('a Red player can not return the Blue flag', !TG.ctfApply(st, { k: 'fr', t: 'b' }, 'p1', 'r'));
check('the return sends the flag home', TG.ctfApply(st, { k: 'fr', t: 'b' }, 'p3', 'b') && st.flags.b.home && st.flags.b.x === 140.5 && st.flags.b.by === null);
check('a flag that is at home can not be "returned"', !TG.ctfApply(st, { k: 'fr', t: 'b' }, 'p3', 'b'));

// ---- capture: only with your own flag at home ----
check('Red takes the Blue flag again', TG.ctfApply(st, { k: 'fp', t: 'b' }, 'p1', 'r'));
check('carrying it to your own flag scores', TG.ctfTouch(st, 'r', 'b', at(1, 1)).k === 'fc');
check('Blue takes the Red flag: now the Red flag is not home', TG.ctfApply(st, { k: 'fp', t: 'r' }, 'p3', 'b') && !st.flags.r.home);
check('NO capture while your own flag is away', TG.ctfTouch(st, 'r', 'b', at(1, 1)) === null && !TG.ctfApply(st, { k: 'fc', t: 'r', f: 'b' }, 'p1', 'r') && st.caps.r === 0);
check('the Red flag is dropped by the Blue carrier (defeated)', TG.ctfApply(st, { k: 'fd', t: 'r', x: 20, y: 30, z: 0 }, 'p3', 'b'));
check('the Red carrier touching the dropped Red flag returns it', TG.ctfTouch(st, 'r', 'b', at(20, 1)).k === 'fr' && TG.ctfApply(st, { k: 'fr', t: 'r' }, 'p1', 'r') && st.flags.r.home);
check('now the capture works: score 1, the Blue flag goes home', TG.ctfApply(st, { k: 'fc', t: 'r', f: 'b' }, 'p1', 'r') && st.caps.r === 1 && st.flags.b.home && st.flags.b.by === null);
check('a capture by someone who is not the carrier, or a wrong flag, is refused', !TG.ctfApply(st, { k: 'fc', t: 'r', f: 'b' }, 'p2', 'r') && !TG.ctfApply(st, { k: 'fc', t: 'r', f: 'r' }, 'p1', 'r'));
check('garbage is refused', !TG.ctfApply(st, { k: 'zz', t: 'r' }, 'p1', 'r') && !TG.ctfApply(st, { k: 'fp', t: 'x' }, 'p1', 'r') && !TG.ctfApply(st, { k: 'fd', t: 'b', x: NaN }, 'p1', 'r'));

// ---- winning ----
const g = TG.newCtf(sites);
const lim = 10 * 60000;
check('nobody has won at the start', TG.ctfWinner(g, 0, lim) === null);
const cap = (t, n) => { for (let i = 0; i < n; i++) { const o = t === 'r' ? 'b' : 'r'; TG.ctfApply(g, { k: 'fp', t: o }, 'x', t); TG.ctfApply(g, { k: 'fc', t, f: o }, 'x', t); } };
cap('r', 2); cap('b', 1);
check('2 v 1 before the end: still going', TG.ctfWinner(g, 1000, lim) === null && g.caps.r === 2 && g.caps.b === 1);
check('at the time limit the team with more captures wins', TG.ctfWinner(g, lim, lim) === 'r');
cap('b', 1);
check('a tie at the limit is a draw', TG.ctfWinner(g, lim, lim) === 'draw');
cap('b', 1);
check('first to 3 wins at once', TG.ctfWinner(g, 1000, lim) === 'b' && g.caps.b === 3);

// ---- speed, kit ----
check('a carrier is 10% slower', TG.CARRY_MUL === 0.9 && TG.RESPAWN_S === 5);
const ids = { IRON_SWORD: 1016, BOW: 1124, ARROW: 1005, COOKED_BEEF: 1040 };
const kit = TG.basicKit(ids, () => 0);
check('the basic kit: iron sword, bow, 32 arrows, food', kit.some(([i, n]) => i === 1016 && n === 1) && kit.some(([i, n]) => i === 1124 && n === 1) && kit.some(([i, n]) => i === 1005 && n === 32) && kit.some(([i]) => i === 1040));
check('topping up only adds what is missing', TG.basicKit(ids, id => (id === 1005 ? 20 : 8)).length === 1 && TG.basicKit(ids, id => (id === 1005 ? 20 : 8))[0][1] === 12);

// ---- Hide and Seek (teams) ----
check('60 seconds of hiding, then seeking, then done', TG.HIDE_MS === 60000 && TG.seekStage(500, 1000, 300000) === 'between' && TG.seekStage(30000, 0, 300000) === 'hide' && TG.seekStage(61000, 0, 300000) === 'seek' && TG.seekStage(361000, 0, 300000) === 'done');
check('most tags wins, equal is a draw', TG.seekWinner({ r: 3, b: 1 }) === 'r' && TG.seekWinner({ r: 0, b: 2 }) === 'b' && TG.seekWinner({ r: 2, b: 2 }) === 'draw');

console.log(failed ? `\n${failed} test(s) FAILED` : '\nall ctf tests passed');
process.exit(failed ? 1 : 0);
