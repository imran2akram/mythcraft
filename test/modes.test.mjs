// Game mode tests (Node only). blocks.js and world.js import Three.js, so point THREE_MODULE at a local
// three.module.js (version 0.160.0):  THREE_MODULE=/path/to/three.module.js node test/modes.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('modes tests skipped: set THREE_MODULE to a local three.module.js');
  process.exit(0);
}
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- shop, coins, daily challenges (no Three.js) ----
const S = await import('../shop.js');
const { B } = await import('../blocks.js');
check('at least 15 shop items, all with a price', S.SHOP_ITEMS.length >= 15 && S.SHOP_ITEMS.every(i => i.price > 0 && i.n > 0));
const cheap = S.SHOP_ITEMS.findIndex(i => i.price === 3);
let r = S.buy(10, cheap);
check('buying takes the price', r.ok && r.coins === 7, JSON.stringify(r));
r = S.buy(2, cheap);
check('cannot buy without enough coins', !r.ok && r.coins === 2 && /more coins/.test(r.reason));
check('unknown item', !S.buy(100, 99).ok);
check('kill coins are 1 to 5', ['zombie', 'ender_dragon', 'creeper', 'nothing_known'].every(k => { const n = S.coinsForKill(k); return n >= 1 && n <= 5; }));
check('the dragon pays 5, a zombie 1', S.coinsForKill('ender_dragon') === 5 && S.coinsForKill('zombie') === 1);

check('daily challenge is the same for the same day', S.dailyChallenge(123, 12) === S.dailyChallenge(123, 12));
const days = new Set(Array.from({ length: 60 }, (_, d) => S.dailyChallenge(99, d + 1).id));
check('daily challenges vary from day to day', days.size >= 6, `(${days.size} different)`);
check('different worlds can differ', Array.from({ length: 30 }, (_, i) => S.dailyChallenge(i * 7919, 5).id).some(id => id !== S.dailyChallenge(1, 5).id));
const st = S.newState();
const ch = S.dailyChallenge(5, st.dc.day);
check('wrong stat does not count', S.dailyProgress(st, 5, 'nonsense', 5) === null && st.dc.n === 0);
check('half way is not done', S.dailyProgress(st, 5, ch.stat, ch.goal / 2) === null && !st.dc.done);
check('finishing returns the challenge once', S.dailyProgress(st, 5, ch.stat, ch.goal) === ch && st.dc.done && S.dailyProgress(st, 5, ch.stat, 5) === null);
S.nextDay(st);
check('a new day resets the challenge', st.day === 2 && st.dc.day === 2 && st.dc.n === 0 && !st.dc.done);
check('time format', S.fmtTime(83456) === '1:23.5' || S.fmtTime(83456) === '1:23.4', S.fmtTime(83456));
check('trophy lists are not empty', S.TROPHY_BOSSES.length >= 8 && S.TROPHY_BOSSES.some(b => b[0] === 'ender_dragon'));

// ---- the world: treasure, race track, plots, arena ----
const W = await import('../world.js');
const M = await import('../modes.js');

for (const seed of [1, 42, 20240]) {
  W.generateWorld(seed);
  const spawn = W.findSpawn();
  const a = M.treasureSpots(seed, spawn), b = M.treasureSpots(seed, spawn);
  check(`seed ${seed}: 5 treasure spots, the same twice`, a.length === 5 && JSON.stringify(a) === JSON.stringify(b));
  check(`seed ${seed}: all within 150 blocks of spawn`, a.every(s => Math.hypot(s.x - spawn.x, s.z - spawn.z) <= 150), a.map(s => Math.round(Math.hypot(s.x - spawn.x, s.z - spawn.z))).join(','));
  check(`seed ${seed}: spots are far apart`, a.every((s, i) => a.every((t, j) => i === j || Math.hypot(s.x - t.x, s.z - t.z) > 8)));
  const clues = a.map((s, i) => M.clueText(s, i ? a[i - 1] : spawn, i === 0));
  check(`seed ${seed}: a clue for every chest, with direction and distance`, clues.every(c => /(north|south|east|west)/.test(c) && /about \d+ blocks/.test(c) && c.length > 40), clues[0]);
  console.log('     ', M.treasureSpots(seed, spawn).map(s => s.type).join(' '), '|', clues[0]);
}
check('compass: north is -z, east is +x', M.compass(0, -10) === 'north' && M.compass(10, 0) === 'east' && M.compass(-10, 10) === 'south-west');

// race track: the middle line is a closed loop and the checkpoints are on it, in running order
W.generateWorld(7);
const spawn = W.findSpawn();
const L = M.raceLayout(spawn);
const path = M.racePath(L);
const key = c => `${c[0]},${c[1]}`;
const cells = new Set(path.map(key));
check('track centre line has no repeated cell', cells.size === path.length);
check('track loop is closed', path.every((c, i) => { const n = path[(i + 1) % path.length]; return Math.abs(c[0] - n[0]) + Math.abs(c[1] - n[1]) === 1; }));
const idx = c => path.findIndex(p => p[0] === c.x && p[1] === c.z);
const order = [L.finish, ...L.cps].map(idx);
check('finish and checkpoints are on the loop, in running order', order.every(i => i >= 0) && order.every((v, i) => i === 0 || v > order[i - 1]), order.join(','));
check('every centre cell is a track block', path.every(c => M.trackBlock(L, c[0], c[1]) !== 0));
check('cells off the track are not track', M.trackBlock(L, L.cx, L.cz) === 0 && M.trackBlock(L, L.cx + L.hx + 5, L.cz) === 0);
check('track is 3 wide', [-2, -1, 0, 1, 2].map(d => !!M.trackBlock(L, L.cx + L.hx + d, L.cz)).join() === 'false,true,true,true,false');
check('the finish line is a check of black and white', new Set([M.trackBlock(L, L.cx, L.cz + L.hz), M.trackBlock(L, L.cx, L.cz + L.hz + 1)]).size === 2);
check('an arch has 2 pillars and a bar', M.archBlocks(L, L.cps[0]).length === 8 + 5);

// the track is really built when the mode starts (fake the game hooks)
const calls = [];
M.init({ rebuild() {}, scene: { add() {}, remove() {} }, tp: (...a) => calls.push(['tp', ...a]), setView() {}, toast() {}, chat() {}, addItem() { return true; },
  countItem: () => 0, spawn: () => spawn, gamemode: () => 'survival', active: () => false, players: () => [], myPeer: () => null, name: () => 'Me', send() {}, setMode() {}, yaw: () => 0, pos: () => ({ x: 0, y: 0, z: 0 }) });
M.start({ id: 'test-race', seed: 7, play: 'race' }, false);
check('race track blocks are in the world', path.slice(0, 40).every(c => W.getBlock(c[0], L.y0, c[1]) === M.trackBlock(L, c[0], c[1])));
check('arch pillars are in the world', M.archBlocks(L, L.finish).every(([x, y, z, id]) => W.getBlock(x, y, z) === id));
check('the player is put at the start', calls.length > 0 && calls[0][0] === 'tp');
M.stop();

// treasure chests are placed when the mode starts, and can be opened once
W.generateWorld(7);
const spots = M.treasureSpots(7, spawn);              // worked out before the chests change the ground
M.start({ id: 'test-treasure', seed: 7, play: 'treasure' }, false);
check('5 treasure chests are in the world', spots.filter(s => W.getBlock(s.x, s.y, s.z) === B.TREASURE_CHEST).length === 5);
check('treasure chests cannot be broken in Survival', (await import('../blocks.js')).UNBREAKABLE.has(B.TREASURE_CHEST));
M.stop();

// plots and arena
const p0 = M.plotRect(spawn, 0), p1 = M.plotRect(spawn, 1);
check('plots are 16 x 16 and do not touch', p1.x0 - p0.x0 >= 16 + 2 && p0.z0 === p1.z0);
const A = M.arenaLayout(spawn);
check('arena has a red fort and a blue fort apart', Math.hypot(A.red.x - A.blue.x, A.red.z - A.blue.z) > 30);

console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
