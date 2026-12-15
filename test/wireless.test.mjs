// Wireless redstone tests (Node only): channel matching, range, the Wireless Remote, old worlds, multiplayer messages, saving.
// world.js imports Three.js, so point THREE_MODULE at a local three.module.js (version 0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/wireless.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('wireless tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`));

const W = await import('../world.js');
const { B } = await import('../blocks.js');
const { I, itemName } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const R = await import('../redstone.js');
const WL = await import('../wireless.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- pure rules ----
check('channels are whole numbers 0-99', WL.parseChannel('0') === 0 && WL.parseChannel(' 42 ') === 42 && WL.parseChannel('99') === 99 && WL.parseChannel('100') === null && WL.parseChannel('-1') === null && WL.parseChannel('abc') === null && WL.parseChannel('') === null && WL.parseChannel('1.5') === null);
check('cleanChannel and cleanRange fall back to 0', WL.cleanChannel(150) === 0 && WL.cleanChannel('x') === 0 && WL.cleanChannel(7) === 7 && WL.cleanRange(5) === 0 && WL.cleanRange(16) === 16 && WL.cleanRange(64) === 64);
check('range cycles 16 -> 64 -> unlimited -> 16 (starting from unlimited: 16)', WL.nextRange(0) === 16 && WL.nextRange(16) === 64 && WL.nextRange(64) === 0);
check('old world default: no block data means channel 0, unlimited', WL.chOf(undefined) === 0 && WL.rngOf(null) === 0 && WL.chOf({}) === 0 && WL.cleanWl(undefined).ch === 0);

const tx = (x, ch, rng = 0, powered = true) => ({ x, y: 0, z: 0, ch, rng, powered });
const rx = (x, ch) => ({ x, y: 0, z: 0, ch });
check('a receiver only turns on from its own channel', JSON.stringify(WL.receiversOn([tx(0, 5)], [rx(1, 5), rx(2, 6), rx(3, 0)])) === '[true,false,false]');
check('an unpowered transmitter does nothing', WL.receiversOn([tx(0, 5, 0, false)], [rx(1, 5)])[0] === false);
check('two transmitters on one channel: either one is enough', WL.receiversOn([tx(0, 1, 0, false), tx(5, 1)], [rx(9, 1)])[0] === true);
check('range 16: 16 blocks away works, 17 does not', WL.receiversOn([tx(0, 0, 16)], [rx(16, 0), rx(17, 0)]).join() === 'true,false');
check('range 64 and unlimited', WL.receiversOn([tx(0, 0, 64)], [rx(64, 0), rx(65, 0)]).join() === 'true,false' && WL.receiversOn([tx(0, 0, 0)], [rx(5000, 0)])[0] === true);
check('range counts height and depth too', !WL.inRange({ x: 0, y: 0, z: 0, rng: 16 }, { x: 10, y: 10, z: 10 }) && WL.inRange({ x: 0, y: 0, z: 0, rng: 16 }, { x: 9, y: 9, z: 9 }));
check('a remote switches every receiver on its channel, ignoring range', WL.receiversOn([tx(0, 3, 16, false)], [rx(500, 3), rx(1, 4)], new Set([3])).join() === 'true,false');

// ---- a fake game around makeWireless ----
function fakeGame() {
  const blocks = new Map(), data = new Map(), log = { toasts: [], sent: [], shared: [], prompts: [] };
  const key = (x, y, z) => `${x},${y},${z}`;
  let dim = 'overworld';
  const ctx = {
    getBlock: (x, y, z) => blocks.get(key(x, y, z)) || 0, getData: (x, y, z) => data.get(key(x, y, z)), setData: (x, y, z, d) => data.set(key(x, y, z), d),
    findBlocks: ids => [...blocks].filter(([, id]) => ids.includes(id)).map(([k]) => k.split(',').map(Number)),
    flip: (x, y, z, id) => blocks.set(key(x, y, z), id), share: (x, y, z, id) => log.shared.push([x, y, z, id]),
    toast: (t, s) => log.toasts.push(`${t} ${s}`), prompt: (t, h, i, done) => log.prompts.push({ initial: i, done }),
    sendGame: o => log.sent.push(o), dimension: () => dim, dirty: () => {},
  };
  const w = WL.makeWireless(ctx);
  const put = (x, y, z, id, d) => { blocks.set(key(x, y, z), id); if (d) data.set(key(x, y, z), d); };
  return { w, put, ctx, log, blocks, data, setDim: d => { dim = d; }, kind: (x, y, z) => blocks.get(key(x, y, z)) };
}
{
  const g = fakeGame();
  g.put(0, 0, 0, B.WIRELESS_TX, { ch: 7, rng: 0 }); g.put(1, 0, 0, B.LEVER_ON);
  g.put(10, 0, 0, B.WIRELESS_RX_OFF, { ch: 7, rng: 0 }); g.put(20, 0, 0, B.WIRELESS_RX_OFF, { ch: 8, rng: 0 });
  g.put(30, 0, 0, B.WIRELESS_RX_OFF);                                   // an old receiver: no data
  g.w.update();
  check('game: the receiver on channel 7 lights up, channel 8 and the old channel 0 receiver do not', g.kind(10, 0, 0) === B.WIRELESS_RX_ON && g.kind(20, 0, 0) === B.WIRELESS_RX_OFF && g.kind(30, 0, 0) === B.WIRELESS_RX_OFF);
  g.put(1, 0, 0, 0); g.w.update();
  check('game: lever off, the receiver goes off again', g.kind(10, 0, 0) === B.WIRELESS_RX_OFF);
  // old world: a transmitter and receiver with no data behave like the old single channel
  const o = fakeGame();
  o.put(0, 0, 0, B.WIRELESS_TX); o.put(1, 0, 0, B.LEVER_ON); o.put(300, 0, 0, B.WIRELESS_RX_OFF); o.w.update();
  check('old world: no data = channel 0, any distance', o.kind(300, 0, 0) === B.WIRELESS_RX_ON);
  // range
  const r = fakeGame();
  r.put(0, 0, 0, B.WIRELESS_TX, { ch: 0, rng: 16 }); r.put(1, 0, 0, B.LEVER_ON); r.put(10, 0, 0, B.WIRELESS_RX_OFF); r.put(40, 0, 0, B.WIRELESS_RX_OFF); r.w.update();
  check('game: a 16 block transmitter reaches the near receiver only', r.kind(10, 0, 0) === B.WIRELESS_RX_ON && r.kind(40, 0, 0) === B.WIRELESS_RX_OFF);
  // the remote
  const m = fakeGame();
  m.put(5, 0, 0, B.WIRELESS_RX_OFF, { ch: 0 }); m.put(6, 0, 0, B.WIRELESS_RX_OFF, { ch: 4 });
  m.w.useRemote(false); m.w.update();
  check('remote: right click toggles channel 0 on', m.kind(5, 0, 0) === B.WIRELESS_RX_ON && m.kind(6, 0, 0) === B.WIRELESS_RX_OFF && m.log.sent.length === 1 && m.log.sent[0].k === 'wlr' && m.log.sent[0].on === 1);
  m.w.useRemote(false); m.w.update();
  check('remote: the second right click toggles it off', m.kind(5, 0, 0) === B.WIRELESS_RX_OFF && m.log.sent[1].on === 0);
  m.w.useRemote(true);                                                  // sneak: asks for a channel
  m.log.prompts[0].done('4');
  m.w.useRemote(false); m.w.update();
  check('remote: sneak + right click sets the channel, then it drives that channel', m.w.remoteChannel() === 4 && m.kind(6, 0, 0) === B.WIRELESS_RX_ON && m.kind(5, 0, 0) === B.WIRELESS_RX_OFF);
  m.log.prompts.length = 0; m.w.useRemote(true); m.log.prompts[0].done('abc');
  check('remote: a bad channel is refused', m.w.remoteChannel() === 4 && /0 to 99/.test(m.log.toasts[m.log.toasts.length - 1]));
  // remote is per dimension
  m.setDim('nether'); m.put(5, 0, 0, B.WIRELESS_RX_OFF, { ch: 0 }); m.w.update();
  check('remote: only works in the dimension it was used in', m.kind(6, 0, 0) === B.WIRELESS_RX_OFF);
  // saving
  const saved = JSON.parse(JSON.stringify(m.w.exportState()));
  const n = fakeGame(); n.w.importState(saved);
  check('remote: switched-on channels are saved and come back', n.w.isRemoteOn(4, 'overworld') && !n.w.isRemoteOn(4, 'nether') && JSON.stringify(saved) === '{"overworld":[4]}');
  n.w.importState({ overworld: [200, 'x', 3], '../bad': [1] }); n.w.importState(null);
  check('remote: bad saved state is ignored', !n.w.isRemoteOn(3, 'overworld'));
  // multiplayer
  const a = fakeGame(); a.put(2, 0, 0, B.WIRELESS_RX_OFF, { ch: 9 });
  check('multiplayer: a remote press from another player switches the channel', a.w.onGame({ k: 'wlr', c: 9, on: 1, dm: 'overworld' }) && (a.w.update(), a.kind(2, 0, 0) === B.WIRELESS_RX_ON));
  check('multiplayer: bad messages are ignored', !a.w.onGame({ k: 'wlr', c: 100, on: 1 }) && !a.w.onGame({ k: 'wlr', c: 'x' }) && !a.w.onGame({ k: 'zzz' }) && !a.w.onGame(null));
  // channel setting by right click
  const c = fakeGame(); c.put(0, 0, 0, B.WIRELESS_RX_OFF, { ch: 0 });
  c.w.useBlock({ x: 0, y: 0, z: 0 }, false); c.log.prompts[0].done('12');
  check('right click a receiver asks for the channel and shares it', c.data.get('0,0,0').ch === 12 && c.log.shared.length === 1 && c.log.prompts[0].initial === '0');
  c.put(5, 0, 0, B.WIRELESS_TX);
  c.w.useBlock({ x: 5, y: 0, z: 0 }, true); c.w.useBlock({ x: 5, y: 0, z: 0 }, true);
  check('sneak + right click a transmitter cycles its range (unlimited -> 16 -> 64)', c.data.get('5,0,0').rng === 64 && c.data.get('5,0,0').ch === 0);
  check('look text shows the channel and range', /channel 12/.test(c.w.lookText(0, 0, 0)) && /range 64 blocks/.test(c.w.lookText(5, 0, 0)) && /unlimited/.test(WL.lookText(B.WIRELESS_TX, undefined)) && /\(on\)/.test(WL.lookText(B.WIRELESS_RX_ON, { ch: 3 })));
  check('using something else does nothing', !c.w.useBlock({ x: 99, y: 0, z: 0 }, false) && !c.w.useBlock(null, false));
}

// ---- the item and recipes ----
check('the Wireless Remote item exists', I.WIRELESS_REMOTE === 1298 && itemName(I.WIRELESS_REMOTE) === 'Wireless Remote');
check('remote recipe: iron + redstone + Ender Pearl', (r => r && r.out[0] === I.WIRELESS_REMOTE)(findRecipe([0, I.ENDER_PEARL, 0, I.IRON_INGOT, I.REDSTONE, I.IRON_INGOT, 0, 0, 0], 3, 'crafting')));
check('remote recipe: iron + redstone + Magic Crystal', (r => r && r.out[0] === I.WIRELESS_REMOTE)(findRecipe([0, I.CRYSTAL, 0, I.IRON_INGOT, I.REDSTONE, I.IRON_INGOT, 0, 0, 0], 3, 'crafting')));

// ---- with the real redstone machines: a lit receiver powers its neighbours ----
const Y = 41;
W.generateWorld(1); R.clearAll(); WL.register(R);
for (let x = -5; x < 40; x++) for (let z = -5; z < 40; z++) { for (let y = Y; y < Y + 5; y++) W.setBlock(x, y, z, 0); W.setBlock(x, Y - 1, z, B.STONE); }
const set = (x, y, z, id) => R.hooks.set(x, y, z, id);
set(10, Y, 10, B.WIRELESS_RX_OFF);
check('a new receiver starts with channel 0 data', R.getData(10, Y, 10) && R.getData(10, Y, 10).ch === 0);
R.getData(10, Y, 10).ch = 33;
set(11, Y, 10, B.REDSTONE_WIRE);
set(10, Y, 10, B.WIRELESS_RX_ON);                                       // what the game does when the channel is on
R.tick(0.5);
check('a lit receiver keeps its channel when it flips', R.getData(10, Y, 10).ch === 33);
check('a lit receiver powers the dust next to it', W.getBlock(11, Y, 10) === B.REDSTONE_WIRE_ON);
set(10, Y, 10, B.WIRELESS_RX_OFF); R.tick(0.5);
check('and the dust goes dark when the receiver goes off', W.getBlock(11, Y, 10) === B.REDSTONE_WIRE && R.getData(10, Y, 10).ch === 33);
// a piston next to a lit receiver
set(20, Y, 10, B.PISTON); if (R.getData(20, Y, 10)) R.getData(20, Y, 10).f = 0;
set(22, Y, 10, B.STONE);
set(20, Y + 1, 10, B.WIRELESS_RX_OFF); set(20, Y + 1, 10, B.WIRELESS_RX_ON); R.tick(1);
check('a piston next to a lit receiver gets power', W.getBlock(21, Y, 10) === B.PISTON_HEAD || (R.getData(20, Y, 10) && R.getData(20, Y, 10).ext === true));
// saving: channel and range live in blockData
set(30, Y, 10, B.WIRELESS_TX); R.setData(30, Y, 10, { ch: 61, rng: 16 });
const exported = JSON.parse(JSON.stringify(W.exportBlockData()));
W.importBlockData(exported);
check('channel and range are saved with blockData', R.getData(30, Y, 10).ch === 61 && R.getData(30, Y, 10).rng === 16);

console.log(failed ? `${failed} FAILED` : 'all wireless tests passed');
process.exit(failed ? 1 : 0);
