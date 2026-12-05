// Redstone machine logic: wires, buttons, pistons, note blocks, TNT and cannons, containers, rails,
// teleporter pads and password doors. No drawing or sound in here (machines.js does that), so it can be
// tested in Node. Everything is event driven: a changed block adds its position to `dirty`, and a
// small tick (10 times a second) works through those positions. Nothing scans the whole world.
import { B, BLOCKS, UNBREAKABLE, BLASTPROOF } from './blocks.js';
import { I } from './items.js';
import { noteHeard } from './mobs2.js';
import { getBlock, setBlock, dimension, inBounds, isSolid, getData as getBlockData, setData as setBlockData, dataEntries as blockDataEntries } from './world.js';

// The six directions a machine can face: +x, -x, +y, -y, +z, -z.
export const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const MAX_PUSH = 12;          // a piston moves at most this many blocks
export const WIRE_RANGE = 15;        // dust carries power this many blocks
const TICK = 0.1;
const MAX_PER_TICK = 200;

// Hooks that machines.js (and tests) fill in. Defaults make the logic work on its own.
export const hooks = {
  // change a block (main.js swaps this for changeBlock, which also shares it with other players)
  set: (x, y, z, id) => { const old = getBlock(x, y, z); setBlock(x, y, z, id); blockChanged(x, y, z, old, id); },
  toast: () => {}, note: () => {}, ignite: () => {}, fire: () => {}, dropItem: () => false,
  takeItemAt: () => 0, spill: () => {}, openContainer: () => {}, prompt: () => {}, doorSound: () => {}, boop: () => {},
};
export function setHooks(h) { Object.assign(hooks, h); }

// Registries that redstone2.js fills in (observers, repeaters, crafters...), so this file stays small.
export const extraPower = [];          // fn(id, sx, sy, sz, tx, ty, tz) -> signal 0..15 that block gives to the neighbour (tx, ty, tz)
export const machineHandlers = new Map();   // id -> fn(x, y, z, id), run when the block or a neighbour changed
export const changeListeners = [];     // fn(x, y, z, old, id) for every block change (observers watch with this)
export const placedListeners = [];     // fn(x, y, z, id) after the player placed a block
export const loadListeners = [];       // fn() after a world was loaded; clearListeners: fn() when a world is forgotten
export const clearListeners = [];
export const extraSizes = new Map();   // id -> container size
export const extraDefaults = new Map(); // id -> fn(id) giving the starting block data
export const flipFamily = new Map();   // id -> family: blocks of one family keep their data when they flip on and off
export const extraDrops = new Map();   // id -> what it drops
export const wireLevels = new Map();   // "x,y,z" -> power level (1..15) of a lit wire

// ---------- per-block data (facing, passwords, contents, links), saved with the world ----------
const keyOf = (x, y, z) => `${x},${y},${z}`;
// The data itself lives in world.js (one store shared with decorations, saved as `blockData`); these are thin
// wrappers that also bump `dataVersion` so the facing markers get redrawn.
export const getData = (x, y, z) => getBlockData(x, y, z) || undefined;
export function setData(x, y, z, d) { setBlockData(x, y, z, d); dataVersion++; }
export function delData(x, y, z) { if (getBlockData(x, y, z)) { setBlockData(x, y, z, null); dataVersion++; } }
export let dataVersion = 0;            // goes up when facing markers need redrawing
export function dataEntries() { return blockDataEntries(); }

// Forget the running parts (a new world is starting). The block data is cleared by world.js with the world.
export function clearAll() {
  dirty.clear(); evalOnly.clear(); timers.length = 0; pendingPad = null; dataVersion++; wireLevels.clear();
  for (const f of clearListeners) f();
}

// Call after world.js has loaded the saved block data: work out pairing and give back the timed things that
// were running when the world was saved.
export function afterLoad() {
  pendingPad = null;
  for (const [x, y, z, d] of dataEntries()) {
    const id = getBlock(x, y, z);
    if (id === B.TELEPAD && !d.link) pendingPad = [x, y, z];
    if (id === B.PASSWORD_DOOR_OPEN) schedule(DOOR_OPEN_TIME, () => closeDoor(x, y, z));
    if (id === B.BUTTON_ON) schedule(BUTTON_TIME, () => releaseButton(x, y, z));
  }
  dataVersion++;
  for (const f of loadListeners) f();
}

// ---------- timers ----------
const timers = [];                    // { t, fn }
export function schedule(seconds, fn) { timers.push({ t: seconds, fn }); }
const BUTTON_TIME = 1;
const DOOR_OPEN_TIME = 5;

// ---------- block kinds ----------
export const isWire = id => id === B.REDSTONE_WIRE || id === B.REDSTONE_WIRE_ON;
export const isSource = id => id === B.LEVER_ON || id === B.BUTTON_ON || id === B.REDSTONE_BLOCK || id === B.WIRELESS_RX_ON;   // a lit Wireless Receiver powers what touches it
const RAILS_PLAIN = [B.RAIL_NS, B.RAIL_EW, B.RAIL_NE, B.RAIL_SE, B.RAIL_SW, B.RAIL_NW];
const RAILS_POWERED = [B.POWERED_RAIL_NS, B.POWERED_RAIL_NS_ON, B.POWERED_RAIL_EW, B.POWERED_RAIL_EW_ON];
export const isRail = id => (id >= B.RAIL_NS && id <= B.POWERED_RAIL_EW_ON);
export const isPoweredRail = id => RAILS_POWERED.includes(id);
const isPiston = id => id === B.PISTON || id === B.STICKY_PISTON;
const isDoor = id => id === B.PASSWORD_DOOR || id === B.PASSWORD_DOOR_OPEN;
export const containerSize = id => extraSizes.get(id) || (id === B.CHEST || id === B.BARREL || id === B.SHULKER_BOX || id === B.WARDROBE ? 27 : id === B.DROPPER ? 9 : id === B.HOPPER ? 5 : 0);
export const FACING = new Set([B.PISTON, B.STICKY_PISTON, B.PISTON_HEAD, B.CANNON, B.HOPPER, B.DROPPER]);
export const hasFacing = id => FACING.has(id);

// Blocks that open a screen or do something when right clicked: chest and barrel too.
export const isContainer = id => containerSize(id) > 0;

// Which direction (0-5) a look vector points mostly along.
export function facingFromLook(lx, ly, lz) {
  const ax = Math.abs(lx), ay = Math.abs(ly), az = Math.abs(lz);
  if (ay >= ax && ay >= az) return ly > 0 ? 2 : 3;
  if (ax >= az) return lx > 0 ? 0 : 1;
  return lz > 0 ? 4 : 5;
}

// ---------- power ----------
// Is any neighbour a power source or a powered wire?
export function directPower(x, y, z) {
  for (const [dx, dy, dz] of DIRS) {
    const id = getBlock(x + dx, y + dy, z + dz);
    if (id === B.REDSTONE_WIRE_ON || sourceLevel(id, x + dx, y + dy, z + dz, x, y, z) > 0) return true;
  }
  return false;
}

// How strongly the block at (sx, sy, sz) powers its neighbour (tx, ty, tz), 0 to 15 (not for dust: see signalFrom).
export function sourceLevel(id, sx, sy, sz, tx, ty, tz) {
  if (isSource(id)) return 15;
  for (const f of extraPower) { const v = f(id, sx, sy, sz, tx, ty, tz); if (v) return v; }
  return 0;
}

// The signal arriving at (x, y, z) from the cell (fx, fy, fz): a lit wire, a source, a repeater...
export function signalFrom(fx, fy, fz, x, y, z) {
  const id = getBlock(fx, fy, fz);
  if (id === B.REDSTONE_WIRE_ON) return wireLevels.get(keyOf(fx, fy, fz)) || 1;
  return sourceLevel(id, fx, fy, fz, x, y, z);
}
// The strongest signal arriving at (x, y, z) from any side.
export function signalAt(x, y, z) {
  let best = 0;
  for (const [dx, dy, dz] of DIRS) best = Math.max(best, signalFrom(x + dx, y + dy, z + dz, x, y, z));
  return best;
}

// Wires connect to wires beside them, one step up, one step down, and straight above and below.
const WIRE_STEPS = [];
for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [-1, 0, 1]) WIRE_STEPS.push([dx, dy, dz]);
WIRE_STEPS.push([0, 1, 0], [0, -1, 0]);

// Work out which wires are lit in the network(s) touching (x, y, z). Power 15 at a wire next to a
// source, one less for each wire further away. Returns the positions whose wire changed.
export function updateWires(x, y, z) {
  const changed = [];
  const seen = new Set();
  const seeds = [[x, y, z], ...DIRS.map(([dx, dy, dz]) => [x + dx, y + dy, z + dz])];
  for (const s of seeds) {
    if (!isWire(getBlock(s[0], s[1], s[2])) || seen.has(keyOf(...s))) continue;
    // flood fill the connected wires
    const cells = [s];
    seen.add(keyOf(...s));
    for (let i = 0; i < cells.length && cells.length < 4000; i++) {
      const [cx, cy, cz] = cells[i];
      for (const [dx, dy, dz] of WIRE_STEPS) {
        const nx = cx + dx, ny = cy + dy, nz = cz + dz;
        const k = keyOf(nx, ny, nz);
        if (!seen.has(k) && isWire(getBlock(nx, ny, nz))) { seen.add(k); cells.push([nx, ny, nz]); }
      }
    }
    // breadth first from the wires next to a source
    const level = new Map();
    const queue = [];
    for (const c of cells) {
      let best = 0;
      for (const [dx, dy, dz] of DIRS) {
        const sx = c[0] + dx, sy = c[1] + dy, sz = c[2] + dz;
        best = Math.max(best, sourceLevel(getBlock(sx, sy, sz), sx, sy, sz, c[0], c[1], c[2]));
      }
      if (best) { level.set(keyOf(...c), Math.min(WIRE_RANGE, best)); queue.push(c); }
    }
    for (let i = 0; i < queue.length; i++) {
      const [cx, cy, cz] = queue[i];
      const lv = level.get(keyOf(cx, cy, cz));
      if (lv <= 1) continue;
      for (const [dx, dy, dz] of WIRE_STEPS) {
        const nx = cx + dx, ny = cy + dy, nz = cz + dz, k = keyOf(nx, ny, nz);
        if ((level.get(k) || 0) < lv - 1 && isWire(getBlock(nx, ny, nz))) { level.set(k, lv - 1); queue.push([nx, ny, nz]); }
      }
    }
    for (const c of cells) {
      const k = keyOf(...c);
      if (level.has(k)) wireLevels.set(k, level.get(k)); else wireLevels.delete(k);
      const want = level.has(keyOf(...c)) ? B.REDSTONE_WIRE_ON : B.REDSTONE_WIRE;
      if (getBlock(c[0], c[1], c[2]) !== want) { hooks.set(c[0], c[1], c[2], want); changed.push(c); }
    }
  }
  return changed;
}

// ---------- the tick ----------
const dirty = new Set();              // positions to recompute wires and machines around
const evalOnly = new Set();           // positions whose machines to check (a wire only changed its glow)
export function touch(x, y, z) { dirty.add(keyOf(x, y, z)); }
let acc = 0;

export function tick(dt) {
  for (let i = timers.length - 1; i >= 0; i--) {
    timers[i].t -= dt;
    if (timers[i].t <= 0) { const t = timers.splice(i, 1)[0]; t.fn(); }
  }
  acc += dt;
  if (acc < TICK) return;
  acc = 0;
  if (dirty.size || evalOnly.size) processDirty();
}

// Work through the changed positions (all of them, up to a limit per tick).
export function processDirty() {
  const batch = [...dirty].slice(0, MAX_PER_TICK);
  for (const k of batch) dirty.delete(k);
  const spots = batch.map(k => k.split(',').map(Number));
  for (const [x, y, z] of spots) updateWires(x, y, z);
  const only = [...evalOnly].slice(0, MAX_PER_TICK).map(k => { evalOnly.delete(k); return k.split(',').map(Number); });
  for (const [x, y, z] of spots) {
    evalMachine(x, y, z);
    for (const [dx, dy, dz] of DIRS) evalMachine(x + dx, y + dy, z + dz);
  }
  for (const [x, y, z] of only) evalMachine(x, y, z);
}

// Run ticks until nothing is left to do (for tests).
export function flush(max = 60) {
  for (let i = 0; i < max && (dirty.size || evalOnly.size); i++) processDirty();
  return !dirty.size && !evalOnly.size;
}

// ---------- reacting to block changes ----------
// Called whenever a block changes because of a player (not for wires that only changed their glow).
export function blockChanged(x, y, z, old, id) {
  const wireFlip = isWire(old) && isWire(id);
  const railFlip = isPoweredRail(old) && isPoweredRail(id);
  const famFlip = old !== id && flipFamily.has(old) && flipFamily.get(old) === flipFamily.get(id);
  const keep = wireFlip || railFlip || famFlip;
  if (!(old === id)) {
    if (!keep) cleanup(x, y, z, old, id);
    const doorTop = id === B.PASSWORD_DOOR && isDoor(getBlock(x, y - 1, z));
    if (!keep && hasDefaults(id) && !doorTop) setData(x, y, z, defaultData(id));
  }
  if (old !== id) for (const f of changeListeners) f(x, y, z, old, id);
  if (railFlip) return;
  if (wireFlip) { for (const [dx, dy, dz] of DIRS) evalOnly.add(keyOf(x + dx, y + dy, z + dz)); return; }
  touch(x, y, z);
  for (const [dx, dy, dz] of DIRS) touch(x + dx, y + dy, z + dz);
}

const hasDefaults = id => extraDefaults.has(id) || containerSize(id) > 0 || FACING.has(id) || id === B.NOTE_BLOCK || id === B.TELEPAD || id === B.PASSWORD_DOOR;
function defaultData(id) {
  if (extraDefaults.has(id)) return extraDefaults.get(id)(id);
  const n = containerSize(id);
  if (n) {
    const d = { slots: new Array(n).fill(null) };
    if (id === B.HOPPER || id === B.DROPPER) d.f = id === B.HOPPER ? 3 : 2;
    return d;
  }
  if (id === B.NOTE_BLOCK) return { n: 0, p: false };
  if (id === B.TELEPAD) return { link: null, name: '' };
  if (id === B.PASSWORD_DOOR) return { pw: 'open', open: false };
  if (isPiston(id)) return { f: 2, ext: false };
  return { f: 2 };
}

// A block went away or changed into something else: tidy what hung on it.
function cleanup(x, y, z, old, id) {
  const d = getData(x, y, z);
  if (old === B.PISTON || old === B.STICKY_PISTON) {
    if (d && d.ext) {                                          // take the arm away too
      const [dx, dy, dz] = DIRS[d.f];
      if (getBlock(x + dx, y + dy, z + dz) === B.PISTON_HEAD) hooks.set(x + dx, y + dy, z + dz, 0);
    }
  }
  if (old === B.TELEPAD && d && d.link) {
    const [lx, ly, lz] = d.link;
    const other = getData(lx, ly, lz);
    if (other) { other.link = null; pendingPad = [lx, ly, lz]; }
  }
  if (old === B.TELEPAD && pendingPad && pendingPad[0] === x && pendingPad[1] === y && pendingPad[2] === z) pendingPad = null;
  if (isContainer(old) && d && d.slots) hooks.spill(x, y, z, d.slots);
  if (isRail(old) && !isRail(id)) reshapeNeighbours(x, y, z);
  if (old === B.PASSWORD_DOOR || old === B.PASSWORD_DOOR_OPEN) {            // the other half goes too
    for (const dy of [1, -1]) {
      if (isDoor(getBlock(x, y + dy, z)) && id === 0) { hooks.set(x, y + dy, z, 0); }
    }
  }
  if (old !== id) delData(x, y, z);
}

// What a block gives you when broken, or undefined when main.js should decide.
export function dropOf(id) {
  if (extraDrops.has(id)) return extraDrops.get(id);
  if (isWire(id)) return I.REDSTONE;
  if (id === B.BUTTON_ON) return B.BUTTON;
  if (id === B.PISTON_HEAD) return 0;
  if (id === B.PASSWORD_DOOR_OPEN) return B.PASSWORD_DOOR;
  if (RAILS_PLAIN.includes(id)) return B.RAIL_NS;
  if (RAILS_POWERED.includes(id)) return B.POWERED_RAIL_NS;
  return undefined;
}

// Blocks the creative inventory should not list (they are just other states of a listed block).
export const HIDDEN_BLOCKS = new Set([
  B.REDSTONE_WIRE, B.REDSTONE_WIRE_ON, B.BUTTON_ON, B.PISTON_HEAD, B.RAIL_EW, B.RAIL_NE, B.RAIL_SE, B.RAIL_SW, B.RAIL_NW,
  B.POWERED_RAIL_NS_ON, B.POWERED_RAIL_EW, B.POWERED_RAIL_EW_ON, B.PASSWORD_DOOR_OPEN,
]);

// ---------- machines reacting to power ----------
const cooldowns = new Map();
const bulbPowered = new Set();           // copper bulbs that have power right now (so only a new pulse flips them)
function evalMachine(x, y, z) {
  const id = getBlock(x, y, z);
  if (id === 0) return;
  switch (id) {
    case B.PISTON: case B.STICKY_PISTON: {
      const d = getData(x, y, z);
      if (!d) return;
      const p = directPower(x, y, z);
      if (p && !d.ext) extendPiston(x, y, z);
      else if (!p && d.ext) retractPiston(x, y, z);
      break;
    }
    case B.NOTE_BLOCK: {
      const d = getData(x, y, z);
      if (!d) return;
      const p = directPower(x, y, z);
      if (p && !d.p) playNoteBlock(x, y, z);
      d.p = p;
      break;
    }
    case B.TNT:
      if (directPower(x, y, z)) hooks.ignite(x, y, z, 4);
      break;
    case B.CANNON: {
      const d = getData(x, y, z);
      if (!d) return;
      const p = directPower(x, y, z);
      if (p && !d.p) hooks.fire(x, y, z, d.f);
      d.p = p;
      break;
    }
    case B.DROPPER: {
      const d = getData(x, y, z);
      if (!d) return;
      const p = directPower(x, y, z);
      if (p && !d.p) dropFrom(x, y, z);
      d.p = p;
      break;
    }
    case B.REDSTONE_LAMP: if (directPower(x, y, z)) hooks.set(x, y, z, B.REDSTONE_LAMP_ON); break;      // lamps follow the power
    case B.REDSTONE_LAMP_ON: if (!directPower(x, y, z)) hooks.set(x, y, z, B.REDSTONE_LAMP); break;
    case B.COPPER_BULB: case B.COPPER_BULB_ON: {                        // a bulb flips on each new pulse
      const k = keyOf(x, y, z), p = directPower(x, y, z), was = bulbPowered.has(k);
      if (p) bulbPowered.add(k); else bulbPowered.delete(k);
      if (p && !was) hooks.set(x, y, z, id === B.COPPER_BULB ? B.COPPER_BULB_ON : B.COPPER_BULB);
      break;
    }
    default:
      if (machineHandlers.has(id)) { machineHandlers.get(id)(x, y, z, id); break; }
      if (isPoweredRail(id)) {
        const on = railPowered(x, y, z, id);
        const want = railWithPower(id, on);
        if (want !== id) hooks.set(x, y, z, want);
      }
  }
}

// ---------- pistons ----------
const freeCell = id => id === 0 || id === B.WATER || id === B.LAVA;
export function pushable(id, x, y, z) {
  if (UNBREAKABLE.has(id) || BLASTPROOF.has(id) || id === B.PISTON_HEAD || id === B.TRIAL_SPAWNER) return false;
  if (isPiston(id)) { const d = getData(x, y, z); if (d && d.ext) return false; }
  return true;
}

// The blocks a piston at (x, y, z) facing f would push: [[x, y, z, id], ...], or null if it cannot.
// Slime and honey are sticky: they carry the blocks stuck to them. Honey and slime do not stick to each other.
export const stickyKind = id => (id === B.SLIME_BLOCK ? 1 : id === B.HONEY_BLOCK ? 2 : 0);
export function pushChain(x, y, z, f) {
  const [dx, dy, dz] = DIRS[f];
  return moveSet([[x + dx, y + dy, z + dz]], f, [x, y, z]);
}

// The blocks that move when `starts` are pushed one step along direction f (at most MAX_PUSH), as [[x, y, z, id], ...]
// with the front ones last, or null if something blocks. `origin` is the piston, which never moves with its own push.
export function moveSet(starts, f, origin) {
  const [dx, dy, dz] = DIRS[f];
  const seen = new Map();
  const queue = [];
  const take = (cx, cy, cz) => { const k = keyOf(cx, cy, cz); if (!seen.has(k)) { seen.set(k, 1); queue.push([cx, cy, cz, getBlock(cx, cy, cz)]); } };
  for (const s of starts) if (!freeCell(getBlock(s[0], s[1], s[2]))) take(...s);
  for (let i = 0; i < queue.length; i++) {
    const [cx, cy, cz, id] = queue[i];
    if (!inBounds(cx, cy, cz) || !pushable(id, cx, cy, cz) || queue.length > MAX_PUSH) return null;
    const ax = cx + dx, ay = cy + dy, az = cz + dz;
    if (!inBounds(ax, ay, az)) return null;
    if (!freeCell(getBlock(ax, ay, az))) take(ax, ay, az);
    const kind = stickyKind(id);
    if (!kind) continue;
    for (const [sx, sy, sz] of DIRS) {
      if (sx === dx && sy === dy && sz === dz) continue;
      const nx = cx + sx, ny = cy + sy, nz = cz + sz;
      if (origin && nx === origin[0] && ny === origin[1] && nz === origin[2]) continue;
      const nid = getBlock(nx, ny, nz);
      if (freeCell(nid) || nid === B.PISTON_HEAD) continue;
      const nk = stickyKind(nid);
      if (nk && nk !== kind) continue;
      take(nx, ny, nz);
    }
  }
  if (queue.length > MAX_PUSH) return null;
  const along = c => c[0] * dx + c[1] * dy + c[2] * dz;
  return queue.sort((a, b) => along(a) - along(b));
}

// Move one block (and what it remembers) to the next cell.
function moveBlock(x, y, z, dx, dy, dz) {
  const id = getBlock(x, y, z), d = getData(x, y, z);
  hooks.set(x + dx, y + dy, z + dz, id);
  if (d) {
    setData(x + dx, y + dy, z + dz, d);
    delData(x, y, z);                                          // so breaking the old spot does not spill the contents
    if (id === B.TELEPAD && d.link) { const o = getData(...d.link); if (o) o.link = [x + dx, y + dy, z + dz]; }
  }
  hooks.set(x, y, z, 0);
  if (hooks.moved) hooks.moved(x, y, z, dx, dy, dz);
}

export function extendPiston(x, y, z) {
  const d = getData(x, y, z);
  const chain = pushChain(x, y, z, d.f);
  if (!chain) return false;
  const [dx, dy, dz] = DIRS[d.f];
  for (let i = chain.length - 1; i >= 0; i--) moveBlock(chain[i][0], chain[i][1], chain[i][2], dx, dy, dz);
  const sticky = getBlock(x, y, z) === B.STICKY_PISTON;
  hooks.set(x + dx, y + dy, z + dz, B.PISTON_HEAD);
  setData(x + dx, y + dy, z + dz, { f: d.f, sticky });
  d.ext = true;
  hooks.boop(x, y, z);
  return true;
}

export function retractPiston(x, y, z) {
  const d = getData(x, y, z);
  const [dx, dy, dz] = DIRS[d.f];
  const hx = x + dx, hy = y + dy, hz = z + dz;
  if (getBlock(hx, hy, hz) === B.PISTON_HEAD) hooks.set(hx, hy, hz, 0);
  d.ext = false;
  if (getBlock(x, y, z) === B.STICKY_PISTON) {                 // sticky: pull the block in front of the arm back
    const bx = hx + dx, by = hy + dy, bz = hz + dz;
    const id = getBlock(bx, by, bz);
    if (id !== 0 && !freeCell(id) && pushable(id, bx, by, bz)) {
      const pull = moveSet([[bx, by, bz]], d.f ^ 1, [x, y, z]);        // f ^ 1 is the opposite direction
      if (pull) for (let i = pull.length - 1; i >= 0; i--) moveBlock(pull[i][0], pull[i][1], pull[i][2], -dx, -dy, -dz);
    }
  }
  hooks.boop(x, y, z);
}

// ---------- note blocks ----------
export const NOTE_NAMES = ['F#', 'G', 'G#', 'A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F'];
export const noteName = n => NOTE_NAMES[n % 12];
const WOODEN = new Set([B.PLANKS, B.WOOD, B.CHEST, B.CRAFTING, B.BOOKSHELF, B.BARREL, B.NOTE_BLOCK, B.CARTOGRAPHY, B.FLETCHING, B.BED]);
const SANDY = new Set([B.SAND, B.GRAVEL, B.SNOW, B.SOUL_SAND]);
const STONY = new Set([B.STONE, B.COBBLE, B.COAL, B.IRON, B.DIAMOND, B.DEEPSLATE, B.COBBLED_DEEPSLATE, B.DEEPSLATE_BRICKS,
  B.DEEPSLATE_TILES, B.STONE_BRICKS, B.OBSIDIAN, B.NETHERRACK, B.NETHER_BRICKS, B.END_STONE, B.BEDROCK, B.SMITHING, B.REDSTONE_ORE]);
// The block under a note block picks the instrument.
export function instrumentFor(below) {
  if (WOODEN.has(below)) return 'bass';
  if (STONY.has(below)) return 'drum';
  if (SANDY.has(below)) return 'snare';
  if (below === B.GLOWSTONE || below === B.REDSTONE_BLOCK) return 'flute';
  return 'bell';
}
export function playNoteBlock(x, y, z) {
  const d = getData(x, y, z);
  if (!d) return;
  hooks.note(d.n, instrumentFor(getBlock(x, y - 1, z)), x, y, z);
  noteHeard(x, y, z);                       // parrots dance to it
}
export function tuneNoteBlock(x, y, z) {
  const d = getData(x, y, z);
  if (!d) return;
  d.n = (d.n + 1) % 25;
  hooks.toast('🎵 Note block', `Note: ${noteName(d.n)}`);
  playNoteBlock(x, y, z);
}

// ---------- containers (chest, barrel, hopper, dropper) ----------
// Put one item into a slot list. Returns true if it fit.
export function insertItem(slots, id) {
  for (const s of slots) if (s && s.id === id && s.count < 64) { s.count++; return true; }
  const i = slots.findIndex(s => !s);
  if (i < 0) return false;
  slots[i] = { id, count: 1 };
  return true;
}
// Take one item out of a slot list (the first one). Returns its id or 0.
export function takeItem(slots) {
  const s = slots.find(Boolean);
  if (!s) return 0;
  const id = s.id;
  if (--s.count <= 0) slots[slots.indexOf(s)] = null;
  return id;
}
const hasSpace = (slots, id) => slots.some(s => !s || (s.id === id && s.count < 64));

// The data of a container, made on the spot if an older world had the chest before it could hold things.
export function ensureData(x, y, z) {
  let d = getData(x, y, z);
  const id = getBlock(x, y, z);
  if (!d && hasDefaults(id)) { d = defaultData(id); setData(x, y, z, d); }
  return d;
}

export function containerAt(x, y, z) {
  const id = getBlock(x, y, z);
  if (!isContainer(id)) return null;
  const d = getData(x, y, z);
  return d && d.slots ? d : null;
}

export function dropFrom(x, y, z) {
  const d = getData(x, y, z);
  const idx = d.slots.findIndex(Boolean);
  if (idx < 0) { hooks.toast('Dropper', 'The dropper is empty.'); return; }
  const [dx, dy, dz] = DIRS[d.f];
  const target = containerAt(x + dx, y + dy, z + dz);
  const id = d.slots[idx].id;
  if (target && hasSpace(target.slots, id)) insertItem(target.slots, id);
  else if (!hooks.dropItem(id, x + dx, y + dy, z + dz, d.f)) return;
  if (--d.slots[idx].count <= 0) d.slots[idx] = null;
}

// Hoppers: every 0.4 s each one pushes an item into the container it faces, or else pulls one from the
// container above it (or picks up an item lying above it).
let hopperT = 0;
export function updateHoppers(dt) {
  hopperT += dt;
  if (hopperT < 0.4) return;
  hopperT = 0;
  for (const [x, y, z, d] of dataEntries()) {
    if (getBlock(x, y, z) === B.HOPPER && d.slots && !directPower(x, y, z)) stepHopper(x, y, z, d);
  }
}
export function stepHopper(x, y, z, d) {
  const [dx, dy, dz] = DIRS[d.f === 2 ? 3 : d.f];                 // a hopper never faces up
  const target = containerAt(x + dx, y + dy, z + dz);
  if (target) {
    const s = d.slots.find(Boolean);
    if (s && hasSpace(target.slots, s.id)) { insertItem(target.slots, takeItem(d.slots)); return true; }
  }
  const above = containerAt(x, y + 1, z);
  if (above) {
    const s = above.slots.find(Boolean);
    if (s && hasSpace(d.slots, s.id)) { insertItem(d.slots, takeItem(above.slots)); return true; }
    return false;
  }
  const lying = hooks.takeItemAt(x, y + 1, z);
  if (lying) { if (!insertItem(d.slots, lying)) hooks.dropItem(lying, x, y + 1, z, 2); return true; }
  return false;
}

// ---------- rails ----------
// Directions on a rail: 0 north (-z), 1 east (+x), 2 south (+z), 3 west (-x).
export const RAIL_DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const RAIL_CONN = {
  [B.RAIL_NS]: [0, 2], [B.RAIL_EW]: [1, 3], [B.RAIL_NE]: [0, 1], [B.RAIL_SE]: [2, 1], [B.RAIL_SW]: [2, 3], [B.RAIL_NW]: [0, 3],
  [B.POWERED_RAIL_NS]: [0, 2], [B.POWERED_RAIL_NS_ON]: [0, 2], [B.POWERED_RAIL_EW]: [1, 3], [B.POWERED_RAIL_EW_ON]: [1, 3],
};
export const railConnections = id => RAIL_CONN[id] || null;
const CURVES = [[0, 1, B.RAIL_NE], [2, 1, B.RAIL_SE], [2, 3, B.RAIL_SW], [0, 3, B.RAIL_NW]];

// The two directions a rail would like to connect, given which neighbours are rails that accept it.
function railWants(x, y, z) {
  const accept = [false, false, false, false];
  for (let d = 0; d < 4; d++) {
    const nx = x + RAIL_DIRS[d][0], nz = z + RAIL_DIRS[d][1];
    const id = getBlock(nx, y, nz);
    if (!isRail(id)) continue;
    const conns = RAIL_CONN[id];
    const back = (d + 2) % 4;
    if (conns.includes(back)) { accept[d] = true; continue; }
    // a neighbour that is not yet joined to two other rails takes this one as a friend
    const joined = conns.filter(c => isRail(getBlock(nx + RAIL_DIRS[c][0], y, nz + RAIL_DIRS[c][1]))).length;
    if (joined < 2) accept[d] = true;
  }
  return accept;
}

// Which rail block fits (x, y, z) best. `kind` is 'plain' or 'powered'; `on` keeps a powered rail lit.
export function railShape(x, y, z, kind = 'plain', on = false) {
  const a = railWants(x, y, z);
  let axis = null, curve = null;                                // axis 'ns' | 'ew'
  if (a[0] && a[2]) axis = 'ns';
  else if (a[1] && a[3]) axis = 'ew';
  else {
    const c = CURVES.find(([p, q]) => a[p] && a[q]);
    if (c) curve = c[2];
    else if (a[0] || a[2]) axis = 'ns';
    else if (a[1] || a[3]) axis = 'ew';
    else {                                                      // nobody to join: stay as you are
      const cur = getBlock(x, y, z);
      axis = cur === B.RAIL_EW || cur === B.POWERED_RAIL_EW || cur === B.POWERED_RAIL_EW_ON ? 'ew' : 'ns';
    }
  }
  if (kind === 'powered') {
    if (!axis) axis = (curve === B.RAIL_NE || curve === B.RAIL_NW) ? 'ns' : 'ew';
    return railWithPower(axis === 'ns' ? B.POWERED_RAIL_NS : B.POWERED_RAIL_EW, on);
  }
  if (curve) return curve;
  return axis === 'ns' ? B.RAIL_NS : B.RAIL_EW;
}
function railWithPower(id, on) {
  const ns = id === B.POWERED_RAIL_NS || id === B.POWERED_RAIL_NS_ON;
  return ns ? (on ? B.POWERED_RAIL_NS_ON : B.POWERED_RAIL_NS) : (on ? B.POWERED_RAIL_EW_ON : B.POWERED_RAIL_EW);
}

// Put the right shape on a rail that was just placed, and nudge its neighbours to join it.
export function placeRail(x, y, z) {
  const id = getBlock(x, y, z);
  if (!isRail(id)) return;
  const kind = isPoweredRail(id) ? 'powered' : 'plain';
  const shape = railShape(x, y, z, kind, id === B.POWERED_RAIL_NS_ON || id === B.POWERED_RAIL_EW_ON);
  if (shape !== id) hooks.set(x, y, z, shape);
  reshapeNeighbours(x, y, z);
}
function reshapeNeighbours(x, y, z) {
  for (const [dx, dz] of RAIL_DIRS) {
    const id = getBlock(x + dx, y, z + dz);
    if (!isRail(id)) continue;
    const kind = isPoweredRail(id) ? 'powered' : 'plain';
    const shape = railShape(x + dx, y, z + dz, kind, id === B.POWERED_RAIL_NS_ON || id === B.POWERED_RAIL_EW_ON);
    if (shape !== id) hooks.set(x + dx, y, z + dz, shape);
  }
}

// A powered rail is lit by power next to it, or by a lit powered rail up to 8 rails away along its line.
function railPowered(x, y, z, id) {
  if (directPower(x, y, z)) return true;
  const ns = id === B.POWERED_RAIL_NS || id === B.POWERED_RAIL_NS_ON;
  for (const s of [1, -1]) {
    for (let i = 1; i <= 8; i++) {
      const nx = x + (ns ? 0 : s * i), nz = z + (ns ? s * i : 0);
      const nid = getBlock(nx, y, nz);
      const sameAxis = ns ? (nid === B.POWERED_RAIL_NS || nid === B.POWERED_RAIL_NS_ON) : (nid === B.POWERED_RAIL_EW || nid === B.POWERED_RAIL_EW_ON);
      if (!sameAxis) break;
      if (directPower(nx, y, nz)) return true;
    }
  }
  return false;
}

// ---------- teleporter pads ----------
let pendingPad = null;                  // the pad still waiting for a partner
const padLetter = n => String.fromCharCode(65 + (n % 26));
export function padCount() { return dataEntries().filter(([x, y, z]) => getBlock(x, y, z) === B.TELEPAD).length; }

// A pad was just placed: name it, and link it with the pad waiting for a partner, if there is one.
export function placePad(x, y, z) {
  const d = getData(x, y, z);
  if (!d) return;
  d.name = padLetter(padCount() - 1);
  if (pendingPad && !(pendingPad[0] === x && pendingPad[1] === y && pendingPad[2] === z) && getBlock(...pendingPad) === B.TELEPAD) {
    const other = getData(...pendingPad);
    if (other) {
      d.link = [...pendingPad];
      other.link = [x, y, z];
      hooks.toast('🌀 Pads linked', `Pad ${other.name} linked to pad ${d.name}. Step on one to go to the other.`);
      pendingPad = null;
      return;
    }
  }
  pendingPad = [x, y, z];
  hooks.toast('🌀 Teleporter pad', `Pad ${d.name} is waiting. Place another pad to link it.`);
}
export function padTarget(x, y, z) {
  const d = getData(x, y, z);
  if (!d || !d.link || getBlock(...d.link) !== B.TELEPAD) return null;
  return d.link;
}

// ---------- password doors ----------
export function doorBase(x, y, z) {
  while (isDoor(getBlock(x, y - 1, z))) y--;
  return y;
}
export function canPlaceDoor(x, y, z) {
  return inBounds(x, y + 1, z) && getBlock(x, y, z) === 0 && freeCell(getBlock(x, y + 1, z)) && isSolid(x, y - 1, z);
}
export function placeDoor(x, y, z, pw) {
  hooks.set(x, y, z, B.PASSWORD_DOOR);
  hooks.set(x, y + 1, z, B.PASSWORD_DOOR);
  const d = getData(x, y, z);
  if (d) d.pw = pw || 'open';
}
function setDoorState(x, y, z, open) {
  const base = doorBase(x, y, z);
  const id = open ? B.PASSWORD_DOOR_OPEN : B.PASSWORD_DOOR;
  const d = getData(x, base, z);
  for (const yy of [base, base + 1]) {
    if (isDoor(getBlock(x, yy, z))) {
      const pw = d;
      hooks.set(x, yy, z, id);
      if (yy === base && pw) setData(x, yy, z, { ...pw, open });          // keep the password across the swap
    }
  }
  hooks.doorSound(x, base, z, open);
}
export function openDoor(x, y, z) {
  const base = doorBase(x, y, z);
  if (getBlock(x, base, z) !== B.PASSWORD_DOOR) return false;
  setDoorState(x, base, z, true);
  schedule(DOOR_OPEN_TIME, () => closeDoor(x, base, z));
  return true;
}
export function closeDoor(x, y, z) {
  const base = doorBase(x, y, z);
  if (getBlock(x, base, z) === B.PASSWORD_DOOR_OPEN) setDoorState(x, base, z, false);
}
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function checkPassword(x, y, z, text) {
  const d = getData(x, doorBase(x, y, z), z);
  return !!d && norm(text) !== '' && norm(text) === norm(d.pw);
}
// Someone said something at `pos`: open every closed door within 5 blocks whose password is in it.
export function hear(text, pos, radius = 5) {
  const said = ` ${norm(text)} `;
  let opened = 0;
  for (const [x, y, z, d] of dataEntries()) {
    if (getBlock(x, y, z) !== B.PASSWORD_DOOR || !d.pw || isDoor(getBlock(x, y - 1, z))) continue;
    if (Math.hypot(x + 0.5 - pos.x, y + 1 - pos.y, z + 0.5 - pos.z) > radius) continue;
    if (said.includes(` ${norm(d.pw)} `) && openDoor(x, y, z)) opened++;
  }
  return opened;
}

// ---------- buttons ----------
export function pressButton(x, y, z) {
  if (getBlock(x, y, z) !== B.BUTTON) return false;
  hooks.set(x, y, z, B.BUTTON_ON);
  schedule(BUTTON_TIME, () => releaseButton(x, y, z));
  return true;
}
function releaseButton(x, y, z) {
  if (getBlock(x, y, z) === B.BUTTON_ON) hooks.set(x, y, z, B.BUTTON);
}

// ---------- placing things ----------
// Can this block go in (x, y, z)? Thin things need solid ground; doors need room above.
export function canPlace(x, y, z, id) {
  if (id === B.PASSWORD_DOOR) return canPlaceDoor(x, y, z);
  if (BLOCKS[id] && BLOCKS[id].flat) return isSolid(x, y - 1, z);
  return true;
}

// A block was just placed by the player. `look` is the way they face (a vector).
export function placed(x, y, z, id, look) {
  if (hasFacing(id) && getData(x, y, z)) {
    let f = facingFromLook(look.x, look.y, look.z);
    if (id === B.HOPPER && f === 2) f = 3;
    getData(x, y, z).f = f;
    dataVersion++;
  }
  if (isRail(id)) placeRail(x, y, z);
  else if (id === B.TELEPAD) placePad(x, y, z);
  else if (id === B.PASSWORD_DOOR) {
    hooks.set(x, y + 1, z, B.PASSWORD_DOOR);
    hooks.prompt('🔑 Secret password', 'Type a password for this door. Say it in chat near the door, or type it on the keypad.',
      'sesame', text => { const d = getData(x, y, z); if (d && text) d.pw = text.slice(0, 24); });
  }
  for (const f of placedListeners) f(x, y, z, id);
  touch(x, y, z);
}

// Dust goes on solid ground: returns true if placed at (x, y, z).
export function placeDust(x, y, z) {
  if (getBlock(x, y, z) !== 0 || !isSolid(x, y - 1, z)) return false;
  hooks.set(x, y, z, B.REDSTONE_WIRE);
  return true;
}

// Cool-down helper for machines that fire (cannon).
export function ready(key, seconds, now) {
  const t = cooldowns.get(key) || 0;
  if (now < t) return false;
  cooldowns.set(key, now + seconds);
  return true;
}
