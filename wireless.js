// Wireless redstone: channels (0-99), transmitter range and the Wireless Remote. The rules are plain functions
// (no drawing, no Three.js) so they can be tested in Node; `makeWireless(ctx)` wires them to the game.
// A transmitter and a receiver keep { ch, rng } in their block data (saved with the world as `blockData`).
// No block data (an old world) means channel 0 and unlimited range, which is how it always worked.
import { B } from './blocks.js';

export const MAX_CHANNEL = 99;
export const RANGES = [0, 16, 64];                 // blocks; 0 = unlimited
export const rangeName = r => (r > 0 ? `${r} blocks` : 'unlimited');
const NEIGH = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const isTx = id => id === B.WIRELESS_TX;
export const isRx = id => id === B.WIRELESS_RX_OFF || id === B.WIRELESS_RX_ON;
export const isWirelessBlock = id => isTx(id) || isRx(id);

// A channel is a whole number 0-99; anything else becomes 0.
export const cleanChannel = v => { const n = Number(v); return Number.isInteger(n) && n >= 0 && n <= MAX_CHANNEL ? n : 0; };
// Text typed in the prompt: the channel, or null when it is not a number 0-99.
export function parseChannel(text) {
  const t = String(text == null ? '' : text).trim();
  return /^\d{1,2}$/.test(t) ? Number(t) : null;
}
export const cleanRange = v => (RANGES.includes(Number(v)) ? Number(v) : 0);
export const nextRange = r => RANGES[(RANGES.indexOf(cleanRange(r)) + 1) % RANGES.length];
export const chOf = d => cleanChannel(d && d.ch);
export const rngOf = d => cleanRange(d && d.rng);
export const cleanWl = d => ({ ch: chOf(d), rng: rngOf(d) });          // block data from another player, checked

// Does a transmitter at `tx` reach a receiver at `rx`?
export function inRange(tx, rx) {
  if (!(tx.rng > 0)) return true;
  const dx = tx.x - rx.x, dy = tx.y - rx.y, dz = tx.z - rx.z;
  return dx * dx + dy * dy + dz * dz <= tx.rng * tx.rng;
}

// txs: [{ x, y, z, ch, rng, powered }], rx: [{ x, y, z, ch }], remote: Set of channels a Remote switched on
// (a remote reaches every receiver on its channel in this dimension). Returns one true/false per receiver.
export function receiversOn(txs, rxs, remote) {
  return rxs.map(r => (remote && remote.has(r.ch)) || txs.some(t => t.powered && t.ch === r.ch && inRange(t, r)));
}

// ---------- the Remote's switched-on channels, per dimension ----------
export const cleanDimName = d => (typeof d === 'string' && /^[a-z]{2,16}$/.test(d) ? d : 'overworld');
export function exportRemote(remote) {
  const out = {};
  for (const [dim, set] of Object.entries(remote)) if (set.size) out[dim] = [...set].sort((a, b) => a - b);
  return out;
}
export function importRemote(obj) {
  const out = {};
  if (obj && typeof obj === 'object') for (const [dim, list] of Object.entries(obj)) {
    if (Array.isArray(list)) out[cleanDimName(dim)] = new Set(list.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= MAX_CHANNEL));
  }
  return out;
}
// A remote press from another player: { k: 'wlr', c: channel, on: 0|1, dm: dimension }, or null if it is not valid.
export function cleanRemoteMsg(d) {
  if (!d || d.k !== 'wlr' || !Number.isInteger(d.c) || d.c < 0 || d.c > MAX_CHANNEL) return null;
  return { ch: d.c, on: d.on === 1 || d.on === true, dim: cleanDimName(d.dm) };
}

// The text under the crosshair for a wireless block.
export function lookText(id, d) {
  if (isTx(id)) return `Wireless Transmitter, channel ${chOf(d)}, range ${rangeName(rngOf(d))}`;
  if (isRx(id)) return `Wireless Receiver, channel ${chOf(d)}${id === B.WIRELESS_RX_ON ? ' (on)' : ''}`;
  return '';
}

// Tell redstone.js that the receivers flip on and off but keep their data, and what a new one starts with.
export function register(R) {
  R.flipFamily.set(B.WIRELESS_RX_OFF, B.WIRELESS_RX_OFF);
  R.flipFamily.set(B.WIRELESS_RX_ON, B.WIRELESS_RX_OFF);
  for (const id of [B.WIRELESS_TX, B.WIRELESS_RX_OFF, B.WIRELESS_RX_ON]) R.extraDefaults.set(id, () => ({ ch: 0, rng: 0 }));
}

// ---------- the game side ----------
// ctx: getBlock, getData, setData, findBlocks(ids), flip(x, y, z, id) (change a receiver here only: every player works it out),
// share(x, y, z, id) (send a block's details to other players), toast, prompt(title, hint, initial, done), sendGame, dimension, dirty()
export function makeWireless(ctx) {
  let remote = {};                                   // dimension -> Set of channels switched on by a Remote
  let lastRemote = -1;                               // the channel the Remote used most recently, for the toast

  const setOf = dim => remote[dim] || (remote[dim] = new Set());
  const scan = () => {
    const txs = [], rxs = [];
    for (const [x, y, z] of ctx.findBlocks([B.WIRELESS_TX])) {
      const d = ctx.getData(x, y, z);
      let powered = false;
      for (const [dx, dy, dz] of NEIGH) {
        const n = ctx.getBlock(x + dx, y + dy, z + dz);
        if (n === B.LEVER_ON || n === B.BUTTON_ON || n === B.REDSTONE_BLOCK) powered = true;
      }
      txs.push({ x, y, z, ch: chOf(d), rng: rngOf(d), powered });
    }
    for (const [x, y, z] of ctx.findBlocks([B.WIRELESS_RX_OFF, B.WIRELESS_RX_ON])) rxs.push({ x, y, z, ch: chOf(ctx.getData(x, y, z)) });
    return { txs, rxs };
  };
  // Switch every receiver to match its channel. Returns true when something changed.
  function update() {
    const { txs, rxs } = scan();
    const on = receiversOn(txs, rxs, remote[ctx.dimension()]);
    let changed = false;
    rxs.forEach((r, i) => {
      const want = on[i] ? B.WIRELESS_RX_ON : B.WIRELESS_RX_OFF;
      if (ctx.getBlock(r.x, r.y, r.z) !== want) { ctx.flip(r.x, r.y, r.z, want); changed = true; }
    });
    return changed;
  }

  function setChannel(x, y, z, ch) {
    const id = ctx.getBlock(x, y, z);
    if (!isWirelessBlock(id)) return;
    ctx.setData(x, y, z, { ...cleanWl(ctx.getData(x, y, z)), ch });
    ctx.share(x, y, z, id);
    ctx.dirty();
  }
  function cycleRange(x, y, z) {
    const id = ctx.getBlock(x, y, z);
    if (!isTx(id)) return;
    const d = cleanWl(ctx.getData(x, y, z));
    d.rng = nextRange(d.rng);
    ctx.setData(x, y, z, d);
    ctx.share(x, y, z, id);
    ctx.dirty();
    ctx.toast('📡 Range', `This transmitter reaches ${rangeName(d.rng)}.`);
  }
  function askChannel(x, y, z, initial, title) {
    ctx.prompt(title || '📡 Channel', 'Pick a channel number from 0 to 99. A receiver only listens to transmitters (and Remotes) on its own channel.', String(initial), text => {
      const ch = parseChannel(text);
      if (ch === null) { ctx.toast('📡 Channel', 'Type a number from 0 to 99.'); return; }
      if (x !== undefined) { setChannel(x, y, z, ch); ctx.toast('📡 Channel set', `Channel ${ch}.`); }
      else setRemoteChannel(ch);
    });
  }

  // Right click on a transmitter or receiver: ask for its channel (sneak: change a transmitter's range).
  function useBlock(hit, sneaking) {
    if (!hit) return false;
    const id = ctx.getBlock(hit.x, hit.y, hit.z);
    if (!isWirelessBlock(id)) return false;
    if (sneaking && isTx(id)) { cycleRange(hit.x, hit.y, hit.z); return true; }
    askChannel(hit.x, hit.y, hit.z, chOf(ctx.getData(hit.x, hit.y, hit.z)));
    return true;
  }

  // The Wireless Remote keeps its channel for this visit; right click toggles it, sneak + right click asks for a new channel.
  let remoteChannel = 0;
  const setRemoteChannel = ch => { remoteChannel = ch; ctx.toast('📡 Remote', `The Remote now uses channel ${ch}.`); };
  function press(ch, dim, on) {
    const set = setOf(dim);
    if (on === undefined) on = !set.has(ch);
    if (on) set.add(ch); else set.delete(ch);
    ctx.dirty();
    return on;
  }
  function useRemote(sneaking) {
    if (sneaking) { askChannel(undefined, 0, 0, remoteChannel, '📡 Remote channel'); return true; }
    const dim = ctx.dimension();
    const on = press(remoteChannel, dim);
    lastRemote = remoteChannel;
    ctx.sendGame({ k: 'wlr', c: remoteChannel, on: on ? 1 : 0, dm: dim });
    ctx.toast('📡 Remote', `Channel ${remoteChannel} is ${on ? 'ON' : 'off'}.`);
    return true;
  }
  // Another player's remote press.
  function onGame(d) {
    const m = cleanRemoteMsg(d);
    if (!m) return false;
    press(m.ch, m.dim, m.on);
    return true;
  }
  return {
    update, useBlock, useRemote, onGame, setChannel, cycleRange,
    lookText: (x, y, z) => lookText(ctx.getBlock(x, y, z), ctx.getData(x, y, z)),
    remoteChannel: () => remoteChannel, lastRemote: () => lastRemote,
    exportState: () => exportRemote(remote),
    importState: obj => { remote = importRemote(obj); },
    reset: () => { remote = {}; },
    isRemoteOn: (ch, dim) => !!(remote[dim || ctx.dimension()] && remote[dim || ctx.dimension()].has(ch)),
  };
}
