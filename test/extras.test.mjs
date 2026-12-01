// Fun extras tests (Node only): ids, recipes, skins, seasons, eggs, rides, mini-games, Mars, tunes, treehouse.
// world.js imports Three.js, so point THREE_MODULE at a local three.module.js (version 0.160.0).
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('extras tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS } = await import('../blocks.js');
const { I, itemName } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const X = await import('../extras.js');
const BP = await import('../blueprint.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- ids and recipes ----
check('extras block ids are consecutive from 224', B.ARCADE === 224 && B.MARS_ROCK === 231 && BLOCKS[B.COASTER_TRACK].name === 'Coaster Track');
check('extras item ids are consecutive from 1160', I.COASTER_CART === 1160 && I.TREEHOUSE_KIT === 1166 && itemName(I.ROCKET_SHIP) === 'Rocket Ship');
check('coaster track can be aimed at, not walked on', BLOCKS[B.COASTER_TRACK].solid === false && BLOCKS[B.COASTER_TRACK].target === true);
const P = B.PLANKS, S = I.STICK, G = B.GLASS, N = I.IRON_INGOT;
const grid = rows => rows.flatMap(r => r.map(c => c || 0));
const out = (rows, screen = 'crafting') => { const r = findRecipe(grid(rows), 3, screen); return r && r.out[0]; };
check('arcade recipe', out([[G, G, G], [P, I.REDSTONE, P], [P, P, P]]) === B.ARCADE);
check('trampoline recipe', out([[B.WOOL, B.WOOL, B.WOOL], [N, 0, N], [0, 0, 0]]) === B.TRAMPOLINE);
check('water slide recipe', out([[G, G, G], [P, P, P], [0, 0, 0]]) === B.WATER_SLIDE);
check('coaster track recipe', out([[I.GOLD_INGOT, 0, I.GOLD_INGOT], [I.GOLD_INGOT, S, I.GOLD_INGOT], [I.GOLD_INGOT, 0, I.GOLD_INGOT]]) === B.COASTER_TRACK);
check('go-kart recipe', out([[P, P, P], [N, I.REDSTONE, N], [0, 0, 0]]) === I.GO_KART);
check('balloon recipe', out([[B.WOOL, B.WOOL, B.WOOL], [B.WOOL, B.WOOL, B.WOOL], [0, P, 0]]) === I.HOT_AIR_BALLOON);
check('submarine recipe', out([[0, G, 0], [N, N, N], [N, N, N]]) === I.SUBMARINE);
check('rocket recipe', out([[0, N, 0], [N, I.DIAMOND, N], [N, I.FIREWORK_ROCKET, N]]) === I.ROCKET_SHIP);
check('treehouse kit recipe', out([[B.LEAVES, B.LEAVES, B.LEAVES], [P, P, P], [0, S, 0]]) === I.TREEHOUSE_KIT);
check('old recipes still work', out([[P, P, P], [0, S, 0], [0, S, 0]]) === I.WOOD_PICKAXE && out([[N, 0, N], [N, S, N], [N, 0, N]]) === B.RAIL_NS);

// ---- day length ----
check('day length: 4 minutes is the normal 240 s, with limits', X.dayLengthSeconds(4) === 240 && X.dayLengthSeconds(0) === 240 && X.dayLengthSeconds(1) === 60 && X.dayLengthSeconds(99) === 1200);

// ---- skins ----
{
  const s = X.cleanSkin({ skin: 'FFAA00', hair: 'nope', shirt: '112233', pants: '445566', sp: 3, cape: 'ff0000', cp: 9 });
  check('cleanSkin fixes bad values', s.hair === X.DEFAULT_SKIN.hair && s.cp === 0 && s.skin === 'ffaa00' && s.sp === 3);
  const str = X.encodeSkin(s);
  check('skin string is short (33 characters)', str.length === 33);
  const back = X.decodeSkin(str);
  check('skin round trip', JSON.stringify(back) === JSON.stringify(s));
  check('no cape round trip', X.decodeSkin(X.encodeSkin(X.DEFAULT_SKIN)).cape === '');
  check('bad skin strings are refused', X.decodeSkin('hello') === null && X.decodeSkin(null) === null && X.decodeSkin('z'.repeat(33)) === null);
  const look = X.skinLook(s);
  check('skin look has numbers for playermodel', look.shirt === 0x112233 && look.cape === 0xff0000 && look.shirtPattern === 3);
}

// ---- seasons ----
{
  const seq = [0, 6, 12, 18, 24].map(d => X.seasonOf(d).name);
  check('seasons cycle every 6 days: spring summer autumn winter spring', seq.join() === 'spring,summer,autumn,winter,spring');
  check('season is the same for the same day', X.seasonOf(14).name === X.seasonOf(14).name && X.seasonOf(7.9).idx === 1);
  check('summer leaves the tint alone, autumn and winter change it', X.seasonTint('summer', 0x6aaa45, false) === 0x6aaa45 && X.seasonTint('autumn', 0x6aaa45, true) !== 0x6aaa45 && X.seasonTint('winter', 0x6aaa45, false) > 0xc0c0c0);
  check('winter event is December', X.isWinterEvent(new Date(2026, 11, 5)) && !X.isWinterEvent(new Date(2026, 5, 5)));
}

// ---- presents and eggs ----
{
  let n = 0, same = true;
  for (let cx = -10; cx < 10; cx++) for (let cz = -10; cz < 10; cz++) {
    const a = X.presentIn(5, 2026, cx, cz), b = X.presentIn(5, 2026, cx, cz);
    if (JSON.stringify(a) !== JSON.stringify(b)) same = false;
    if (a) { n++; if (a.lx < 1 || a.lx > 14 || a.lz < 1 || a.lz > 14) same = false; }
  }
  check('presents: about 1 chunk in 5, always the same, inside the chunk', same && n > 40 && n < 130, `(${n} of 400)`);
  const e1 = X.eggSpots(123), e2 = X.eggSpots(123), e3 = X.eggSpots(124);
  check('10 eggs per seed, the same every time', e1.length === 10 && JSON.stringify(e1) === JSON.stringify(e2) && JSON.stringify(e1) !== JSON.stringify(e3));
  check('eggs are 20 to 290 blocks from spawn and all different', e1.every(e => Math.hypot(e.x, e.z) >= 20 && Math.hypot(e.x, e.z) <= 290) && new Set(e1.map(e => `${e.x},${e.z}`)).size === 10);
  const nx = X.nearestEgg(123, [0, 1, 2], 0, 0);
  check('nearest egg skips found ones and says a direction', nx && ![0, 1, 2].includes(nx.i) && typeof nx.dir === 'string');
  check('no nearest egg when all are found', X.nearestEgg(123, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 0, 0) === null);
  check('present loot is stable', JSON.stringify(X.presentLoot(5, 1, 2)) === JSON.stringify(X.presentLoot(5, 1, 2)));
}

// ---- trampolines, slides, coaster, zip line ----
{
  check('trampoline: soft landing gives nothing, a fall bounces, always capped', X.bounceVelocity(-1) === 0 && X.bounceVelocity(-12) > 11 && X.bounceVelocity(-60, true) <= 23);
  // a slide staircase going east and down: cells (0,5), (1,4), (2,3), then flat (3,3)
  const cells = new Set(['0,5,0', '1,4,0', '2,3,0', '3,3,0']);
  const isSlide = (x, y, z) => cells.has(`${x},${y},${z}`);
  check('slide: pushes down the steps', JSON.stringify(X.slideDir(isSlide, 0, 5, 0, 0, 0)) === '[1,0]' && JSON.stringify(X.slideDir(isSlide, 1, 4, 0, 2, 0)) === '[1,0]');
  check('slide: flat bit carries on, end of slide gives nothing', JSON.stringify(X.slideDir(isSlide, 2, 3, 0, 3, 0)) === '[1,0]' && X.slideDir(isSlide, 3, 3, 0, 3, 0) === null);
  // coaster: up a hill and down, with a turn at the end
  const track = new Set(['0,1,0', '1,1,0', '2,2,0', '3,3,0', '4,3,0', '5,2,0', '6,1,0', '6,1,1']);
  const isTrack = (x, y, z) => track.has(`${x},${y},${z}`);
  let cur = { x: 0, y: 1, z: 0, dir: X.startDir(isTrack, 0, 1, 0, 1, 0) }, steps = 0, up = 0, down = 0;
  check('coaster starts the right way', JSON.stringify(cur.dir) === '[1,0]');
  for (let n = X.nextTrack(isTrack, cur.x, cur.y, cur.z, cur.dir); n && steps < 20; n = X.nextTrack(isTrack, cur.x, cur.y, cur.z, cur.dir)) {
    if (n.y > cur.y) up++; if (n.y < cur.y) down++;
    cur = n; steps++;
  }
  check('coaster follows ups, downs and a turn to the end', steps === 7 && up === 2 && down === 2 && cur.x === 6 && cur.z === 1, `(${steps} steps)`);
  check('coaster speed: gravity downhill, chain lift uphill, never stops', X.coasterSpeed(5, -1, 1) > 5 && X.coasterSpeed(12, 1, 1) < 12 && X.coasterSpeed(1, 1, 5) >= 3.5 && X.coasterSpeed(16, -1, 5) === 16);
  const posts = new Set(['0,10,0', '12,6,0']);
  const t = X.zipTarget((x, y, z) => posts.has(`${x},${y},${z}`), 0, 10, 0, [1, 0]);
  check('zip line finds the post along a row', t && t.x === 12 && t.y === 6 && t.len === 12 && X.zipTarget((x, y, z) => posts.has(`${x},${y},${z}`), 0, 10, 0, [0, 1]) === null);
  check('zip rope sags in the middle', X.zipHeight(10, 6, 0.5, 12) < 8 && X.zipHeight(10, 6, 0, 12) === 10 && X.zipHeight(10, 6, 1, 12) < 6.0001);
  const flat = (x, y) => y <= 4, step = (x, y) => y <= 4 || (x === 6 && y === 5), wall = (x, y) => y <= 4 || (x === 5 && y <= 6), pit = (x, y) => y <= 3;
  check('kart ground: flat, one-block step up, two-block wall stops it, a drop', X.groundStep(flat, 0, 5, 0) === 5 && X.groundStep(step, 6, 5, 0) === 6 && X.groundStep(wall, 5, 5, 0) === null && X.groundStep(pit, 0, 5, 0) === 4);
}

// ---- fireworks ----
{
  check('launcher settings are cleaned', JSON.stringify(X.cleanLauncher({ c: 99, delay: -4, h: 'x', shape: 1 })) === JSON.stringify({ c: 7, delay: 0, h: 14, shape: 1 }));
  for (let s = 0; s < 3; s++) {
    const d = X.burstDirs(s);
    check(`burst shape ${X.FIREWORK_SHAPES[s]} has 28 unit-ish directions`, d.length === 28 && d.every(v => Math.hypot(...v) > 0.7 && Math.hypot(...v) < 1.3));
  }
}

// ---- Mars and the rocket ----
{
  check('planets: Earth to Moon to Mars to Earth', X.nextPlanet('overworld') === 'moon' && X.nextPlanet('moon') === 'mars' && X.nextPlanet('mars') === 'overworld');
  check('gravity: Moon 0.3, Mars 0.38, Earth 1', X.planetGravity('moon') === 0.3 && X.planetGravity('mars') === 0.38 && X.planetGravity('overworld') === 1 && X.planetGravity('nether') === 1);
  let ok = true;
  for (let x = -100; x < 100; x += 7) for (let z = -100; z < 100; z += 7) { const h = X.marsHeight(9, x, z); if (h < 6 || h > 40 || h !== X.marsHeight(9, x, z)) ok = false; }
  check('Mars heights are 6 to 40 and the same each time', ok);
  check('another seed, another Mars', X.marsHeight(9, 50, 50) !== X.marsHeight(10, 50, 50) || X.marsHeight(9, 80, 20) !== X.marsHeight(10, 80, 20));
  W.generateWorld(7);
  check('there is a Mars dimension', W.DIMENSIONS.includes('mars') && W.setDimension('mars') && W.dimension() === 'mars');
  let dust = 0, rock = 0, bed = 0, grass = 0;
  for (let x = 0; x < 32; x++) for (let z = 0; z < 32; z++) for (let y = 0; y < W.H; y++) {
    const id = W.getBlock(x, y, z);
    if (id === B.MARS_DUST) dust++; else if (id === B.MARS_ROCK) rock++; else if (id === B.BEDROCK) bed++; else if (id === B.GRASS) grass++;
  }
  check('Mars is red dust and rock on bedrock, no grass', dust > 500 && rock > 500 && bed === 1024 && grass === 0, `(dust ${dust}, rock ${rock})`);
  W.setDimension('overworld');
}

// ---- arcade ----
{
  const st = X.snakeNew(() => 0);
  const first = st.food.slice();
  check('snake starts alive with food on the board', !st.dead && st.snake.length === 3 && st.food && st.food[0] >= 0);
  st.food = [st.snake[0][0] + 1, st.snake[0][1]];
  X.snakeStep(st, () => 0.5);
  check('snake eats and grows', st.score === 1 && st.snake.length === 4 && !st.dead);
  X.snakeTurn(st, -1, 0);                                    // straight back is not allowed
  check('snake cannot turn straight back', st.next[0] === 1);
  for (let i = 0; i < 30 && !st.dead; i++) X.snakeStep(st, () => 0.5);
  check('snake dies on the wall', st.dead);
  const b = X.breakoutNew();
  check('breakout has 32 bricks', b.bricks.length === 32 && b.lives === 3);
  b.bx = 14; b.by = b.bricks[0].y + 3; b.vx = 0; b.vy = -10;
  X.breakoutStep(b, 0.01, 0);
  check('breakout: the ball breaks a brick and bounces', b.score === 1 && b.vy > 0);
  const b2 = X.breakoutNew();
  b2.bx = 5; b2.by = 130; b2.vy = 10;
  X.breakoutStep(b2, 0.01, 0);
  check('breakout: missing the ball costs a life', b2.lives === 2 && b2.by < 110);
  check('arcade coins are capped at 10', X.arcadeCoins('snake', { score: 100 }) === 10 && X.arcadeCoins('snake', { score: 5 }) === 2 && X.arcadeCoins('breakout', { score: 32, won: true }) === 10 && X.arcadeCoins('breakout', { score: 2 }) === 0);
}

// ---- tunes ----
{
  for (let i = 0; i < X.TUNES.length; i++) {
    const t = X.tuneNotes(i), t2 = X.tuneNotes(i);
    const midis = t.melody.map(n => n[1]);
    check(`tune ${t.name}: same each time, 64 beats, notes in a singable range`, JSON.stringify(t) === JSON.stringify(t2) && t.beats === 64 && t.melody.length > 20 && Math.min(...midis) >= 40 && Math.max(...midis) <= 100 && t.bass.length === 16);
    check(`tune ${t.name}: notes stay inside the loop`, t.melody.every(n => n[0] >= 0 && n[0] + n[2] <= 64.001));
  }
  check('the four tunes are different', new Set([0, 1, 2, 3].map(i => JSON.stringify(X.tuneNotes(i).melody))).size === 4);
  check('tune choice: day, night, nether, moon', X.tuneFor('overworld', false) === 0 && X.tuneFor('overworld', true) === 1 && X.tuneFor('nether', false) === 3 && X.tuneFor('mars', false) === 1);
  check('midi 69 is 440 Hz', Math.abs(X.midiHz(69) - 440) < 1e-9);
}

// ---- treehouse blueprint ----
{
  const cells = BP.houseCells('treehouse', [0, 0], 0, [0, 1]);
  const keys = new Set(cells.map(c => c.join(',')));
  check('treehouse: no doubled cells, under 300 blocks', keys.size === cells.length && cells.length > 60 && cells.length <= 300, `(${cells.length})`);
  check('treehouse: ladder up the front, floor 3 up, door gap, roof', keys.has('0,0,-1') && keys.has('0,3,-1') && keys.has('0,3,2') && !keys.has('0,4,0') && !keys.has('0,5,0') && keys.has('0,8,2'));
  check('House Blueprint designs are unchanged', BP.DESIGN_COUNT === 3);
}

console.log(failed ? `${failed} FAILED` : 'all extras tests passed');
process.exit(failed ? 1 : 0);
