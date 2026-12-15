// K1 rules with no drawing: bridges that build themselves, lifts, belts, platforms, warmth and healing caps,
// statues and wallpaper details, and which blocks a Light Switch flips. Everything takes plain functions
// (getBlock, ...) so tests can run it in Node. k1game.js plays it in the game.
import { K1_B, K1_I, TOGGLE_PAIRS, PANE_IDS } from './k1blocks.js';
import { DIR4 } from './buildblocks.js';

export const BRIDGE_MAX = 32;            // a bridge is never longer than this
export const BRIDGE_STEP = 0.3;          // seconds per plank
export const ELEVATOR_MAX = 40;          // how far a lift looks for the next pad
export const BELT_SPEED = 2.2;           // blocks per second on a conveyor
export const SLIDE_SPEED = 5;
export const ESCALATOR_SPEED = 2.4;
export const PLATFORM_STEP = 0.6;        // seconds per block for a moving platform
export const PLATFORM_RANGE = 12;        // how far it goes before turning back
export const FIRE_RANGE = 4.5;           // the fireplace warms you this close
export const FIRE_HEAL_EVERY = 4;        // seconds per half heart
export const FIRE_HEAL_CAP = 16;         // warmth never heals above 8 hearts
export const TUB_HEAL_EVERY = 3;
export const TUB_HEAL_CAP = 18;          // bubbles never heal above 9 hearts
export const SWITCH_RANGE = 7;           // a Light Switch flips lamps this close

// ---------- self-building bridges ----------
// One step of a bridge. `st` is { x, y, z, f, n }: the starter's place (the deck is one block lower, level with the
// ground), its facing, and how many planks are down. Returns { place: [x, y, z] } to put a plank there, or
// { done: true, why } when it stops: reached land, hit a wall or got to the longest length.
export function bridgeStep(st, getBlock, solid) {
  const [dx, dz] = DIR4[st.f];
  const i = st.n + 1;
  const x = st.x + dx * i, z = st.z + dz * i, deck = st.y - 1;
  if (st.n >= BRIDGE_MAX) return { done: true, why: 'long' };
  if (solid(getBlock(x, st.y, z)) || solid(getBlock(x, st.y + 1, z))) return { done: true, why: 'wall' };
  if (solid(getBlock(x, deck, z))) return { done: true, why: 'land' };
  return { place: [x, deck, z] };
}

// ---------- elevators ----------
// The y of the next Elevator Pad straight up (dir 1) or down (dir -1), or null. A pad can be used only with room above it.
export function elevatorTarget(x, y, z, dir, getBlock, solid) {
  for (let i = 1; i <= ELEVATOR_MAX; i++) {
    const ty = y + dir * i;
    if (ty < 1 || ty > 46) return null;
    if (getBlock(x, ty, z) === K1_B.ELEVATOR && !solid(getBlock(x, ty + 1, z)) && !solid(getBlock(x, ty + 2, z))) return ty;
  }
  return null;
}

// ---------- belts, escalators, slides ----------
// Push (blocks per second) from a block under the feet: conveyors and escalators go the way they face,
// slides go down (the opposite way to the stairs' high side). null when the block does not push.
export function pushOf(id, f) {
  const fd = DIR4[((f % 4) + 4) % 4];
  if (id === K1_B.CONVEYOR) return { x: fd[0] * BELT_SPEED, z: fd[1] * BELT_SPEED, hop: false };
  if (id === K1_B.ESCALATOR) return { x: fd[0] * ESCALATOR_SPEED, z: fd[1] * ESCALATOR_SPEED, hop: true };
  if (id === K1_B.SLIDE) return { x: -fd[0] * SLIDE_SPEED, z: -fd[1] * SLIDE_SPEED, hop: false };
  return null;
}

// ---------- moving platforms ----------
// Where a platform goes next. `p` is { x, y, z, f, dir (1 or -1), go (steps from home) }. Returns the new cell or null
// when blocked (then the platform turns round).
export function platformNext(p, getBlock, solid) {
  const [dx, dz] = DIR4[p.f];
  const x = p.x + dx * p.dir, z = p.z + dz * p.dir;
  if (solid(getBlock(x, p.y, z)) || solid(getBlock(x, p.y + 1, z)) || solid(getBlock(x, p.y + 2, z))) return null;
  return [x, p.y, z];
}

// ---------- warmth and bubbles ----------
export const warmthDistance = (dx, dy, dz) => Math.hypot(dx, dy * 0.7, dz);
// Half a heart every few seconds near a fire, only up to the cap. Returns the new timer and how much to heal.
export function healTick(timer, dt, near, health, cap, every, amount = 1) {
  if (!near || health >= cap) return { timer: 0, heal: 0 };
  const t = timer + dt;
  if (t < every) return { timer: t, heal: 0 };
  return { timer: 0, heal: Math.min(amount, cap - health) };
}

// ---------- the Chisel and statues ----------
export const STATUE_KINDS = ['player', 'zombie', 'skeleton', 'creeper', 'spider', 'slime', 'enderman', 'pig', 'cow', 'sheep', 'chicken', 'wolf', 'villager', 'golem', 'dragon'];
export const cycleStatue = (k, n = STATUE_KINDS.length) => (Math.max(0, Number(k) | 0) + 1) % n;
export const cleanStatue = (d, n = STATUE_KINDS.length) => ({ s: 1, k: Math.max(0, Math.min(n - 1, Number(d && d.k) | 0)), f: Math.max(0, Math.min(3, Number(d && d.f) | 0)) });
// Stone blocks the Chisel can carve (ids come from the caller's table so this file stays light).
export const canCarve = (id, carvable) => carvable.has(id);

// ---------- wallpaper ----------
export const WALL_PATTERNS = ['stripes', 'checks', 'flowers', 'stars', 'bricks', 'waves', 'hearts', 'dots'];
export const WALL_COLORS = ['#f4c8d8', '#bfe0f4', '#d8ecb8', '#f8e0a0', '#e0c8f0', '#f8c8a0'];
export const WALL_STYLES = WALL_PATTERNS.length * WALL_COLORS.length;
const FACE_KEYS = ['e', 'w', 'u', 'd', 's', 'n'];            // +x, -x, +y, -y, +z, -z
export const faceKey = (nx, ny, nz) => (nx ? (nx > 0 ? 'e' : 'w') : ny ? (ny > 0 ? 'u' : 'd') : nz > 0 ? 's' : 'n');
export const FACE_NORMALS = { e: [1, 0, 0], w: [-1, 0, 0], u: [0, 1, 0], d: [0, -1, 0], s: [0, 0, 1], n: [0, 0, -1] };
export const styleOf = (pattern, color) => pattern * WALL_COLORS.length + color;
// Details of a painted block: { wp: { e: style, n: style ... } }. Returns a new object.
export function paintFace(data, key, style) {
  const wp = { ...((data && data.wp) || {}) };
  if (FACE_KEYS.includes(key) && Number.isInteger(style) && style >= 0 && style < WALL_STYLES) wp[key] = style;
  return { ...(data || {}), wp };
}
export function cleanWall(wp) {
  const out = {};
  if (wp && typeof wp === 'object') for (const k of FACE_KEYS) { const v = wp[k]; if (Number.isInteger(v) && v >= 0 && v < WALL_STYLES) out[k] = v; }
  return Object.keys(out).length ? out : null;
}
// Tidy the K1 details of any block (from a friend or an old save): statues, fans and wallpaper. Returns null for none.
// Shape details (facing and so on) are kept so a painted stair still faces the right way.
export function cleanK1Data(id, d) {
  if (!d || typeof d !== 'object') return null;
  if (id === K1_B.STATUE) return cleanStatue(d);
  const wp = cleanWall(d.wp);
  if (!wp && id !== K1_B.CEILING_FAN) return null;
  const n = (v, max) => Math.max(0, Math.min(max, Number(v) | 0));
  const out = d.s ? { s: 1, f: n(d.f, 3), t: n(d.t, 1), o: n(d.o, 1), u: n(d.u, 1) } : {};
  if (id === K1_B.CEILING_FAN) { out.s = 1; out.o = n(d.o, 1); }
  if (wp) out.wp = wp;
  return out;
}

// ---------- switches and doors ----------
export const LAMP_PAIRS = [];             // [off, on] ids a Light Switch flips (filled by k1game.js from the game's blocks)
// The positions a switch should flip: every lamp-like block within SWITCH_RANGE (a ball, cheap: 15 x 15 x 9 checks).
export function lampsAround(x, y, z, getBlock, pairs = LAMP_PAIRS, range = SWITCH_RANGE) {
  const off = new Set(pairs.map(p => p[0])), on = new Set(pairs.map(p => p[1])), out = [];
  for (let dy = -3; dy <= 4; dy++) for (let dz = -range; dz <= range; dz++) for (let dx = -range; dx <= range; dx++) {
    if (dx * dx + dz * dz > range * range) continue;
    const id = getBlock(x + dx, y + dy, z + dz);
    if (off.has(id) || on.has(id)) out.push([x + dx, y + dy, z + dz, id]);
  }
  return out;
}
// What the lamp becomes: if any lamp near is on, everything goes off; if all are off, everything goes on.
export function switchTarget(lamps, pairs = LAMP_PAIRS) {
  const on = new Set(pairs.map(p => p[1]));
  return !lamps.some(l => on.has(l[3]));            // true = turn on
}
export const lampSwapped = (id, turnOn, pairs = LAMP_PAIRS) => { const p = pairs.find(q => q[0] === id || q[1] === id); return p ? (turnOn ? p[1] : p[0]) : id; };
export const partnerOf = id => { for (const [a, b] of TOGGLE_PAIRS) { if (id === a) return b; if (id === b) return a; } return 0; };
export const isPane = id => PANE_IDS.includes(id);
export const K1_ITEM_IDS = K1_I;

// Does a sliding door want to be open? Anything (player) within 2.2 blocks of it, in the flat plane.
export const doorWantsOpen = (door, who) => Math.hypot(door[0] + 0.5 - who.x, door[2] + 0.5 - who.z) < 2.2 && Math.abs(door[1] - who.y) < 2.5;
