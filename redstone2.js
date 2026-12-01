// Redstone 2 logic: observers, repeaters (delay 1-4), comparators (0-15 readings), daylight sensors, target blocks,
// the crafter, dispensers, armour stands, trapped chests, clocks, tripwire hooks and pressure plates, bubble columns
// and honey. Everything plugs into redstone.js through its registries, and uses its tick queue (`schedule`) for delays.
// No drawing or sound here (machines.js does that), so it can be tested in Node.
import { B } from './blocks.js';
import { I } from './items.js';
import { getBlock, getData, setData } from './world.js';
import { findRecipe } from './recipes.js';
import { armorOf } from './fighting.js';
import * as R from './redstone.js';

const { DIRS, hooks, schedule } = R;
const key = (x, y, z) => `${x},${y},${z}`;
export const TICK_S = 0.1;                      // one redstone tick

// Hooks that machines.js fills in (defaults keep the logic working on its own, for tests).
export const hooks2 = {
  shootArrow: () => {},                         // (x, y, z, f)
  daylight: () => 0,                            // 0 (night) to 1 (noon)
  entities: () => [],                           // [{ x, y, z }] feet positions of the player, mobs, items and carts
};
export const setHooks2 = h => Object.assign(hooks2, h);

const PAIRS = [                                 // [off, on] states of one block
  [B.OBSERVER, B.OBSERVER_ON], [B.REPEATER, B.REPEATER_ON], [B.COMPARATOR, B.COMPARATOR_ON], [B.DAYLIGHT, B.DAYLIGHT_ON],
  [B.TARGET, B.TARGET_ON], [B.TRAPPED_CHEST, B.TRAPPED_CHEST_ON], [B.CLOCK, B.CLOCK_ON], [B.TRIPWIRE_HOOK, B.TRIPWIRE_HOOK_ON],
  [B.STONE_PLATE, B.STONE_PLATE_ON],
];
const offOf = new Map(PAIRS.map(([a, b]) => [b, a]));
const onOf = new Map(PAIRS.map(([a, b]) => [a, b]));
const familyOf = id => offOf.get(id) || id;
const isOn = id => offOf.has(id);
const setState = (x, y, z, on) => {
  const id = getBlock(x, y, z), base = familyOf(id), want = on ? onOf.get(base) : base;
  if (want && id !== want) hooks.set(x, y, z, want);
};

// ---------- registration ----------
for (const [a, b] of PAIRS) {
  R.flipFamily.set(a, a); R.flipFamily.set(b, a);
  R.extraDrops.set(b, a);
  R.HIDDEN_BLOCKS.add(b);
}
for (const id of [B.OBSERVER, B.OBSERVER_ON, B.REPEATER, B.REPEATER_ON, B.COMPARATOR, B.COMPARATOR_ON, B.CRAFTER, B.DISPENSER, B.TRIPWIRE_HOOK, B.TRIPWIRE_HOOK_ON]) R.FACING.add(id);
const defaults = (id, d) => R.extraDefaults.set(id, () => (typeof d === 'function' ? d() : { ...d }));
for (const id of [B.OBSERVER, B.OBSERVER_ON]) defaults(id, { f: 2 });
for (const id of [B.REPEATER, B.REPEATER_ON]) defaults(id, { f: 4, delay: 1 });
for (const id of [B.COMPARATOR, B.COMPARATOR_ON]) defaults(id, { f: 4, out: 0, sub: false });
for (const id of [B.DAYLIGHT, B.DAYLIGHT_ON]) defaults(id, { out: 0 });
for (const id of [B.STONE_PLATE, B.STONE_PLATE_ON, B.TARGET, B.TARGET_ON]) defaults(id, {});
for (const id of [B.CLOCK, B.CLOCK_ON]) defaults(id, { half: 5 });
for (const id of [B.TRIPWIRE_HOOK, B.TRIPWIRE_HOOK_ON]) defaults(id, { f: 4 });
defaults(B.CRAFTER, () => ({ slots: new Array(9).fill(null), f: 3, p: false }));
defaults(B.DISPENSER, () => ({ slots: new Array(9).fill(null), f: 2, p: false }));
defaults(B.ARMOR_STAND, () => ({ slots: new Array(4).fill(null) }));
for (const id of [B.TRAPPED_CHEST, B.TRAPPED_CHEST_ON]) defaults(id, () => ({ slots: new Array(27).fill(null) }));
R.extraSizes.set(B.CRAFTER, 9); R.extraSizes.set(B.DISPENSER, 9); R.extraSizes.set(B.ARMOR_STAND, 4);
R.extraSizes.set(B.TRAPPED_CHEST, 27); R.extraSizes.set(B.TRAPPED_CHEST_ON, 27);

// ---------- what powers what ----------
const front = (sx, sy, sz, d) => [sx + DIRS[d.f][0], sy + DIRS[d.f][1], sz + DIRS[d.f][2]];
const isAt = (p, x, y, z) => p[0] === x && p[1] === y && p[2] === z;
R.extraPower.push((id, sx, sy, sz, tx, ty, tz) => {
  switch (id) {
    case B.OBSERVER_ON: {                          // out of the back
      const d = getData(sx, sy, sz);
      return d && isAt(front(sx, sy, sz, { f: d.f ^ 1 }), tx, ty, tz) ? 15 : 0;
    }
    case B.REPEATER_ON: { const d = getData(sx, sy, sz); return d && isAt(front(sx, sy, sz, d), tx, ty, tz) ? 15 : 0; }
    case B.COMPARATOR_ON: { const d = getData(sx, sy, sz); return d && isAt(front(sx, sy, sz, d), tx, ty, tz) ? d.out : 0; }
    case B.DAYLIGHT_ON: { const d = getData(sx, sy, sz); return d ? d.out : 15; }
    case B.TARGET_ON: case B.TRAPPED_CHEST_ON: case B.CLOCK_ON: case B.TRIPWIRE_HOOK_ON: case B.STONE_PLATE_ON: return 15;
    default: return 0;
  }
});

// ---------- observers ----------
function pulseObserver(x, y, z) {
  if (getBlock(x, y, z) !== B.OBSERVER) return;
  hooks.set(x, y, z, B.OBSERVER_ON);
  schedule(TICK_S, () => { if (getBlock(x, y, z) === B.OBSERVER_ON) hooks.set(x, y, z, B.OBSERVER); });
}
R.changeListeners.push((x, y, z, old, id) => {
  for (let k = 0; k < 6; k++) {                    // an observer next to this block that looks at it
    const nx = x + DIRS[k][0], ny = y + DIRS[k][1], nz = z + DIRS[k][2];
    if (getBlock(nx, ny, nz) !== B.OBSERVER) continue;
    const d = getData(nx, ny, nz);
    if (d && d.f === (k ^ 1)) pulseObserver(nx, ny, nz);
  }
  if (POLLED.has(id)) pollers.add(key(x, y, z));
  if (id === B.CLOCK && old !== B.CLOCK_ON) startClock(x, y, z);
});

// ---------- repeaters ----------
const pending = new Set();
const backOf = (x, y, z, d) => [x - DIRS[d.f][0], y - DIRS[d.f][1], z - DIRS[d.f][2]];
function evalRepeater(x, y, z, id) {
  const d = getData(x, y, z);
  const k = key(x, y, z);
  if (!d || pending.has(k)) return;
  const [bx, by, bz] = backOf(x, y, z, d);
  const input = R.signalFrom(bx, by, bz, x, y, z) > 0;
  if (input === (id === B.REPEATER_ON)) return;
  pending.add(k);
  schedule(TICK_S * (d.delay || 1), () => {
    pending.delete(k);
    if (familyOf(getBlock(x, y, z)) !== B.REPEATER) return;
    setState(x, y, z, input);
    evalRepeater(x, y, z, getBlock(x, y, z));
  });
}
R.machineHandlers.set(B.REPEATER, evalRepeater);
R.machineHandlers.set(B.REPEATER_ON, evalRepeater);

// ---------- comparators ----------
// How full a container is, 0 (empty) to 15 (every slot a full stack).
export function fillLevel(slots) {
  let sum = 0, any = false;
  for (const s of slots) if (s) { any = true; sum += s.count / 64; }
  return any ? Math.min(15, Math.floor(1 + (sum / slots.length) * 14)) : 0;
}
// A comparator's output from its back reading and the stronger side signal.
export const compare = (back, side, subtract) => (subtract ? Math.max(0, back - side) : back >= side ? back : 0);
const sideDirs = f => (f < 2 ? [[0, 0, 1], [0, 0, -1]] : [[1, 0, 0], [-1, 0, 0]]);
export function comparatorReading(x, y, z) {
  const d = getData(x, y, z);
  if (!d) return 0;
  const [bx, by, bz] = backOf(x, y, z, d);
  const c = R.containerAt(bx, by, bz);
  const back = c ? fillLevel(c.slots) : R.signalFrom(bx, by, bz, x, y, z);
  let side = 0;
  for (const [sx, sy, sz] of sideDirs(d.f)) side = Math.max(side, R.signalFrom(x + sx, y + sy, z + sz, x, y, z));
  return compare(back, side, d.sub);
}
function evalComparator(x, y, z) {
  const d = getData(x, y, z);
  if (!d) return;
  const out = comparatorReading(x, y, z);
  if (out === d.out && (out > 0) === (getBlock(x, y, z) === B.COMPARATOR_ON)) return;
  d.out = out;
  setState(x, y, z, out > 0);
  for (const [dx, dy, dz] of DIRS) R.touch(x + dx, y + dy, z + dz);       // the block in front may be a wire or piston
}
R.machineHandlers.set(B.COMPARATOR, evalComparator);
R.machineHandlers.set(B.COMPARATOR_ON, evalComparator);

// ---------- daylight, plates, hooks (polled a few times a second) ----------
const POLLED = new Set([B.COMPARATOR, B.COMPARATOR_ON, B.DAYLIGHT, B.DAYLIGHT_ON, B.STONE_PLATE, B.STONE_PLATE_ON, B.TRIPWIRE_HOOK, B.TRIPWIRE_HOOK_ON]);
const pollers = new Set();
const near = (e, x, y, z) => Math.floor(e.x) === x && Math.floor(e.z) === z && e.y > y - 0.3 && e.y < y + 1.3;
function pollOne(x, y, z, ents) {
  const id = getBlock(x, y, z);
  if (!POLLED.has(id)) return false;
  const base = familyOf(id);
  if (base === B.COMPARATOR) evalComparator(x, y, z);
  else if (base === B.DAYLIGHT) {
    const d = getData(x, y, z);
    const out = Math.round(15 * Math.max(0, Math.min(1, hooks2.daylight())));
    if (d && (d.out !== out || (out > 0) !== (id === B.DAYLIGHT_ON))) { d.out = out; setState(x, y, z, out > 0); R.touch(x, y, z); }
  } else if (base === B.STONE_PLATE) {
    const want = ents.some(e => near(e, x, y, z));
    if (want !== (id === B.STONE_PLATE_ON)) setState(x, y, z, want);
  } else if (base === B.TRIPWIRE_HOOK) {
    const want = hookTripped(x, y, z, ents);
    if (want !== (id === B.TRIPWIRE_HOOK_ON)) setState(x, y, z, want);
  }
  return true;
}
// A hook with a Tripwire line to another hook facing it: is something standing in the line?
export function hookTripped(x, y, z, ents) {
  const d = getData(x, y, z);
  if (!d) return false;
  const [dx, dy, dz] = DIRS[d.f];
  const cells = [];
  for (let k = 1; k <= 8; k++) {
    const cx = x + dx * k, cy = y + dy * k, cz = z + dz * k, id = getBlock(cx, cy, cz);
    if (id === B.TRIPWIRE) { cells.push([cx, cy, cz]); continue; }
    const od = familyOf(id) === B.TRIPWIRE_HOOK && getData(cx, cy, cz);
    if (!od || od.f !== (d.f ^ 1) || !cells.length) return false;
    return cells.some(([a, b, c]) => ents.some(e => near(e, a, b, c)));
  }
  return false;
}
// Other players standing on a plate or in a tripwire line count too, whatever their team: there is no team
// immunity (Team Battle traps catch friends and enemies alike). Spectators and other dimensions do not count.
export const playerPresence = (players, dim) => players.filter(o => !o.isMe && o.dim === dim && !o.ot && Number.isFinite(o.x) && Number.isFinite(o.y) && Number.isFinite(o.z))
  .map(o => ({ x: o.x, y: o.y, z: o.z }));
let pollT = 0;
export function update(dt) {
  pollT += dt;
  if (pollT < TICK_S) return;
  pollT = 0;
  if (!pollers.size) return;
  const ents = hooks2.entities();
  for (const k of [...pollers]) {
    const [x, y, z] = k.split(',').map(Number);
    if (!pollOne(x, y, z, ents)) pollers.delete(k);
  }
}

// ---------- target block, trapped chest ----------
export function arrowHit(x, y, z) {
  if (getBlock(x, y, z) !== B.TARGET) return false;
  setState(x, y, z, true);
  schedule(1, () => { if (getBlock(x, y, z) === B.TARGET_ON) setState(x, y, z, false); });
  return true;
}
// A container was opened by the player (trapped chests give a 1 second pulse).
export function opened(x, y, z, id) {
  if (id !== B.TRAPPED_CHEST) return;
  setState(x, y, z, true);
  schedule(1, () => setState(x, y, z, false));
}

// ---------- clocks ----------
const running = new Set();
const CLOCK_HALVES = [2, 5, 10, 20];             // ticks on and off: 0.2 s, 0.5 s, 1 s, 2 s
function startClock(x, y, z) {
  const k = key(x, y, z);
  if (running.has(k)) return;
  running.add(k);
  const step = () => {
    const id = getBlock(x, y, z);
    if (familyOf(id) !== B.CLOCK) { running.delete(k); return; }
    const d = getData(x, y, z);
    if (R.directPower(x, y, z)) setState(x, y, z, false);       // a lever or wire locks it off
    else setState(x, y, z, id === B.CLOCK);
    schedule(TICK_S * ((d && d.half) || 5), step);
  };
  schedule(TICK_S * ((getData(x, y, z) || {}).half || 5), step);
}
export function cycleClock(x, y, z) {
  const d = getData(x, y, z);
  if (!d) return 0;
  d.half = CLOCK_HALVES[(CLOCK_HALVES.indexOf(d.half) + 1) % CLOCK_HALVES.length];
  return d.half * TICK_S;
}
export function cycleRepeater(x, y, z) {
  const d = getData(x, y, z);
  if (!d) return 0;
  d.delay = (d.delay % 4) + 1;
  return d.delay;
}
export function toggleComparator(x, y, z) {
  const d = getData(x, y, z);
  if (!d) return false;
  d.sub = !d.sub;
  evalComparator(x, y, z);
  return d.sub;
}

// ---------- crafter ----------
// Crafts what the 3x3 grid holds (the recipe book of the Crafting Table), uses up one of each ingredient and
// returns the result as [id, count], or null if the grid is not a recipe.
export function craftFromSlots(slots) {
  const cells = slots.map(s => (s ? s.id : 0));
  const recipe = findRecipe(cells, 3, 'crafting');
  if (!recipe || !recipe.out) return null;
  for (const s of slots) if (s && --s.count <= 0) slots[slots.indexOf(s)] = null;
  return [recipe.out[0], recipe.out[1] || 1];
}
function fireCrafter(x, y, z, d) {
  const out = craftFromSlots(d.slots);
  if (!out) { hooks.boop(x, y, z); return; }
  const [dx, dy, dz] = DIRS[d.f];
  const target = R.containerAt(x + dx, y + dy, z + dz);
  for (let i = 0; i < out[1]; i++) {
    if (target && target.slots.some(s => !s || (s.id === out[0] && s.count < 64))) R.insertItem(target.slots, out[0]);
    else hooks.dropItem(out[0], x + dx, y + dy, z + dz, d.f);
  }
  hooks.boop(x, y, z);
}
R.machineHandlers.set(B.CRAFTER, (x, y, z) => {
  const d = getData(x, y, z);
  if (!d || !d.slots) return;
  const p = R.directPower(x, y, z);
  if (p && !d.p) fireCrafter(x, y, z, d);
  d.p = p;
});

// ---------- dispenser ----------
// Shoots arrows, places and picks up water, lights TNT with flint and steel, or drops anything else like a dropper.
// (There is no bone meal in the game yet, so no crop feeding.)
function fireDispenser(x, y, z, d) {
  const idx = d.slots.findIndex(Boolean);
  if (idx < 0) { hooks.toast('Dispenser', 'The dispenser is empty.'); return; }
  const id = d.slots[idx].id;
  const [dx, dy, dz] = DIRS[d.f];
  const fx = x + dx, fy = y + dy, fz = z + dz, ahead = getBlock(fx, fy, fz);
  const use1 = (give) => { if (--d.slots[idx].count <= 0) d.slots[idx] = null; if (give) R.insertItem(d.slots, give); };
  if (id === I.ARROW) { hooks2.shootArrow(x, y, z, d.f); use1(); return; }
  if (id === I.WATER_BUCKET && (ahead === 0 || ahead === B.LAVA)) { hooks.set(fx, fy, fz, B.WATER); use1(I.BUCKET); return; }
  if (id === I.BUCKET && ahead === B.WATER) { hooks.set(fx, fy, fz, 0); use1(I.WATER_BUCKET); return; }
  if (id === I.FLINT_STEEL && ahead === B.TNT) { hooks.ignite(fx, fy, fz, 4); return; }
  R.dropFrom(x, y, z);
}
R.machineHandlers.set(B.DISPENSER, (x, y, z) => {
  const d = getData(x, y, z);
  if (!d || !d.slots) return;
  const p = R.directPower(x, y, z);
  if (p && !d.p) fireDispenser(x, y, z, d);
  d.p = p;
});

// ---------- armour stands ----------
// Right click with armour to put it on the stand, with anything else to take the pieces back (top first).
// Returns { put: slot } (the caller uses up the held item), { take: id }, or null.
export function standInteract(x, y, z, heldId) {
  const d = R.ensureData(x, y, z);
  if (!d || !d.slots) return null;
  const a = armorOf(heldId);
  if (a && !d.slots[a.slot]) { d.slots[a.slot] = { id: heldId, count: 1 }; return { put: a.slot }; }
  const i = d.slots.findIndex(Boolean);
  if (i < 0) return null;
  const id = d.slots[i].id;
  d.slots[i] = null;
  return { take: id };
}

// ---------- bubble columns and honey ----------
// +1 in a bubble column that rises (soul sand under the water), -1 in one that sinks (magma), else 0.
export function bubbleAt(x, y, z) {
  if (getBlock(x, y, z) !== B.WATER) return 0;
  for (let k = 1; k <= 40; k++) {
    const id = getBlock(x, y - k, z);
    if (id === B.WATER) continue;
    return id === B.SOUL_SAND ? 1 : id === B.MAGMA_BLOCK ? -1 : 0;
  }
  return 0;
}
// Speed multiplier for walking on honey.
export const honeyMul = (x, y, z) => (getBlock(x, y - 1, z) === B.HONEY_BLOCK || getBlock(x, y, z) === B.HONEY_BLOCK ? 0.4 : 1);

// ---------- world loading ----------
R.clearListeners.push(() => { pending.clear(); pollers.clear(); running.clear(); });
R.loadListeners.push(() => {
  for (const [x, y, z, d] of R.dataEntries()) {
    const id = getBlock(x, y, z);
    if (POLLED.has(id)) pollers.add(key(x, y, z));
    if (familyOf(id) === B.CLOCK) startClock(x, y, z);
    if (id === B.OBSERVER_ON) setState(x, y, z, false);
    if (id === B.TARGET_ON || id === B.TRAPPED_CHEST_ON) setState(x, y, z, false);
  }
});
// Make a repeater or comparator face along the ground (they cannot look up or down).
R.placedListeners.push((x, y, z, id) => {
  const d = getData(x, y, z);
  if (d && (id === B.REPEATER || id === B.COMPARATOR || id === B.TRIPWIRE_HOOK) && (d.f === 2 || d.f === 3)) d.f = 4;
});
