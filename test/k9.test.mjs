// K9 Games and fun tests (Node only): ids, recipes, ball physics, goals / hoops / holes / pins, every arena layout, courses,
// votes, songs, sled / skis / plane / kite, dance floors, saves, the game modes list.
//   THREE_MODULE=/path/to/three.module.js node test/k9.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('k9 tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { B, BLOCKS, TILE_NAMES } = await import('../blocks.js');
const { I, itemName, isValidId } = await import('../items.js');
const { findRecipe, RECIPES } = await import('../recipes.js');
const K = await import('../k9blocks.js');
const L = await import('../k9logic.js');
const M = await import('../k9modes.js');
const KM = await import('../mclike.js');
const MP = await import('../mp.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- ids, blocks, items ----
const ids = Object.values(K.K9_B);
check('block ids are consecutive from FIRST_ID', ids.every((v, i) => v === K.FIRST_ID + i) && K.LAST_ID === K.FIRST_ID + ids.length - 1 && ids.length === K.K9_BLOCKS.length);
check('they are in the game', B.HOOP === K.K9_B.HOOP && BLOCKS[B.DANCE_RED].name === 'Dance Floor (red)' && BLOCKS[B.GOAL_NET].clear === true);
check('no id clash with the K1 blocks', K.FIRST_ID > 504 && new Set(Object.values(B).filter(Number.isFinite)).size >= ids.length);
check('hoop can be walked through and aimed at', BLOCKS[B.HOOP].solid === false && BLOCKS[B.HOOP].pick === true);
check('every K9 tile name is in the atlas list', K.K9_TILE_NAMES.every(n => TILE_NAMES.includes(n)));
check('every block uses a tile that exists', K.K9_BLOCKS.every(b => [b.all, b.top, b.side, b.bottom].filter(Boolean).every(t => TILE_NAMES.includes(t))));
const items = Object.values(K.K9_I);
check('item ids are consecutive from FIRST_ITEM and named', items.every((v, i) => v === K.FIRST_ITEM + i) && itemName(I.SLED) === 'Sled' && items.every(v => isValidId(v) && typeof K.K9_ITEMS[v].draw === 'function'));

// ---- recipes ----
const grid = rows => rows.flatMap(r => r.map(c => c || 0));
const out = (rows, st = 'crafting') => { const r = findRecipe(grid(rows), 3, st); return r && r.out[0]; };
const Lr = I.LEATHER, S = I.STICK, N = I.IRON_INGOT, P = B.PLANKS;
check('sports kit recipe', out([[Lr, Lr, Lr], [S, N, S], [0, 0, 0]]) === I.SPORTS_KIT);
check('sports ball recipe', out([[Lr, Lr, 0], [Lr, Lr, 0], [0, 0, 0]]) === I.SPORTS_BALL);
check('golf club recipe', out([[0, 0, N], [0, S, 0], [S, 0, 0]]) === I.GOLF_CLUB);
check('sled recipe', out([[S, S, S], [P, P, P], [N, 0, N]]) === I.SLED);
check('skis recipe', out([[N, 0, N], [N, 0, N], [S, 0, S]]) === I.SKIS);
check('kite recipe', out([[0, B.WOOL, 0], [B.WOOL, S, B.WOOL], [0, I.STRING, 0]]) === I.KITE);
check('paper planes from a book', findRecipe([I.BOOK, 0, 0, 0], 2, 'hand') ? true : findRecipe(grid([[I.BOOK, 0, 0], [0, 0, 0], [0, 0, 0]]), 3, 'crafting').out[1] === 4);
check('dance floors: glass, redstone and a dye', out([[B.GLASS, I.REDSTONE, I.DYE_RED], [0, 0, 0], [0, 0, 0]]) === B.DANCE_RED && out([[B.GLASS, I.REDSTONE, I.DYE_BLUE], [0, 0, 0], [0, 0, 0]]) === B.DANCE_BLUE);
check('karaoke and talent stage recipes', out([[I.REDSTONE, I.BOOK, I.REDSTONE], [P, P, P], [0, 0, 0]]) === B.KARAOKE_STAGE && out([[I.GOLD_INGOT, I.BOOK, I.GOLD_INGOT], [P, P, P], [0, 0, 0]]) === B.TALENT_STAGE);
check('track tile, goal net and hoop recipes', out([[I.COAL, B.STONE, 0], [B.STONE, I.COAL, 0], [0, 0, 0]]) === B.TRACK_TILE && out([[I.STRING, 0, I.STRING], [0, I.STRING, 0], [I.STRING, 0, I.STRING]]) === B.GOAL_NET && out([[N, N, N], [N, 0, N], [S, 0, S]]) === B.HOOP);
check('every K9 item and block that can be crafted has a recipe', [I.SPORTS_KIT, I.SPORTS_BALL, I.GOLF_CLUB, I.SLED, I.SKIS, I.KITE, I.PAPER_PLANE, B.TURF, B.COURT_WOOD, B.COURT_BLUE, B.LANE, B.BOOST_PAD].every(id => RECIPES.some(r => r.out[0] === id)));

// ---- ball physics ----
const flat = (y0 = 5) => ({ solid: (x, y, z) => y <= y0, water: () => false, floor: () => B.GRASS });
let b = L.newBall('football', 0.5, 6.3, 0.5);
b.vy = -8;
const fl = flat();
for (let i = 0; i < 4; i++) L.stepBall(b, 0.02, fl);
check('a falling ball bounces off the floor and stays above it', b.y >= 6 && b.bounces >= 1);
for (let i = 0; i < 600; i++) L.stepBall(b, 0.02, fl);
check('it comes to rest on the floor', b.vx === 0 && b.vz === 0 && Math.abs(b.y - (6 + L.SPORTS.football.r)) < 0.01 && b.ground);
const mk = kind => { const x = L.newBall(kind, 0.5, 6 + L.SPORTS[kind].r, 0.5); x.vx = 8; return x; };
const dist = kind => { const x = mk(kind); for (let i = 0; i < 400; i++) L.stepBall(x, 0.02, fl); return x.x; };
check('a bowling ball rolls further than a football; golf stops soonest', dist('bowling') > dist('football') && dist('football') > dist('golf'));
const wall = { solid: (x, y, z) => y <= 5 || x >= 4, water: () => false, floor: () => B.GRASS };
const bw = mk('tennis'); bw.vx = 10;
for (let i = 0; i < 60; i++) L.stepBall(bw, 0.02, wall);
check('a wall bounces the ball back', bw.vx < 0 && bw.x < 4);
const wet = { solid: (x, y, z) => y <= 2, water: (x, y, z) => y > 2 && y <= 8, floor: () => 0 };
const bf = L.newBall('basketball', 0.5, 4, 0.5);
for (let i = 0; i < 300; i++) L.stepBall(bf, 0.02, wet);
check('a ball floats in water', bf.y > 7 && bf.y < 10);
const sand = { solid: (x, y, z) => y <= 5, water: () => false, floor: () => B.SAND };
const bs = mk('football'); for (let i = 0; i < 400; i++) L.stepBall(bs, 0.02, sand);
check('sand slows a ball', bs.x < dist('football') - 1);
const bk = L.newBall('football', 2, 6.3, 0);
L.kickBall(bk, 1, 0, 5);
check('a kick sends the ball away from the player and up a little', bk.vx > 4 && Math.abs(bk.vz) < 0.01 && bk.vy > 2 && Math.hypot(bk.vx, bk.vz) <= L.SPORTS.football.hit + 0.001);
const bh = L.newBall('golf', 0, 6, 0);
L.hitBall(bh, { x: 0, y: 0, z: -1 }, 1);
check('a hit goes along the look direction, capped by the sport', bh.vz < -15 && Math.abs(bh.vx) < 0.01 && Math.hypot(bh.vx, bh.vz) <= L.SPORTS.golf.hit + 0.001);
const bg = L.newBall('golf', 0, 6, 0); L.hitBall(bg, { x: 0, y: 0, z: -1 }, 0.1);
check('golf: a small power is a gentle putt', Math.hypot(bg.vx, bg.vz) < 6 && L.golfPower(0) >= 0.08 && L.golfPower(99) === 1 && L.golfPower(0.7) > L.golfPower(0.3));
check('bowling balls roll flat', (() => { const x = L.newBall('bowling', 0, 6, 0); L.hitBall(x, { x: 0, y: 0.5, z: -1 }); return x.vy === 0; })());
check('canHit: in front and close only', L.canHit(L.newBall('football', 0, 6.4, -2), { x: 0, y: 5, z: 0 }, { x: 0, y: 0, z: -1 }) && !L.canHit(L.newBall('football', 0, 6.4, 2), { x: 0, y: 5, z: 0 }, { x: 0, y: 0, z: -1 }) && !L.canHit(L.newBall('football', 0, 6.4, -9), { x: 0, y: 5, z: 0 }, { x: 0, y: 0, z: -1 }));
check('touching: walking into a ball', L.touching(L.newBall('football', 0.4, 6.3, 0), { x: 0, y: 6, z: 0 }) && !L.touching(L.newBall('football', 3, 6.3, 0), { x: 0, y: 6, z: 0 }));

// ---- goals, hoops, holes, pins ----
check('inBox', L.inBox({ x: 1, y: 1, z: 1 }, { x0: 0, x1: 2, y0: 0, y1: 2, z0: 0, z1: 2 }) && !L.inBox({ x: 3, y: 1, z: 1 }, { x0: 0, x1: 2, y0: 0, y1: 2, z0: 0, z1: 2 }));
const hoop = { x: 0, y: 10, z: 0 };
check('hoop: going down through the ring scores', L.hoopScore(10.95, { x: 0.5, y: 10.8, z: 0.5, vy: -3 }, hoop));
check('hoop: from below, or outside the ring, does not', !L.hoopScore(10.7, { x: 0.5, y: 10.95, z: 0.5, vy: 3 }, hoop) && !L.hoopScore(10.95, { x: 1.3, y: 10.8, z: 0.5, vy: -3 }, hoop));
const hole = { x: 3, y: 5, z: 3 };
check('golf cup: in at a gentle speed, not over fast, not beside', L.golfSunk({ x: 3.5, y: 5.2, z: 3.5, vx: 1, vz: 0, vy: -1 }, hole) && !L.golfSunk({ x: 3.5, y: 5.2, z: 3.5, vx: 12, vz: 0, vy: 0 }, hole) && !L.golfSunk({ x: 4.9, y: 5.2, z: 3.5, vx: 1, vz: 0, vy: 0 }, hole));
const spots = L.pinSpots((u, v) => ({ x: u, z: v }));
check('ten pins in a triangle', spots.length === 10 && new Set(spots.map(s => `${s.x.toFixed(2)},${s.z.toFixed(2)}`)).size === 10);
const pins = L.newPins(spots, 5);
const ball = L.newBall('bowling', 0, 5.3, 10); ball.vz = 9;
let down = 0;
for (let i = 0; i < 400; i++) { ball.z += ball.vz * 0.01; down = L.bowlStep(pins, ball, 0.01); }
check('a ball rolled at the pins knocks several down', down >= 5 && L.pinsDown(pins) === down);
check('a standing rack with no ball stays up', (() => { const p2 = L.newPins(spots, 5); return L.bowlStep(p2, null, 0.1) === 0; })());
let bs1 = { rack: 1, roll: 1, total: 0, last: 0 };
let r1 = L.bowlNext(bs1, 10);
check('bowling: a strike gives 10 and a bonus and a new rack', r1.s.total === 13 && r1.reset && r1.s.rack === 2 && r1.s.roll === 1);
r1 = L.bowlNext({ rack: 1, roll: 1, total: 0, last: 0 }, 6);
check('bowling: 6 down leaves a second roll', !r1.reset && r1.s.roll === 2 && r1.s.total === 6);
const r2 = L.bowlNext(r1.s, 9);
check('bowling: the second roll adds the new pins and ends the rack', r2.s.total === 9 && r2.reset && r2.s.rack === 2);
check('bowling: three racks end the game', L.bowlNext({ rack: 3, roll: 2, total: 20, last: 4 }, 7).over === true && L.bowlNext({ rack: 2, roll: 1, total: 0, last: 0 }, 10).over === false);

// ---- arena layouts ----
check('every arena has a name, an icon and a layout', L.ARENA_IDS.length === 17 && L.ARENA_IDS.every(t => L.ARENAS[t].name && L.ARENAS[t].icon));
let layoutOk = true, bad = '';
for (const t of L.ARENA_IDS) for (let f = 0; f < 4; f++) {
  const plan = L.arenaPlan(t, { x: 100, y: 20, z: 100 }, f);
  const w = plan.info.world;
  const inside = plan.blocks.every(([x, y, z]) => x >= w.x0 - 1 && x <= w.x1 + 1 && z >= w.z0 - 1 && z <= w.z1 + 1 && y >= 1 && y < 48);
  const valid = plan.blocks.every(([x, y, z, id]) => Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(z) && id >= 0 && id < BLOCKS.length && BLOCKS[id]);
  const topOk = plan.blocks.every(([, y]) => y < 48);
  if (!plan.blocks.length || !inside || !valid || !topOk) { layoutOk = false; bad += ` ${t}/${f}`; }
}
check('all arenas in all four directions only use real blocks inside their footprint', layoutOk, bad);
const fb = L.arenaPlan('football', { x: 100, y: 20, z: 100 }, 0);
check('football pitch: two goals, a ball in the middle, turf and nets', fb.info.goals.length === 2 && fb.info.balls.length === 1 && fb.blocks.some(b2 => b2[3] === B.TURF) && fb.blocks.some(b2 => b2[3] === B.GOAL_NET));
const gA = fb.info.goals.find(g => g.id === 'A').box, gB = fb.info.goals.find(g => g.id === 'B').box;
check('goal boxes are 5 wide, 2 deep, behind the end lines, and not the same', Math.abs(gA.x1 - gA.x0 - 5) < 0.01 && Math.abs(gA.z1 - gA.z0 - 2) < 0.01 && gA.z0 >= 100.5 && gB.z1 <= 70 && gA.z0 !== gB.z0);
const fb2 = L.arenaPlan('football', { x: 100, y: 20, z: 100 }, 1);
const ga2 = fb2.info.goals.find(g => g.id === 'A').box;
check('turning the pitch east turns the goals with it', Math.abs(ga2.z1 - ga2.z0 - 5) < 0.01 && Math.abs(ga2.x1 - ga2.x0 - 2) < 0.01 && ga2.x1 <= 100.5);
const sameBall = (() => { const bl = fb.info.balls[0]; return Math.abs(bl.x - 100.5) < 0.01 && Math.abs(bl.z - 85.5) < 0.01; })();
check('the ball starts on the centre spot', sameBall);
const bb = L.arenaPlan('basketball', { x: 50, y: 20, z: 50 }, 0);
check('basketball: two hoops that are hoop blocks in the plan', bb.info.hoops.length === 2 && bb.info.hoops.every(h => bb.blocks.some(b2 => b2[0] === h.x && b2[1] === h.y && b2[2] === h.z && b2[3] === B.HOOP)));
const gf = L.arenaPlan('golf', { x: 50, y: 20, z: 50 }, 0);
check('golf: the cup is an open cell over coal inside walls', gf.info.holes.length === 1 && gf.blocks.some(b2 => b2[0] === gf.info.holes[0].x && b2[1] === 20 && b2[2] === gf.info.holes[0].z && b2[3] === 0) && gf.blocks.some(b2 => b2[1] === 19 && b2[3] === B.COAL));
const bo = L.arenaPlan('bowling', { x: 50, y: 20, z: 50 }, 0);
check('bowling: a lane, ten pin spots, a ball', bo.info.pins.length === 10 && bo.info.balls.length === 1 && bo.blocks.some(b2 => b2[3] === B.LANE));
const tr = L.arenaPlan('track', { x: 50, y: 20, z: 50 }, 0);
check('track: tiles, boost pads, 4 checkpoints, 3 laps', tr.blocks.filter(b2 => b2[3] === B.TRACK_TILE).length > 200 && tr.blocks.filter(b2 => b2[3] === B.BOOST_PAD).length >= 8 && tr.info.checkpoints.length === 4 && tr.info.laps === 3);
const ob = L.arenaPlan('obstacle', { x: 50, y: 20, z: 50 }, 0);
check('obstacle course: hurdles, water, ice, stairs, a gold finish and ordered checkpoints', ob.blocks.some(b2 => b2[3] === B.ICE) && ob.blocks.some(b2 => b2[3] === B.WATER) && ob.blocks.some(b2 => b2[3] === B.GOLD_BLOCK) && ob.info.checkpoints.length === 5 && ob.info.checkpoints[4].finish && ob.info.checkpoints.every((cp, i, a) => i === 0 || cp.z < a[i - 1].z));
const sk = L.arenaPlan('ski', { x: 50, y: 20, z: 50 }, 0);
const topSnow = Math.max(...sk.blocks.filter(b2 => b2[3] === B.SNOW).map(b2 => b2[1])), botSnow = Math.min(...sk.blocks.filter(b2 => b2[3] === B.SNOW).map(b2 => b2[1]));
check('ski slope: snow from 12 blocks up down to the floor, going downhill', topSnow === 32 && botSnow === 20);
const wp = L.arenaPlan('water', { x: 50, y: 20, z: 50 }, 0);
const slides = wp.blocks.filter(b2 => b2[3] === B.WATER_SLIDE).sort((a, c2) => c2[2] - a[2]);
check('water park: a slide that only goes down or level, plus a pool', slides.length >= 8 && slides.every((s, i) => i === 0 || (s[1] <= slides[i - 1][1] && s[1] >= slides[i - 1][1] - 1)) && wp.blocks.some(b2 => b2[3] === B.WATER));
const dn = L.arenaPlan('dance', { x: 50, y: 20, z: 50 }, 0);
check('dance floor: all four colours', L.DANCE.every(id => dn.blocks.some(b2 => b2[3] === id)));
const dv = L.arenaPlan('dive', { x: 50, y: 20, z: 50 }, 0);
const h01 = (...n) => { let h = 2166136261; for (const v of n) { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 15; } return (h >>> 0) / 4294967296; };
const dsp = L.diveSpots(dv.info, h01, 7);
check('treasure dive: 6 spots on the pool bottom, inside the pool, same every time', dsp.length === 6 && dsp.every(s => s.y === 13 && s.x >= 44 && s.x <= 56) && JSON.stringify(dsp) === JSON.stringify(L.diveSpots(dv.info, h01, 7)));
check('nextArena wraps round both ways and cleanArena falls back', L.nextArena(L.ARENA_IDS[16]) === L.ARENA_IDS[0] && L.nextArena(L.ARENA_IDS[0], -1) === L.ARENA_IDS[16] && L.cleanArena('nope') === 'football');
check('facingOfLook', L.facingOfLook(0, -1) === 0 && L.facingOfLook(1, 0.2) === 1 && L.facingOfLook(0, 1) === 2 && L.facingOfLook(-1, 0) === 3);

// ---- timed courses ----
const course = { checkpoints: [{ x: 0, z: 0, y: 5, r: 2 }, { x: 0, z: -10, y: 5, r: 2 }, { x: 0, z: -20, y: 5, r: 2 }], laps: 2 };
let cs = { i: 0, lap: 0 }, ev = L.courseStep(course, cs, { x: 0, y: 5, z: -10 });
check('a checkpoint out of order does nothing', ev.event === null && ev.s.i === 0);
ev = L.courseStep(course, cs, { x: 0.5, y: 5, z: 0 }); cs = ev.s;
check('the first checkpoint counts', ev.event === 'checkpoint' && cs.i === 1);
cs = L.courseStep(course, cs, { x: 0, y: 5, z: -10 }).s;
ev = L.courseStep(course, cs, { x: 0, y: 5, z: -20 });
check('the last one of lap 1 starts lap 2', ev.event === 'lap' && ev.s.lap === 1 && ev.s.i === 0);
cs = { i: 2, lap: 1 }; ev = L.courseStep(course, cs, { x: 0, y: 5, z: -20 });
check('the last one of the last lap finishes', ev.event === 'finish');
check('too high above a checkpoint does not count', L.courseStep(course, { i: 0, lap: 0 }, { x: 0, y: 12, z: 0 }).event === null);
check('falling is below the checkpoint floor; coins are faster = more, 5 to 25', L.fell(3, 5) && !L.fell(5, 5) && L.courseCoins(20000, 20, 25) > L.courseCoins(90000, 20, 25) && L.courseCoins(1, 20, 25) <= 25 && L.courseCoins(1e9, 20, 25) === 5);

// ---- votes and judges ----
const rows = L.tally({ a: 'b', b: 'a', c: 'a', d: 'a', e: 'e' }, ['a', 'b', 'c']);
check('votes: the most votes first, nobody votes for themselves', rows[0].id === 'a' && rows[0].n === 3 && rows.find(r => r.id === 'b').n === 1 && L.tally({ e: 'e' }, ['e'])[0].n === 0);
check('winners: ties share, no votes no winner', L.winners(L.tally({ a: 'c', b: 'c', c: 'a', d: 'b' }, ['a', 'b', 'c'])).join() === 'c' && L.winners(L.tally({}, ['a', 'b'])).length === 0 && L.winners(L.tally({ a: 'b', b: 'a' }, ['a', 'b'])).length === 2);
const st = L.judgeStars(1, h01, 5), st0 = L.judgeStars(0, h01, 5);
check('three judges, 1 to 5 stars each, kinder when you tried', st.length === 3 && [...st, ...st0].every(v => v >= 1 && v <= 5) && st.reduce((a, c2) => a + c2) > st0.reduce((a, c2) => a + c2) && L.JUDGES.length === 3);

// ---- karaoke songs ----
check('4 silly songs, 6 lines each, none of them a real song', L.SONGS.length === 4 && L.SONGS.every(s => s.lines.length === 6 && s.name && s.lines.every(l => l.length > 10 && l.length < 60)));
const song = L.SONGS[0];
check('lyrics: line by line on time, then over', L.lyricAt(song, 0) === 0 && L.lyricAt(song, L.SONG_SECONDS * 2.1) === 2 && L.lyricAt(song, L.songLength(song) + 1) === -1 && L.lyricAt(song, -1) === -1 && L.nextSong(3) === 0);

// ---- sled, skis, plane, kite ----
check('the sled speeds up downhill on snow and slows uphill and on grass', L.sledSpeed(3, 10, 9, true, 0.5) > 3 && L.sledSpeed(3, 10, 11, true, 0.5) < 3 && L.sledSpeed(3, 10, 10, false, 0.5) < L.sledSpeed(3, 10, 10, true, 0.5));
check('sled speed is capped and never negative', L.sledSpeed(L.SLED_MAX, 10, 5, true, 1) === L.SLED_MAX && L.sledSpeed(0.1, 10, 12, false, 1) === 0);
check('skis push downhill only, up to a limit', L.skiPush(10, 9) > 0 && L.skiPush(10, 11) === 0 && L.skiPush(10, 0) <= 7 && L.SKI_MUL > 1.5);
check('snow, ice and packed ice are snowy', L.isSnowy(B.SNOW) && L.isSnowy(B.ICE) && L.isSnowy(B.PACKED_ICE) && !L.isSnowy(B.GRASS));
const pl = { x: 0, y: 20, z: 0, ...L.planeThrow({ x: 0, y: 0.1, z: -1 }), t: 0 };
for (let i = 0; i < 100; i++) L.planeStep(pl, 0.05);
check('a paper plane glides forward and sinks slowly', pl.z < -15 && pl.y < 20 && pl.y > 5 && Math.abs(pl.x) < 0.5);
const k1 = L.kiteTarget(0, 10, 0, 0, 0), k2 = L.kiteTarget(0, 10, 0, 2, 0);
check('the kite hangs high above and sways; wind changes by day', k1.y > 17 && k1.x !== k2.x && L.kiteWind(1) !== L.kiteWind(2));

// ---- dance floors ----
check('dance floors change colour on every beat and always stay dance floors', (() => { let id = B.DANCE_RED; for (let beat = 0; beat < 12; beat++) { const n = L.danceNext(id, beat); if (!L.isDanceId(n) || n === id) return false; id = n; } return true; })() && L.danceNext(B.STONE, 1) === B.STONE);

// ---- saves ----
check('bests: only good numbers', JSON.stringify(L.cleanBests({ football: 3.4, golf: -1, junk: 5, plane: 'x', dive: 1e12, obstacle: 12000 })) === JSON.stringify({ football: 3, obstacle: 12000 }) && JSON.stringify(L.cleanBests(null)) === '{}');
const cl = L.cleanArenas([{ t: 'golf', x: 1.2, y: 20, z: -5, f: 5 }, { t: 'nope', x: 0, y: 0, z: 0, f: 0 }, null, { t: 'ski', x: 'a', y: 1, z: 1, f: 1 }, { t: 'rink', x: 5, y: 999, z: 1, f: 1 }]);
check('arenas: unknown, broken and out of range ones are dropped, facing is wrapped', cl.length === 1 && cl[0].t === 'golf' && cl[0].f === 1 && cl[0].x === 1);
check('arenas: at most 24', L.cleanArenas(Array.from({ length: 40 }, (_, i) => ({ t: 'tennis', x: i, y: 20, z: i, f: 0 }))).length === 24);

// ---- modes, keys ----
check('10 K9 modes with names, descriptions and trophies', M.K9_MODES.length === 10 && M.K9_MODES.every(m => m.id.startsWith('k9') && m.name && m.desc.length > 20 && m.trophy) && M.K9_TROPHIES.length === 10);
check('multiplayer create screen knows every K9 mode', M.K9_MODE_IDS.every(id => MP.PLAYS.includes(id)));
check('the cycle key is bound in both presets with no clash', KM.ACTIONS.some(a => a.id === 'k9cycle') && Object.keys(KM.conflicts(KM.presetMap('Mythcraft'))).length === 0 && Object.keys(KM.conflicts(KM.presetMap('Minecraft'))).length === 0);
check('fish and treasure points', L.fishPoints(true) === 1 && L.fishPoints(false) === 3);

// ---- the game file loads and its modes are made (needs the browser parts: skipped when they are not there) ----
let game = null;
try { game = await import('../k9game.js'); } catch (e) { console.log('(k9game.js needs the browser: mode tests skipped)', String(e.message).slice(0, 80)); }
if (game) {
  check('K9 game exports what main.js and modes.js use', ['init', 'update', 'use', 'useBlock', 'cycle', 'rideUpdate', 'walkMul', 'fished', 'exportState', 'importState', 'reset', 'remote', 'create'].every(n => typeof game[n] === 'function'));
  game.importState({ arenas: [{ t: 'tennis', x: 10, y: 20, z: 10, f: 2 }, { t: 'bad', x: 1, y: 1, z: 1, f: 1 }], bests: { plane: 33 }, sport: 'golf', arena: 'ski' });
  check('state round trip', JSON.stringify(game.exportState()) === JSON.stringify({ arenas: [{ t: 'tennis', x: 10, y: 20, z: 10, f: 2 }], bests: { plane: 33 }, sport: 'golf', arena: 'ski' }));
  game.importState(null);
  check('state from nothing is empty', game.arenaCount() === 0 && game.exportState().arenas.length === 0);
}

console.log(failed ? `\n${failed} FAILED` : '\nall K9 tests passed');
process.exit(failed ? 1 : 0);
