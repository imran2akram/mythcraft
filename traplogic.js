// K2 Traps and redstone: the rules. Spike, falling floor, net, arrow wall, flame jet and water traps, the alarm bell, laser
// tripwires, motion sensors, keypad and fingerprint locks, the teleport trap chest, turret aiming, the robot guard's targets,
// the maze, and the redstone computer blocks (memory cell, counter, number display, AND / OR / NOT / XOR gates).
// It plugs into redstone.js through its registries (power, machine handlers, defaults, flip families) and uses its timers, so
// everything is event driven. No drawing here (trapgame.js does that), so it can be tested in Node.
// Traps work on everyone (the kid decided): the placer and friends get hurt too. Locks and guards look at the team.
import { B } from './blocks.js';
import { getBlock, getData, setData, isSolid } from './world.js';
import { COUNTER_IDS, DISPLAY_IDS, FIRST_ID, LAST_ID, TRAP_HIDDEN, TRAP_DROPS } from './trapblocks.js';
import * as R from './redstone.js';

const { DIRS, schedule } = R;
export const TICK_S = 0.1;
const key = (x, y, z) => `${x},${y},${z}`;
export const isTrapBlock = id => id >= FIRST_ID && id <= LAST_ID;

// ---------- numbers: damage caps and timings (balance.js style: nothing here can one-shot anyone) ----------
export const CAPS = {
  spikes: { dmg: 3, every: 0.5 },       // at most 3 damage per half second
  flame: { dmg: 2, every: 0.5 },        // at most 2 damage per half second, and it never burns blocks or spreads fire
  arrow: { dmg: 4, every: 0.5 },        // the same arrow a Dispenser shoots (redstone2.js uses 4)
  guard: { dmg: 3, every: 1 },          // the robot guard's punch
  turret: { dmg: 0, snow: 1, every: 1.2 },   // snowballs push but do 0 damage, 1 in a Snowball Fight
};
export const NET_SECONDS = 3, WATER_SECONDS = 6, FLOOR_RESTORE = 3, FLOOR_SHAKE = 0.4, KEYPAD_SECONDS = 3, DOOR_SECONDS = 3;
export const MOTION_RANGE = 6, TURRET_RANGE = 10, GUARD_RANGE = 10, LASER_RANGE = 12, CAMERA_RANGE = 48, CHEST_JUMP = 20, MAX_GUARDS = 4;

// A damage limiter: `take(kind, who, now)` gives the damage to deal now (0 while the half second is still running).
export function makeLimiter() {
  const strong = new Map(), weak = new WeakMap();
  const store = who => (typeof who === 'object' && who !== null ? weak : strong);
  return {
    take(kind, who, now, want) {
      const cap = CAPS[kind];
      if (!cap) return 0;
      const m = store(who), rec = m.get(who) || {};
      if (rec[kind] !== undefined && now - rec[kind] < cap.every - 1e-9) return 0;
      rec[kind] = now; m.set(who, rec);
      return Math.min(want === undefined ? cap.dmg : want, cap.dmg);
    },
    clear() { strong.clear(); },
  };
}
export const snowDamage = inSnowFight => (inSnowFight ? CAPS.turret.snow : CAPS.turret.dmg);

// ---------- pure helpers ----------
// A gate faces one of the four sides (a block pointing up or down turns to face +z). Inputs are left and right, or the back for NOT.
export const horizFacing = f => (f === 0 || f === 1 || f === 4 || f === 5 ? f : 4);
export const sideDirs = f => (horizFacing(f) < 2 ? [4, 5] : [0, 1]);
export function gateLogic(kind, a, b) {
  switch (kind) {
    case 'and': return !!a && !!b;
    case 'or': return !!a || !!b;
    case 'not': return !a;
    case 'xor': return !!a !== !!b;
    default: return false;
  }
}
// May this player use something its placer locked? `d` is the block data { o: placer's device id, tm: placer's team }.
// me: { id, team, isFriend(id) }. No placer recorded means nobody is locked out.
export function canOpen(d, me) {
  if (!d || !d.o) return true;
  if (!me) return false;
  if (me.id && me.id === d.o) return true;
  if (me.isFriend && me.id !== d.o && me.isFriend(d.o)) return true;
  return !!d.tm && me.team === d.tm;
}
export const codeMatches = (d, text) => {
  const norm = s => String(s || '').trim().toLowerCase();
  return !!d && norm(text) !== '' && norm(text) === norm(d.pw);
};
// Does the body of an entity (feet x, y, z) touch the thin line through the middle of the cell (cx, cy, cz)?
export const entityHitsCell = (e, cx, cy, cz, half = 0.3) => e.x + half > cx && e.x - half < cx + 1 && e.z + half > cz && e.z - half < cz + 1
  && cy + 0.5 >= e.y && cy + 0.5 <= e.y + 1.8;
// Standing in the cell (a thin trap in the floor), or on top of it (a block).
export const inCell = (e, x, y, z) => Math.floor(e.x) === x && Math.floor(e.z) === z && e.y >= y - 0.05 && e.y <= y + 0.7;
export const onTop = (e, x, y, z) => Math.floor(e.x) === x && Math.floor(e.z) === z && e.y >= y + 0.9 && e.y <= y + 1.4;
// Yaw (as the camera uses it) for a block facing f: 0 is -z, so +z is pi.
export const facingYaw = f => [-Math.PI / 2, Math.PI / 2, 0, 0, Math.PI, 0][f] ?? 0;
export const facingPitch = f => (f === 2 ? 0.7 : f === 3 ? -0.7 : -0.15);
export function facingOfLook(lx, lz) { return Math.abs(lx) > Math.abs(lz) ? (lx > 0 ? 0 : 1) : (lz > 0 ? 4 : 5); }

const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
const rngFrom = seed => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// Where a teleport trap chest throws you: 20 blocks away at a spot with floor and room to stand, the same every time for one chest.
export function teleportSpot(x, y, z, solid, dist = CHEST_JUMP) {
  const a0 = (hash(x, y, z) % 360) * Math.PI / 180;
  for (let i = 0; i < 24; i++) {
    const a = a0 + i * 0.52, d = dist - (i >= 12 ? 1 : 0);
    const sx = Math.floor(x + 0.5 + Math.cos(a) * d), sz = Math.floor(z + 0.5 + Math.sin(a) * d);
    for (let sy = y + 8; sy >= Math.max(1, y - 12); sy--) {
      if (solid(sx, sy, sz) && !solid(sx, sy + 1, sz) && !solid(sx, sy + 2, sz)) return [sx + 0.5, sy + 1, sz + 0.5];
    }
  }
  return null;
}

// The maze: a perfect maze (one way between any two cells) on a (2cw+1) x (2ch+1) grid, true = wall. The same for one seed.
export function mazeGrid(cw = 7, ch = 7, seed = 1) {
  const W = 2 * cw + 1, H = 2 * ch + 1, rnd = rngFrom(seed);
  const g = Array.from({ length: H }, () => new Array(W).fill(true));
  const stack = [[1, 1]];
  g[1][1] = false;
  while (stack.length) {
    const [cx, cz] = stack[stack.length - 1];
    const opts = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dx, dz]) => { const nx = cx + dx, nz = cz + dz; return nx > 0 && nz > 0 && nx < W - 1 && nz < H - 1 && g[nz][nx]; });
    if (!opts.length) { stack.pop(); continue; }
    const [dx, dz] = opts[Math.floor(rnd() * opts.length)];
    g[cz + dz / 2][cx + dx / 2] = false; g[cz + dz][cx + dx] = false;
    stack.push([cx + dx, cz + dz]);
  }
  const ent = cw % 2 ? cw : cw + 1;
  g[0][ent] = false; g[H - 1][W - 1 - ent] = false;           // a door in and a door out
  return g;
}
// The wall blocks of a maze built in front of someone standing at (px, py, pz) facing the axis (dx, dz): [[x, y, z]...] three high.
export function mazeBlocks(px, py, pz, dx, dz, cw = 7, high = 3) {
  const seed = hash(px, pz, 77), g = mazeGrid(cw, cw, seed), lx = -dz, lz = dx;
  const out = [];
  for (let gz = 0; gz < g.length; gz++) for (let gx = 0; gx < g[gz].length; gx++) {
    if (!g[gz][gx]) continue;
    const wx = px + dx * (2 + gz) + lx * (gx - cw), wz = pz + dz * (2 + gz) + lz * (gx - cw);
    for (let h = 0; h < high; h++) out.push([wx, py + h, wz]);
  }
  return out;
}

// The robot guard goes for the nearest hostile mob or enemy-team player (the lists the game gives are already only those).
export function guardTarget(pos, mobs, enemies, range = GUARD_RANGE) {
  let best = null, bd = range;
  for (const [list, kind] of [[mobs, 'mob'], [enemies, 'enemy']]) {
    for (const t of list || []) {
      const d = Math.hypot(t.x - pos.x, t.y - pos.y, t.z - pos.z);
      if (d <= bd) { bd = d; best = { kind, ref: t, dist: d }; }
    }
  }
  return best;
}
// Patrol points round a post, the same every time.
export const patrolPoint = (post, i, r = 5) => ({ x: post.x + Math.cos(i * 2.1 + post.x) * r, z: post.z + Math.sin(i * 2.1 + post.z) * r });

// The nearest target a turret can aim at within range (target: { x, y, z }); null if none.
export function turretAim(tp, targets, range = TURRET_RANGE, clear = () => true) {
  let best = null, bd = range;
  for (const t of targets) {
    const d = Math.hypot(t.x - (tp.x + 0.5), t.y + 0.9 - (tp.y + 0.5), t.z - (tp.z + 0.5));
    if (d < bd && clear(tp, t)) { bd = d; best = t; }
  }
  if (!best) return null;
  const dx = best.x - (tp.x + 0.5), dy = best.y + 0.9 - (tp.y + 0.5), dz = best.z - (tp.z + 0.5), l = Math.hypot(dx, dy, dz) || 1;
  return { target: best, dir: { x: dx / l, y: dy / l, z: dz / l }, dist: bd };
}

// Block data a stranger sent: only plain small values.
export function cleanData(id, d) {
  if (!d || typeof d !== 'object') return {};
  const out = {};
  if (Number.isInteger(d.f) && d.f >= 0 && d.f <= 5) out.f = d.f;
  if (typeof d.p === 'boolean') out.p = d.p;
  if (typeof d.o === 'string' && /^[a-z0-9]{12}$/.test(d.o)) out.o = d.o;
  if (d.tm === 'r' || d.tm === 'b') out.tm = d.tm;
  if (Number.isInteger(d.n) && d.n >= 0 && d.n <= 15) out.n = d.n;
  if (typeof d.pw === 'string') out.pw = d.pw.replace(/[\u0000-\u001f\u007f<>]/g, '').slice(0, 24);
  if (Array.isArray(d.link) && d.link.length === 3 && d.link.every(Number.isInteger)) out.link = d.link;
  if (id === B.TRAP_CHEST) out.slots = new Array(27).fill(null);
  return out;
}

// ---------- hooks (trapgame.js fills these in; the defaults keep the rules working on their own, for tests) ----------
export const hooks = {
  entities: () => [],          // [{ x, y, z, key, me?, mob?, remote? }] feet positions: me and mobs can be hurt, remote players only set things off
  targets: () => [],           // [{ x, y, z, key }] what a turret may shoot (hostile mobs, and enemy players in a team game)
  hurtMe: () => {},            // (amount, { x, z }, kind)
  hurtMob: () => {},           // (entity, amount, { x, z })
  root: () => {},              // (entity, seconds): a net holds it
  shootArrow: () => {},        // (x, y, z, f): an arrow like a Dispenser's
  shootSnow: () => {},         // (x, y, z, dir, target)
  burst: () => {},             // (kind, x, y, z): a puff, shake or flame for the eyes and ears
  alarm: () => {},             // (x, y, z): the bell rings
  clear: () => true,           // (from, to): is the line free of blocks
  set: (x, y, z, id) => R.hooks.set(x, y, z, id),
};
export const setHooks = h => Object.assign(hooks, h);

// ---------- block families: an off and an on state of one block ----------
const PAIRS = [
  [B.LASER_EMITTER, B.LASER_EMITTER_ON], [B.MOTION_SENSOR, B.MOTION_SENSOR_ON], [B.KEYPAD_LOCK, B.KEYPAD_LOCK_ON],
  [B.FINGERPRINT_DOOR, B.FINGERPRINT_DOOR_OPEN], [B.MEMORY_CELL, B.MEMORY_CELL_ON],
  [B.GATE_AND, B.GATE_AND_ON], [B.GATE_OR, B.GATE_OR_ON], [B.GATE_NOT, B.GATE_NOT_ON], [B.GATE_XOR, B.GATE_XOR_ON],
];
const offOf = new Map(PAIRS.map(([a, b]) => [b, a])), onOf = new Map(PAIRS.map(([a, b]) => [a, b]));
const familyOf = id => offOf.get(id) || id;
const isOnState = id => offOf.has(id);
function setState(x, y, z, on) {
  const id = getBlock(x, y, z), base = familyOf(id), want = on ? onOf.get(base) : base;
  if (want && id !== want) hooks.set(x, y, z, want);
}
const GATE_KIND = new Map([[B.GATE_AND, 'and'], [B.GATE_OR, 'or'], [B.GATE_NOT, 'not'], [B.GATE_XOR, 'xor']]);

const defaults = (id, d) => R.extraDefaults.set(id, () => (typeof d === 'function' ? d() : { ...d }));
for (const [a, b] of PAIRS) { R.flipFamily.set(a, a); R.flipFamily.set(b, a); }
for (const id of COUNTER_IDS) R.flipFamily.set(id, COUNTER_IDS[0]);
for (const id of DISPLAY_IDS) R.flipFamily.set(id, DISPLAY_IDS[0]);
for (const [id, base] of TRAP_DROPS) R.extraDrops.set(id, base);
for (const id of TRAP_HIDDEN) R.HIDDEN_BLOCKS.add(id);

// Blocks with a facing: gates, latch, counter, laser, camera, arrow wall, turret.
const HORIZONTAL = new Set([B.MEMORY_CELL, B.MEMORY_CELL_ON, B.GATE_AND, B.GATE_AND_ON, B.GATE_OR, B.GATE_OR_ON, B.GATE_NOT, B.GATE_NOT_ON, B.GATE_XOR, B.GATE_XOR_ON, ...COUNTER_IDS]);
const FACING_IDS = [...HORIZONTAL, B.LASER_EMITTER, B.LASER_EMITTER_ON, B.SEC_CAMERA, B.ARROW_WALL, B.AUTO_TURRET];
for (const id of FACING_IDS) { R.FACING.add(id); defaults(id, { f: 4 }); }
for (const id of COUNTER_IDS) defaults(id, () => ({ f: 4, n: COUNTER_IDS.indexOf(id), p: false }));
for (const id of DISPLAY_IDS) defaults(id, {});
for (const id of [B.TRAP_SPIKES, B.FALLING_FLOOR, B.NET_TRAP, B.FLAME_JET, B.WATER_TRAP, B.ALARM_BELL, B.MOTION_SENSOR, B.MOTION_SENSOR_ON]) defaults(id, { p: false });
for (const id of [B.ARROW_WALL, B.AUTO_TURRET, B.LASER_EMITTER, B.LASER_EMITTER_ON, B.SEC_CAMERA]) defaults(id, { f: 4, p: false });
for (const id of [B.KEYPAD_LOCK, B.KEYPAD_LOCK_ON]) defaults(id, { pw: '1234' });
for (const id of [B.FINGERPRINT_DOOR, B.FINGERPRINT_DOOR_OPEN]) defaults(id, { o: '', tm: '' });
defaults(B.MONITOR, { link: null });
defaults(B.TRAP_CHEST, () => ({ slots: new Array(27).fill(null), o: '', tm: '' }));
R.extraSizes.set(B.TRAP_CHEST, 27);

// ---------- what powers what ----------
const frontOf = (sx, sy, sz, f) => [sx + DIRS[f][0], sy + DIRS[f][1], sz + DIRS[f][2]];
const isAt = (p, x, y, z) => p[0] === x && p[1] === y && p[2] === z;
const counterIndex = new Map(COUNTER_IDS.map((id, i) => [id, i]));
R.extraPower.push((id, sx, sy, sz, tx, ty, tz) => {
  if (id === B.LASER_EMITTER_ON || id === B.MOTION_SENSOR_ON || id === B.KEYPAD_LOCK_ON) return 15;     // all round
  if (id === B.MEMORY_CELL_ON || id === B.GATE_AND_ON || id === B.GATE_OR_ON || id === B.GATE_NOT_ON || id === B.GATE_XOR_ON) {
    const d = getData(sx, sy, sz);
    return d && isAt(frontOf(sx, sy, sz, horizFacing(d.f)), tx, ty, tz) ? 15 : 0;       // out of the front only
  }
  if (counterIndex.has(id)) {
    const d = getData(sx, sy, sz), n = counterIndex.get(id);
    return d && n > 0 && isAt(frontOf(sx, sy, sz, horizFacing(d.f)), tx, ty, tz) ? n : 0;   // the count is the power level
  }
  return 0;
});

// ---------- the registry of things that need looking at now and then ----------
const POLLED = new Set([B.TRAP_SPIKES, B.FALLING_FLOOR, B.NET_TRAP, B.ARROW_WALL, B.FLAME_JET, B.LASER_EMITTER, B.LASER_EMITTER_ON,
  B.MOTION_SENSOR, B.MOTION_SENSOR_ON, B.AUTO_TURRET, ...DISPLAY_IDS]);
const polled = new Set();
let clock = 0, pollT = 0;
const limiter = makeLimiter();
const readyAt = new Map();        // trap key -> clock time it may go again
const holdUntil = new Map();      // laser / motion key -> clock time it stays lit until
const lastSeen = new Map();       // entity key -> { x, y, z } at the last look (motion sensors)
const jets = new Map();           // flame jet key -> clock time the flame burns until
const restores = new Map();       // key -> [x, y, z, id]: floor blocks that are gone and come back
const floods = new Map();         // key -> [x, y, z]: water cells a trap made
const ringTimes = new Map();

R.changeListeners.push((x, y, z, old, id) => {
  if (POLLED.has(id)) polled.add(key(x, y, z)); else if (POLLED.has(old)) polled.delete(key(x, y, z));
});
// Look through the saved block data for traps (a world was loaded, or you changed dimension).
export function rescan(afterLoad = false) {
  polled.clear();
  for (const [x, y, z] of R.dataEntries()) {
    const id = getBlock(x, y, z);
    if (POLLED.has(id)) polled.add(key(x, y, z));
    if (!afterLoad) continue;
    if (id === B.KEYPAD_LOCK_ON) schedule(KEYPAD_SECONDS, () => setState(x, y, z, false));
    if (id === B.FINGERPRINT_DOOR_OPEN) closeDoorLater(x, y, z, 1);
  }
}
R.loadListeners.push(() => rescan(true));
R.clearListeners.push(() => {
  polled.clear(); readyAt.clear(); holdUntil.clear(); lastSeen.clear(); jets.clear(); restores.clear(); floods.clear(); ringTimes.clear(); limiter.clear();
  clock = 0; pollT = 0;
});

// ---------- gates, latch, counter, display ----------
const sig = (x, y, z, k) => R.signalFrom(x + DIRS[k][0], y + DIRS[k][1], z + DIRS[k][2], x, y, z);
const pending = new Set();
function evalGate(x, y, z, id) {
  const d = getData(x, y, z), base = familyOf(id), k = key(x, y, z);
  if (!d || pending.has(k)) return;
  const f = horizFacing(d.f), want = wantedGate(x, y, z, base, f);
  if (want === isOnState(id)) return;
  pending.add(k);
  schedule(TICK_S, () => {
    pending.delete(k);
    const cur = getBlock(x, y, z), dd = getData(x, y, z);
    if (!dd || familyOf(cur) !== base) return;
    setState(x, y, z, wantedGate(x, y, z, base, horizFacing(dd.f)));
    evalGate(x, y, z, getBlock(x, y, z));
  });
}
function wantedGate(x, y, z, base, f) {
  const [sa, sb] = sideDirs(f);
  if (base === B.MEMORY_CELL) {                       // the left side sets it, the right side clears it; both at once changes nothing
    const set = sig(x, y, z, sa) > 0, clear = sig(x, y, z, sb) > 0, was = isOnState(getBlock(x, y, z));
    return set && !clear ? true : clear && !set ? false : was;
  }
  const kind = GATE_KIND.get(base);
  return gateLogic(kind, kind === 'not' ? sig(x, y, z, f ^ 1) > 0 : sig(x, y, z, sa) > 0, sig(x, y, z, sb) > 0);
}
for (const [a, b] of PAIRS) if (a === B.MEMORY_CELL || GATE_KIND.has(a)) { R.machineHandlers.set(a, evalGate); R.machineHandlers.set(b, evalGate); }

// The counter adds one on each new pulse into its back, a pulse into either side sets it back to 0, and it counts 0 to 15 then starts again.
function setCount(x, y, z, n) {
  const d = getData(x, y, z);
  if (!d) return;
  d.n = n;
  hooks.set(x, y, z, COUNTER_IDS[n]);
  R.touch(x, y, z);
}
function evalCounter(x, y, z) {
  const d = getData(x, y, z);
  if (!d) return;
  const f = horizFacing(d.f), [sa, sb] = sideDirs(f);
  const back = sig(x, y, z, f ^ 1) > 0, reset = sig(x, y, z, sa) > 0 || sig(x, y, z, sb) > 0;
  const was = !!d.p;
  d.p = back;
  if (reset) { if (d.n) setCount(x, y, z, 0); }
  else if (back && !was) setCount(x, y, z, ((d.n || 0) + 1) & 15);
}
for (const id of COUNTER_IDS) R.machineHandlers.set(id, evalCounter);
export const counterValue = (x, y, z) => { const d = getData(x, y, z); return d ? d.n || 0 : 0; };

function evalDisplay(x, y, z) {
  const want = DISPLAY_IDS[Math.min(15, R.signalAt(x, y, z))];
  if (getBlock(x, y, z) !== want) hooks.set(x, y, z, want);
}
for (const id of DISPLAY_IDS) R.machineHandlers.set(id, evalDisplay);

// ---------- traps that go off by redstone (a new pulse) ----------
const edge = (x, y, z) => {
  const d = getData(x, y, z);
  if (!d) return false;
  const p = R.directPower(x, y, z), was = !!d.p;
  d.p = p;
  return p && !was;
};
const entsNear = (x, y, z, r) => hooks.entities().filter(e => (e.me || e.mob) && Math.abs(e.x - (x + 0.5)) <= r && Math.abs(e.z - (z + 0.5)) <= r && Math.abs(e.y - y) <= 3);
R.machineHandlers.set(B.FALLING_FLOOR, (x, y, z) => { if (edge(x, y, z)) collapse(x, y, z); });
R.machineHandlers.set(B.NET_TRAP, (x, y, z) => { if (edge(x, y, z)) for (const e of entsNear(x, y, z, 2.5)) hooks.root(e, NET_SECONDS); });
R.machineHandlers.set(B.ARROW_WALL, (x, y, z) => { if (edge(x, y, z)) fireArrows(x, y, z); });
R.machineHandlers.set(B.FLAME_JET, (x, y, z) => { if (edge(x, y, z)) startJet(x, y, z); });
R.machineHandlers.set(B.WATER_TRAP, (x, y, z) => { if (edge(x, y, z)) floodPit(x, y, z); });
R.machineHandlers.set(B.ALARM_BELL, (x, y, z) => { if (edge(x, y, z)) ringBell(x, y, z); });
R.machineHandlers.set(B.AUTO_TURRET, (x, y, z) => { if (edge(x, y, z)) shootForward(x, y, z); });

// Ring the bell (3 seconds between rings).
export function ringBell(x, y, z) {
  const k = key(x, y, z);
  if (clock < (ringTimes.get(k) || 0)) return false;
  ringTimes.set(k, clock + 3);
  hooks.alarm(x, y, z);
  return true;
}

// ---------- falling floors ----------
// The floor block goes (and the ones touching it, in a ripple) and comes back after 3 seconds. There is no falling-block entity in
// Mythcraft, so a collapsed floor is air for a while: the game shows dust and a rumble.
const FLOOR_MAX = 9;
export function collapse(x, y, z) {
  const k0 = key(x, y, z);
  if (getBlock(x, y, z) !== B.FALLING_FLOOR || restores.has(k0)) return 0;
  const seen = new Set([k0]), queue = [[x, y, z, 0]];
  for (let i = 0; i < queue.length && queue.length < FLOOR_MAX; i++) {
    const [cx, cy, cz, d] = queue[i];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nk = key(cx + dx, cy, cz + dz);
      if (seen.has(nk) || getBlock(cx + dx, cy, cz + dz) !== B.FALLING_FLOOR || queue.length >= FLOOR_MAX) continue;
      seen.add(nk); queue.push([cx + dx, cy, cz + dz, d + 1]);
    }
  }
  hooks.burst('shake', x, y, z);
  for (const [cx, cy, cz, d] of queue) {
    schedule(FLOOR_SHAKE + d * 0.15, () => {
      if (getBlock(cx, cy, cz) !== B.FALLING_FLOOR) return;
      restores.set(key(cx, cy, cz), [cx, cy, cz, B.FALLING_FLOOR]);
      hooks.set(cx, cy, cz, 0);
      hooks.burst('fall', cx, cy, cz);
      schedule(FLOOR_RESTORE, () => restoreFloor(cx, cy, cz));
    });
  }
  return queue.length;
}
function restoreFloor(x, y, z) {
  const k = key(x, y, z), r = restores.get(k);
  if (!r) return;
  restores.delete(k);
  if (getBlock(x, y, z) === 0) hooks.set(x, y, z, r[3]);
}

// ---------- water trap ----------
// A 3 x 3 pit, from one block under the trap to two above it: every empty cell fills with water, then drains again after 6 seconds.
export function floodPit(x, y, z) {
  const cells = [];
  for (let dy = -1; dy <= 2; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const cx = x + dx, cy = y + dy, cz = z + dz;
    if (getBlock(cx, cy, cz) === 0 && !floods.has(key(cx, cy, cz))) cells.push([cx, cy, cz]);
  }
  for (const c of cells) { floods.set(key(...c), c); hooks.set(c[0], c[1], c[2], B.WATER); }
  if (cells.length) hooks.burst('splash', x, y, z);
  schedule(WATER_SECONDS, () => { for (const c of cells) drainCell(c); });
  return cells.length;
}
function drainCell(c) {
  const k = key(...c);
  if (!floods.has(k)) return;
  floods.delete(k);
  if (getBlock(c[0], c[1], c[2]) === B.WATER) hooks.set(c[0], c[1], c[2], 0);
}

// ---------- arrow wall, flame jet, turret ----------
function lineEntities(x, y, z, f, range = 6) {
  const out = [];
  const ents = hooks.entities();
  for (let k = 1; k <= range; k++) {
    const cx = x + DIRS[f][0] * k, cy = y + DIRS[f][1] * k, cz = z + DIRS[f][2] * k;
    if (isSolid(cx, cy, cz)) break;
    for (const e of ents) if (entityHitsCell(e, cx, cy, cz, 0.45)) out.push({ e, dist: k });
  }
  return out;
}
export function fireArrows(x, y, z) {
  const d = getData(x, y, z);
  if (!d) return false;
  const f = d.f ?? 4, k = key(x, y, z);
  if (clock < (readyAt.get(k) || 0)) return false;
  readyAt.set(k, clock + 1.2);
  hooks.shootArrow(x, y, z, f);
  const me = lineEntities(x, y, z, f).find(h => h.e.me);
  if (me) schedule(me.dist / 22, () => {                    // the arrow reaches you: the same damage a Dispenser's arrow does
    const still = lineEntities(x, y, z, f).find(h => h.e.me);
    const amount = still && limiter.take('arrow', 'me', clock);
    if (amount) hooks.hurtMe(amount, { x: x + 0.5, z: z + 0.5 }, 'arrow');
  });
  return true;
}
export function startJet(x, y, z) {
  const k = key(x, y, z);
  if (clock < (readyAt.get(k) || 0)) return false;
  readyAt.set(k, clock + 3);
  jets.set(k, clock + 1);
  hooks.burst('flame', x, y, z);
  return true;
}
function burnJet(x, y, z) {
  for (const e of hooks.entities()) {
    if (!(e.me || e.mob) || Math.floor(e.x) !== x || Math.floor(e.z) !== z || e.y < y - 0.1 || e.y > y + 3) continue;
    const amount = limiter.take('flame', e.key, clock);
    if (!amount) continue;
    if (e.me) hooks.hurtMe(amount, { x: x + 0.5, z: z + 0.5 }, 'flame'); else hooks.hurtMob(e, amount, { x: x + 0.5, z: z + 0.5 });
  }
}
function shootForward(x, y, z) {
  const d = getData(x, y, z), f = d && d.f !== undefined ? d.f : 4, dir = DIRS[f];
  hooks.shootSnow(x, y, z, { x: dir[0], y: dir[1] + 0.05, z: dir[2] }, null);
}

// ---------- monitor and camera ----------
export function findCamera(mx, my, mz) {
  const d = getData(mx, my, mz);
  if (d && d.link && getBlock(d.link[0], d.link[1], d.link[2]) === B.SEC_CAMERA) return { x: d.link[0], y: d.link[1], z: d.link[2], f: (getData(d.link[0], d.link[1], d.link[2]) || {}).f ?? 4 };
  let best = null, bd = CAMERA_RANGE;
  for (const [x, y, z, cd] of R.dataEntries()) {
    if (getBlock(x, y, z) !== B.SEC_CAMERA) continue;
    const dist = Math.hypot(x - mx, y - my, z - mz);
    if (dist < bd) { bd = dist; best = { x, y, z, f: cd.f ?? 4 }; }
  }
  if (best && d) d.link = [best.x, best.y, best.z];
  return best;
}

// ---------- laser tripwires ----------
// An emitter finds the emitter that faces it along a clear line (up to 12 blocks). The beam is the cells between them.
export function laserLink(x, y, z) {
  const d = getData(x, y, z);
  if (!d) return null;
  const f = d.f ?? 4, cells = [];
  for (let k = 1; k <= LASER_RANGE; k++) {
    const cx = x + DIRS[f][0] * k, cy = y + DIRS[f][1] * k, cz = z + DIRS[f][2] * k, id = getBlock(cx, cy, cz);
    if (id === B.LASER_EMITTER || id === B.LASER_EMITTER_ON) {
      const od = getData(cx, cy, cz);
      return od && (od.f ?? 4) === (f ^ 1) && cells.length ? { x: cx, y: cy, z: cz, cells, on: id === B.LASER_EMITTER_ON || getBlock(x, y, z) === B.LASER_EMITTER_ON } : null;
    }
    if (id !== 0 && isSolid(cx, cy, cz)) return null;
    cells.push([cx, cy, cz]);
  }
  return null;
}
// Every beam to draw: [{ x0, y0, z0, x1, y1, z1, on }], each pair once.
export function laserBeams() {
  const out = [];
  for (const k of polled) {
    const [x, y, z] = k.split(',').map(Number), id = getBlock(x, y, z);
    if (id !== B.LASER_EMITTER && id !== B.LASER_EMITTER_ON) continue;
    const l = laserLink(x, y, z);
    if (l && (x < l.x || (x === l.x && (y < l.y || (y === l.y && z < l.z))))) out.push({ x0: x + 0.5, y0: y + 0.5, z0: z + 0.5, x1: l.x + 0.5, y1: l.y + 0.5, z1: l.z + 0.5, on: getBlock(x, y, z) === B.LASER_EMITTER_ON });
  }
  return out;
}

// ---------- the poll: look at the things that need to notice bodies, 10 times a second ----------
function pollOne(k, ents, moving) {
  const [x, y, z] = k.split(',').map(Number), id = getBlock(x, y, z);
  if (!POLLED.has(id)) return false;
  switch (id) {
    case B.TRAP_SPIKES:
      for (const e of ents) {
        if (!(e.me || e.mob) || !inCell(e, x, y, z)) continue;
        const amount = limiter.take('spikes', e.key, clock);
        if (!amount) continue;
        if (e.me) hooks.hurtMe(amount, { x: x + 0.5, z: z + 0.5 }, 'spikes'); else hooks.hurtMob(e, amount, { x: x + 0.5, z: z + 0.5 });
      }
      break;
    case B.FALLING_FLOOR:
      if (ents.some(e => onTop(e, x, y, z))) collapse(x, y, z);
      break;
    case B.NET_TRAP:
      if (clock >= (readyAt.get(k) || 0)) {
        const hit = ents.filter(e => (e.me || e.mob) && inCell(e, x, y, z));
        if (hit.length) { readyAt.set(k, clock + NET_SECONDS + 1); for (const e of hit) hooks.root(e, NET_SECONDS); hooks.burst('net', x, y, z); }
        else if (ents.some(e => e.remote && inCell(e, x, y, z))) { readyAt.set(k, clock + NET_SECONDS + 1); hooks.burst('net', x, y, z); }
      }
      break;
    case B.ARROW_WALL:
      if (clock >= (readyAt.get(k) || 0) && lineEntities(x, y, z, (getData(x, y, z) || {}).f ?? 4).length) fireArrows(x, y, z);
      break;
    case B.FLAME_JET:
      if (jets.has(k)) { if (clock < jets.get(k)) burnJet(x, y, z); else jets.delete(k); }
      else if (clock >= (readyAt.get(k) || 0) && ents.some(e => inCell(e, x, y, z))) startJet(x, y, z);
      break;
    case B.AUTO_TURRET:
      if (clock >= (readyAt.get(k) || 0)) {
        const aim = turretAim({ x, y, z }, hooks.targets(), TURRET_RANGE, (from, t) => hooks.clear(from, t));
        if (aim) { readyAt.set(k, clock + CAPS.turret.every); hooks.shootSnow(x, y, z, aim.dir, aim.target); }
      }
      break;
    case B.LASER_EMITTER: case B.LASER_EMITTER_ON: {
      const l = laserLink(x, y, z);
      if (l && ents.some(e => l.cells.some(c => entityHitsCell(e, c[0], c[1], c[2])))) holdUntil.set(k, clock + 0.5);
      setState(x, y, z, !!l && clock < (holdUntil.get(k) || 0));
      break;
    }
    case B.MOTION_SENSOR: case B.MOTION_SENSOR_ON:
      if (moving.some(e => Math.hypot(e.x - (x + 0.5), e.y - y, e.z - (z + 0.5)) <= MOTION_RANGE)) holdUntil.set(k, clock + 1);
      setState(x, y, z, clock < (holdUntil.get(k) || 0));
      break;
    default:
      evalDisplay(x, y, z);            // a number display follows the signal it gets
  }
  return true;
}
// Entities that moved since the last look.
function movers(ents) {
  const out = [], seen = new Set();
  for (const e of ents) {
    seen.add(e.key);
    const p = lastSeen.get(e.key);
    if (p && Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) > 0.04) out.push(e);
    lastSeen.set(e.key, { x: e.x, y: e.y, z: e.z });
  }
  for (const k of [...lastSeen.keys()]) if (!seen.has(k)) lastSeen.delete(k);
  return out;
}
export function update(dt) {
  clock += dt;
  pollT += dt;
  if (pollT < TICK_S) return;
  pollT = 0;
  if (!polled.size) { if (lastSeen.size) lastSeen.clear(); return; }
  const ents = hooks.entities(), moving = movers(ents);
  for (const k of [...polled]) if (!pollOne(k, ents, moving)) polled.delete(k);
}
export const registered = () => polled.size;

// ---------- locks ----------
// Type a code on a keypad: right opens (powers its neighbours) for 3 seconds.
export function keypadTry(x, y, z, text) {
  if (getBlock(x, y, z) !== B.KEYPAD_LOCK) return false;
  if (!codeMatches(getData(x, y, z), text)) return false;
  setState(x, y, z, true);
  schedule(KEYPAD_SECONDS, () => setState(x, y, z, false));
  return true;
}
// A fingerprint door opens for the placer, their friends and their team, then closes after 3 seconds (it waits while someone is in the doorway).
export function fingerprintTry(x, y, z, me) {
  if (getBlock(x, y, z) !== B.FINGERPRINT_DOOR) return false;
  if (!canOpen(getData(x, y, z), me)) return false;
  setState(x, y, z, true);
  closeDoorLater(x, y, z, DOOR_SECONDS);
  return true;
}
function closeDoorLater(x, y, z, seconds, tries = 0) {
  schedule(seconds, () => {
    if (getBlock(x, y, z) !== B.FINGERPRINT_DOOR_OPEN) return;
    if (tries < 20 && hooks.entities().some(e => (e.me || e.mob || e.remote) && Math.floor(e.x) === x && Math.floor(e.z) === z && e.y > y - 1.8 && e.y < y + 1)) { closeDoorLater(x, y, z, 0.5, tries + 1); return; }
    setState(x, y, z, false);
  });
}
// The teleport trap chest: someone who is not the placer or on their team is thrown 20 blocks away. Returns the spot, or null if the chest opens.
export function chestThrow(x, y, z, me) {
  if (getBlock(x, y, z) !== B.TRAP_CHEST) return null;
  if (canOpen(getData(x, y, z), me ? { id: me.id, team: me.team } : null)) return null;
  return teleportSpot(x, y, z, isSolid) || [x + 0.5, y + 21, z + 0.5];
}

// ---------- placing ----------
// The block was just placed by the player facing `look` ({ x, z }). me: { id, team }.
export function placed(x, y, z, id, look, me) {
  const d = getData(x, y, z);
  if (!d) return null;
  if (HORIZONTAL.has(id) || id === B.LASER_EMITTER || id === B.SEC_CAMERA || id === B.ARROW_WALL || id === B.AUTO_TURRET) d.f = facingOfLook(look.x, look.z);
  if (id === B.FINGERPRINT_DOOR || id === B.TRAP_CHEST) { d.o = (me && me.id) || ''; d.tm = (me && me.team) || ''; }
  if (id === B.MONITOR) findCamera(x, y, z);
  if (id === B.KEYPAD_LOCK) {
    R.hooks.prompt('🔢 Keypad code', 'Type a secret code for this lock (up to 24 letters or numbers).', '1234', text => { const dd = getData(x, y, z); if (dd && text) dd.pw = text.slice(0, 24); });
  }
  R.touch(x, y, z);
  return d;
}

// A short line for the "looking at" text.
export function describe(id, x, y, z) {
  const d = getData(x, y, z);
  if (counterIndex.has(id)) return `Counter: ${counterValue(x, y, z)} (pulses in the back count up, a pulse on a side resets)`;
  if (DISPLAY_IDS.includes(id)) return `Number Display: ${DISPLAY_IDS.indexOf(id)}`;
  if (id === B.KEYPAD_LOCK || id === B.KEYPAD_LOCK_ON) return d && d.pw ? 'Keypad Lock: right click and type the code' : 'Keypad Lock';
  if (id === B.FINGERPRINT_DOOR) return 'Fingerprint Door: opens for its placer, friends and team';
  if (id === B.MEMORY_CELL || id === B.MEMORY_CELL_ON) return 'Memory Cell: left side sets, right side clears';
  if (GATE_KIND.has(familyOf(id))) return `${GATE_KIND.get(familyOf(id)).toUpperCase()} Gate: ${GATE_KIND.get(familyOf(id)) === 'not' ? 'input at the back' : 'two inputs at the sides'}, output at the front`;
  if (id === B.MONITOR) return 'Monitor: right click to look through its camera';
  return '';
}

// ---------- saved state (the floors and water that are out of place right now) ----------
export function exportState() {
  return { restore: [...restores.values()].slice(0, 200), flood: [...floods.values()].slice(0, 200) };
}
export function importState(s) {
  if (!s || typeof s !== 'object') return;
  const ok = c => Array.isArray(c) && c.length >= 3 && c.slice(0, 3).every(Number.isInteger);
  for (const c of (Array.isArray(s.restore) ? s.restore : []).slice(0, 200)) {
    if (ok(c) && c[3] === B.FALLING_FLOOR && getBlock(c[0], c[1], c[2]) === 0) hooks.set(c[0], c[1], c[2], B.FALLING_FLOOR);      // a collapsed floor comes straight back
  }
  for (const c of (Array.isArray(s.flood) ? s.flood : []).slice(0, 200)) {
    if (ok(c) && getBlock(c[0], c[1], c[2]) === B.WATER) hooks.set(c[0], c[1], c[2], 0);                                          // trap water drains
  }
}
