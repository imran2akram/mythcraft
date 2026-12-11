// Block Lab mod runner tests (Node only). Skips itself unless THREE_MODULE is set (the whitelist comes from the game's registries):
//   THREE_MODULE=/path/to/three.module.js node test/modrun.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('modrun tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); } };

const R = await import('../modrun.js');
const { modNames } = await import('../commands.js');
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const enc = o => 'MC1:' + Buffer.from(JSON.stringify(o)).toString('base64url');
const mod = (...t) => enc({ v: 1, t });
const start = (...a) => ({ on: 'start', a });

// a fake game
function fakeHost(over = {}) {
  const log = [];
  const names = R.makeWhitelist(modNames());
  const h = {
    log,
    whitelist: () => names,
    origin: () => ({ x: 10, y: 5, z: -4 }),
    inBounds: (x, y, z) => y >= 0 && y < 48,
    setBlock: (n, x, y, z) => { log.push(['block', n, x, y, z]); return true; },
    give: (n, c) => log.push(['give', n, c]),
    summon: n => log.push(['summon', n]),
    setTime: t => log.push(['time', t]),
    chat: t => log.push(['chat', t]),
    tp: (x, y, z) => log.push(['tp', x, y, z]),
    setGravity: on => log.push(['gravity', on]),
    jump: p => log.push(['jump', p]),
    move: (n, d) => log.push(['move', n, d]),
    ...over,
  };
  return h;
}
const of = (h, k) => h.log.filter(e => e[0] === k);

// whitelists come from the game's registries
const wl = R.makeWhitelist(modNames());
check('whitelist has stone, diamond, zombie', wl.blocks.includes('stone') && wl.items.includes('diamond') && wl.mobs.includes('zombie'), `${wl.blocks.length}/${wl.items.length}/${wl.mobs.length}`);
check('items include blocks', wl.blocks.every(b => wl.items.includes(b)));
check('whitelist names are clean', [...wl.blocks, ...wl.items, ...wl.mobs].every(n => /^[a-z][a-z0-9_]{0,39}$/.test(n)));
{
  const h = fakeHost(), m = R.createModManager(h);
  const bad = m.start(mod(start({ do: 'placeBlock', name: 'not_a_block', x: 0, y: 0, z: 0 })));
  check('unknown block rejected', !bad.ok && !m.running());
  check('unknown item rejected', !m.start(mod(start({ do: 'giveItem', name: 'nope', n: 1 }))).ok);
  check('unknown mob rejected', !m.start(mod(start({ do: 'spawnMob', name: 'nope' }))).ok);
  check('garbage code rejected', !m.start('hello').ok && !m.start('MC1:!!!').ok);
}

// mapping and relative coordinates
{
  const h = fakeHost(), m = R.createModManager(h);
  const r = m.start(mod(start(
    { do: 'placeBlock', name: 'stone', x: 0, y: 2, z: 3 },
    { do: 'giveItem', name: 'diamond', n: 5 },
    { do: 'spawnMob', name: 'zombie' },
    { do: 'setTime', time: 'night' },
    { do: 'chat', text: 'hi' },
    { do: 'teleport', x: 1, y: 2, z: 3 },
    { do: 'setGravity', on: false },
    { do: 'jump', power: 5 },
    { do: 'movePlayer', n: 2, dir: 'left' },
  )));
  check('mod starts', r.ok && r.actions === 9 && m.running());
  check('placeBlock is relative to the start spot', JSON.stringify(of(h, 'block')[0]) === JSON.stringify(['block', 'stone', 10, 7, -1]));
  check('giveItem', JSON.stringify(of(h, 'give')[0]) === JSON.stringify(['give', 'diamond', 5]));
  check('spawnMob', of(h, 'summon')[0][1] === 'zombie');
  check('setTime', of(h, 'time')[0][1] === 'night');
  check('chat', of(h, 'chat')[0][1] === 'hi');
  check('teleport is relative to the start spot', JSON.stringify(of(h, 'tp')[0]) === JSON.stringify(['tp', 11.5, 7, -0.5]));
  check('setGravity / jump / movePlayer', of(h, 'gravity')[0][1] === false && of(h, 'jump')[0][1] === 5 && of(h, 'move')[0][1] === 2 && of(h, 'move')[0][2] === 'left');
  m.stop();
  check('stop puts gravity back on', of(h, 'gravity').pop()[1] === true && !m.running());
}

// bounds and clamps
{
  const h = fakeHost(), m = R.createModManager(h);
  m.start(mod(start(
    { do: 'placeBlock', name: 'stone', x: 0, y: -100, z: 0 },      // below the world
    { do: 'placeBlock', name: 'stone', x: 0, y: 100, z: 0 },       // above the world
    { do: 'placeBlock', name: 'stone', x: 0, y: -4, z: 0 },        // y = 1: fine
    { do: 'placeBlock', name: 'stone', x: 10000, y: 0, z: 0 },     // far but allowed
    { do: 'teleport', x: 9000, y: 300, z: -9000 },
  )));
  check('blocks outside the height are skipped', of(h, 'block').length === 2 && of(h, 'block')[0][3] === 1);
  const tp = of(h, 'tp')[0];
  check('teleport is clamped', tp[1] === 510.5 && tp[2] === 47 && tp[3] === -503.5, JSON.stringify(tp));
}
{
  const h = fakeHost({ origin: () => ({ x: 29999, y: 5, z: 0 }) }), m = R.createModManager(h);
  m.start(mod(start({ do: 'placeBlock', name: 'stone', x: 5, y: 0, z: 0 })));
  check('placeBlock beyond the world edge is skipped', of(h, 'block').length === 0);
}

// caps: 64 items, 50 actions a second, 2000 blocks a run
{
  const h = fakeHost(), m = R.createModManager(h);
  m.start(mod(start({ do: 'giveItem', name: 'diamond', n: 64 })));
  check('giveItem count is at most 64', of(h, 'give')[0][2] <= 64);
}
{
  const h = fakeHost(), m = R.createModManager(h);
  const acts = Array.from({ length: 120 }, (_, i) => ({ do: 'placeBlock', name: 'stone', x: i, y: 0, z: 0 }));
  m.start(mod(start(...acts)));
  check('at most 50 actions in the first second', of(h, 'block').length === 50, String(of(h, 'block').length));
  check('player is told once', of(h, 'chat').length === 1 && m.stats().dropped === 70);
  m.tick(1);
  const n = of(h, 'block').length;
  check('nothing queued: dropped actions are not replayed', n === 50);
}
{
  const h = fakeHost(), m = R.createModManager(h);
  m.start(mod({ on: 'every', secs: 1, a: Array.from({ length: 50 }, (_, i) => ({ do: 'placeBlock', name: 'dirt', x: i, y: 0, z: 0 })) }));
  for (let i = 0; i < 100; i++) m.tick(1);                       // 100 seconds, 50 blocks a second
  check('2000 blocks per run cap', of(h, 'block').length === 2000 && m.stats().placed === 2000, String(of(h, 'block').length));
  m.start(mod(start({ do: 'placeBlock', name: 'dirt', x: 0, y: 0, z: 0 })));
  check('a new run starts a fresh cap', of(h, 'block').length === 2001);
}
{
  const h = fakeHost(), m = R.createModManager(h);
  m.start(mod({ on: 'every', secs: 1, a: [{ do: 'giveItem', name: 'diamond', n: 1 }] }));
  for (let i = 0; i < 10; i++) m.tick(1);
  check('every trigger runs on tick', of(h, 'give').length === 10);
}

// one mod at a time, keys, stop
{
  const h = fakeHost(), m = R.createModManager(h);
  m.start(mod({ on: 'key', key: 'e', a: [{ do: 'chat', text: 'one' }] }));
  m.start(mod({ on: 'key', key: 'e', a: [{ do: 'chat', text: 'two' }] }));
  m.onKey('KeyE');
  check('only the newest mod runs', of(h, 'chat').length === 1 && of(h, 'chat')[0][1] === 'two');
  m.onKey('KeyQ');
  check('other keys do nothing', of(h, 'chat').length === 1);
  check('key names', R.keyName('KeyA') === 'a' && R.keyName('Digit3') === '3' && R.keyName('Space') === 'space' && R.keyName('ArrowUp') === 'up' && R.keyName('Escape') === '');
  m.stop();
  m.onKey('KeyE'); m.tick(1);
  check('stopped mod ignores keys and ticks', of(h, 'chat').length === 1 && !m.stop());
}

// Block Lab test launch: temporary world, never saved
check('no hash: normal page', R.testLaunchCode('', { getItem: () => 'MC1:x' }) === '' && R.testLaunchCode('#other', { getItem: () => 'MC1:x' }) === '');
check('#blocklab with a code', R.testLaunchCode('#blocklab', { getItem: k => (k === 'mythcraft.blocklabMod' ? 'MC1:abc' : null) }) === 'MC1:abc');
check('#blocklab without a code', R.testLaunchCode('#blocklab', { getItem: () => null }) === '');
check('storage that throws is fine', R.testLaunchCode('#blocklab', { getItem: () => { throw new Error('no'); } }) === '');
const meta = R.testWorldMeta(1);
check('test world: creative flat "Block Lab Test", cheats on', meta.name === 'Block Lab Test' && meta.mode === 'creative' && meta.type === 'flat' && meta.cheats && !meta.multiplayer);
check('test world is temporary', R.isTempWorld(meta) && !R.isTempWorld({ id: 'w1' }) && !R.isTempWorld(null));
{
  // the real save path: saves.js writes only when the world is not temporary
  const { saveWorldMeta, saveWorldData, listWorlds } = await import('../saves.js');
  const guarded = w => { if (!w || R.isTempWorld(w)) return false; return saveWorldMeta(w) && saveWorldData(w.id, { v: 2 }); };
  check('temp world: no save writes', guarded(meta) === false && store.size === 0 && listWorlds().length === 0);
  check('normal world still saves', guarded({ id: 'w1', name: 'A', lastPlayed: 1 }) === true && listWorlds().length === 1);
}
{
  const Shop = await import('../shop.js');
  Shop.saveState(R.TEST_WORLD_ID, { ...Shop.newState(), coins: 9 });
  check('temp world: shop/coins state not written', ![...store.keys()].some(k => k.includes(R.TEST_WORLD_ID)));
  Shop.saveState('w1', { ...Shop.newState(), coins: 9 });
  check('normal world coins still saved', store.has('blockRealms.modes.w1'));
}
const main = (await import('node:fs')).readFileSync(new URL('../main.js', import.meta.url), 'utf8');
check('main.js saveWorld has the temp guard', /function saveWorld\(\) \{\s*if \([^\n]*ModRun\.isTempWorld\(world\)\) return;/.test(main));

// messages from the parent
const msg = (origin, data) => R.parseParentMessage({ origin, data }, 'http://a');
check('message: same origin mod', JSON.stringify(msg('http://a', { type: 'blocklab-mod', code: 'MC1:z' })) === JSON.stringify({ type: 'mod', code: 'MC1:z' }));
check('message: stop', msg('http://a', { type: 'blocklab-stop' }).type === 'stop');
check('message: other origin ignored', msg('http://evil', { type: 'blocklab-mod', code: 'MC1:z' }) === null);
check('message: junk ignored', msg('http://a', 'hi') === null && msg('http://a', { type: 'x' }) === null && msg('http://a', { type: 'blocklab-mod', code: 5 }) === null);

// Florence the cow: talks when hit, at most once every 2 s per cow
{
  const F = await import('../florence.js');
  const cow = { key: 'cow' }, other = { key: 'pig' };
  check('Florence talks on the first hit', F.florenceReady(cow, 100) === true);
  check('not again within 2 s', F.florenceReady(cow, 101.9) === false);
  check('again after 2 s', F.florenceReady(cow, 102.0) === true);
  check('cooldown is per cow', F.florenceReady({ key: 'cow' }, 102.1) === true);
  check('only cows', F.florenceReady(other, 0) === false && F.florenceReady(null, 0) === false);
  const { MOBS } = await import('../mobs.js');
  check('a cow is named Florence', MOBS.cow.name === 'Florence');
  // out loud: stubbed speechSynthesis
  const calls = [];
  const env = { speechSynthesis: { cancel: () => calls.push('cancel'), speak: u => calls.push(['speak', u.text, u.pitch, u.rate, u.volume]) },
    SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } } };
  F.setFlorenceVolume(true, 50);
  const hit = (c, now) => { if (F.florenceReady(c, now)) F.speakFlorence(env); };
  const c2 = { key: 'cow' };
  hit(c2, 10); hit(c2, 10.5); hit(c2, 11.9);
  check('speaks once per hit inside the cooldown', calls.filter(x => x[0] === 'speak').length === 1, JSON.stringify(calls));
  check('cancels the old line first, high pitch, normal rate, game volume', calls[0] === 'cancel' && calls[1][1] === 'Moo moo cow is Florence! Yay!' && calls[1][2] === 1.6 && calls[1][3] === 1 && calls[1][4] === 0.5);
  hit(c2, 12.1);
  check('speaks again after 2 s', calls.filter(x => x[0] === 'speak').length === 2);
  calls.length = 0;
  F.setFlorenceVolume(false, 50); F.speakFlorence(env);
  F.setFlorenceVolume(true, 0); F.speakFlorence(env);
  check('not spoken when sound is off or volume is 0', calls.length === 0);
  F.setFlorenceVolume(true, 50);
  check('no speechSynthesis: fails silently', F.speakFlorence({}) === false && F.speakFlorence({ speechSynthesis: {} }) === false);
  check('a throwing speechSynthesis fails silently', F.speakFlorence({ speechSynthesis: { cancel() { throw new Error('x'); } }, SpeechSynthesisUtterance: class {} }) === false);
  check('the saying', F.FLORENCE_SAY === 'Moo moo cow is Florence! Yay! 🐄' && F.FLORENCE_CHAT === '🐄 Florence: Moo moo cow is Florence! Yay!');
}

// sprites: the manager hands the sprite list and each sprite's actions to the game, and ends them on stop
{
  const calls = [];
  const h = fakeHost({ spriteStart: (defs, o) => calls.push(['start', defs.length, defs[0].look.mob, o.fz]), spriteStop: () => calls.push(['stop']), sprite: (i, a) => calls.push(['act', i, a.do, a.n]), facing: () => ({ fx: 0, fz: -1 }) });
  const m = R.createModManager(h);
  const r = m.start(enc({ v: 1, s: [{ name: 'Moo', look: { kind: 'mob', mob: 'cow' } }, { name: 'Zed', look: { kind: 'mob', mob: 'zombie', color: '#00ff00' } }],
    t: [{ on: 'key', key: 'd', sp: 0, a: [{ do: 'spMove', n: 5 }] }, { on: 'key', key: 'd', sp: 1, a: [{ do: 'spMove', n: 9 }] }] }));
  check('sprite mod starts and the game gets both sprites', r.ok && calls[0] && calls[0][1] === 2 && calls[0][2] === 'cow' && calls[0][3] === -1, JSON.stringify(r));
  m.onKey('KeyD'); m.tick(0.05);
  check('each sprite\'s action goes to its own index', JSON.stringify(calls.filter(c => c[0] === 'act')) === JSON.stringify([['act', 0, 'spMove', 5], ['act', 1, 'spMove', 9]]), JSON.stringify(calls));
  m.stop();
  check('stop ends the sprites', calls[calls.length - 1][0] === 'stop');
  // a host without sprite support just ignores them (old games stay working)
  const m2 = R.createModManager(fakeHost());
  check('a host with no sprite support still runs the mod', m2.start(enc({ v: 1, s: [{ name: 'Moo', look: { kind: 'mob', mob: 'cow' } }], t: [{ on: 'start', sp: 0, a: [{ do: 'spShow', on: true }] }] })).ok);
  check('a plain MC1 mod never starts sprites', (() => { const c = []; const mm = R.createModManager(fakeHost({ spriteStart: () => c.push(1) })); mm.start(mod(start({ do: 'chat', text: 'x' }))); return c.length === 0; })());
}

console.log(failed ? `${failed} FAILED` : 'all modrun tests passed');
process.exit(failed ? 1 : 0);
