// K9 Games and fun: the rules, with no Three.js and no DOM (tested by test/k9.test.mjs).
// Ball physics, scoring zones, arena layouts, the course timers, votes, karaoke songs, sled and kite flight.
// Layouts use local cell coordinates: u goes to the right, v goes forward, dy is up from the floor surface block (dy 0 is the floor).
// `rot` turns them to the way you face (f 0 = north / -z, 1 = east, 2 = south, 3 = west).
import { B } from './blocks.js';
import { K9_B } from './k9blocks.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- the sports and their balls ----------
export const GRAV = 22;
// r: radius, bounce: bounciness (0 to 1), roll: how fast it slows on the ground (per second), hit: top speed of a kick or a hit
export const SPORTS = {
  football: { name: 'Football', r: 0.3, bounce: 0.55, roll: 0.7, hit: 11, color: 0xf4f4f4, accent: 0x222222 },
  basketball: { name: 'Basketball', r: 0.26, bounce: 0.82, roll: 0.9, hit: 9.5, color: 0xe8761e, accent: 0x3a1a08 },
  tennis: { name: 'Tennis ball', r: 0.13, bounce: 0.78, roll: 0.8, hit: 15, color: 0xd8f040, accent: 0xffffff },
  golf: { name: 'Golf ball', r: 0.1, bounce: 0.35, roll: 1.5, hit: 16, color: 0xffffff, accent: 0xdddddd },
  bowling: { name: 'Bowling ball', r: 0.3, bounce: 0.05, roll: 0.16, hit: 9, color: 0x2a2a50, accent: 0x111111 },
};
export const SPORT_IDS = Object.keys(SPORTS);
export const MAX_BALLS = 8;

export const newBall = (kind, x, y, z) => ({ kind: SPORTS[kind] ? kind : 'football', x, y, z, vx: 0, vy: 0, vz: 0, ground: false, bounces: 0, owner: null });
export const speedOf = b => Math.hypot(b.vx, b.vz);

// How much the floor slows a ball: sand is slow, ice is fast.
export function floorMul(id) {
  if (id === B.SAND) return 6;
  if (id === B.ICE || id === B.PACKED_ICE) return 0.15;
  if (id === B.SNOW) return 2.5;
  if (id === B.WOOL || (id >= 0 && id === B.GRASS)) return 1.6;
  return 1;
}

// One physics step. `w` has solid(x, y, z), water(x, y, z) and optionally floor(x, y, z) (the block id under a cell).
export function stepBall(b, dt, w) {
  const S = SPORTS[b.kind], r = S.r;
  const cx = Math.floor(b.x), cz = Math.floor(b.z);
  const wet = !!w.water(cx, Math.floor(b.y), cz);
  b.vy -= (wet ? -7 : GRAV) * dt;
  if (wet) { const k = Math.max(0, 1 - 2.5 * dt); b.vx *= k; b.vy *= k; b.vz *= k; }
  b.ground = false;
  let ny = b.y + b.vy * dt;
  if (b.vy <= 0) {
    if (w.solid(cx, Math.floor(ny - r), cz)) {
      ny = Math.floor(ny - r) + 1 + r;
      if (b.vy < -1.3) { b.vy = -b.vy * S.bounce; b.bounces++; } else b.vy = 0;
      b.ground = true;
    }
  } else if (w.solid(cx, Math.floor(ny + r), cz)) { ny = Math.floor(ny + r) - r - 0.001; b.vy = -b.vy * 0.3; }
  if (b.vy === 0 && !b.ground && w.solid(cx, Math.floor(ny - r - 0.02), cz)) b.ground = true;
  b.y = ny;
  const nx = b.x + b.vx * dt;
  if (w.solid(Math.floor(nx + (b.vx > 0 ? r : -r)), Math.floor(b.y), cz)) b.vx = -b.vx * 0.6; else b.x = nx;
  const nz = b.z + b.vz * dt;
  if (w.solid(Math.floor(b.x), Math.floor(b.y), Math.floor(nz + (b.vz > 0 ? r : -r)))) b.vz = -b.vz * 0.6; else b.z = nz;
  if (b.ground) {
    const under = w.floor ? w.floor(Math.floor(b.x), Math.floor(b.y - r - 0.05), Math.floor(b.z)) : 0;
    const k = Math.max(0, 1 - S.roll * floorMul(under) * dt);
    b.vx *= k; b.vz *= k;
    if (Math.hypot(b.vx, b.vz) < 0.1) { b.vx = 0; b.vz = 0; }
  }
  if (b.y < -20) { b.y = 40; b.vy = 0; }       // fell out of the world
  return b;
}

// A kick from a walking player: sends the ball away from them.
export function kickBall(b, px, pz, speed) {
  const S = SPORTS[b.kind];
  let dx = b.x - px, dz = b.z - pz;
  const d = Math.hypot(dx, dz) || 1;
  dx /= d; dz /= d;
  const s = clamp(speed * 1.4 + 3.5, 4, S.hit);
  b.vx = dx * s; b.vz = dz * s;
  b.vy = b.kind === 'bowling' ? 0 : 2.5 + s * 0.12;
  return b;
}
// A hit along the look direction (left click). `power` is 0 to 1 (1 for a normal click; golf charges it).
export function hitBall(b, look, power = 1) {
  const S = SPORTS[b.kind];
  const h = Math.hypot(look.x, look.z) || 1;
  const s = 3.5 + (S.hit - 3.5) * clamp(power, 0, 1);
  b.vx = (look.x / h) * s; b.vz = (look.z / h) * s;
  b.vy = b.kind === 'bowling' ? 0 : Math.max(0.12, clamp(look.y, -0.3, 0.9) + (b.kind === 'golf' ? 0.1 : 0.3)) * s * 0.55;
  return b;
}
export const GOLF_CHARGE = 1.4;
export const golfPower = held => clamp(held / GOLF_CHARGE, 0.08, 1);

// Is the ball close enough to be hit, in front of the player? p is { x, y, z } (feet), look a direction.
export function canHit(b, p, look, reach = 3.6) {
  const dx = b.x - p.x, dy = b.y - (p.y + 1.4), dz = b.z - p.z;
  const d = Math.hypot(dx, dy, dz);
  if (d > reach) return false;
  if (d < 0.8) return true;
  return (dx * look.x + dy * look.y + dz * look.z) / d > 0.55;
}
// Is the ball touching a walking player (to kick it)?
export const touching = (b, p) => Math.hypot(b.x - p.x, b.z - p.z) < 0.55 + SPORTS[b.kind].r && b.y > p.y - 0.2 && b.y < p.y + 1.7;

// ---------- scoring zones ----------
export const inBox = (b, box) => b.x >= box.x0 && b.x < box.x1 && b.y >= box.y0 && b.y < box.y1 && b.z >= box.z0 && b.z < box.z1;
// A hoop block at cell (x, y, z): the ball must cross the rim going down, inside the ring.
export function hoopScore(prevY, b, hoop) {
  const rim = hoop.y + 0.85;
  return prevY >= rim && b.y < rim && b.vy < 0 && Math.abs(b.x - (hoop.x + 0.5)) < 0.42 && Math.abs(b.z - (hoop.z + 0.5)) < 0.42;
}
// The golf cup: the cell is open (floor block taken out). `hole` is { x, y, z } with y the floor block's height.
export const golfSunk = (b, hole) => Math.abs(b.x - (hole.x + 0.5)) < 0.36 && Math.abs(b.z - (hole.z + 0.5)) < 0.36 && b.y < hole.y + 0.95 && speedOf(b) < 9;

// ---------- bowling pins ----------
// Ten pins in a triangle at the end of the lane; `at(u, v)` turns local lane coordinates into a world { x, z }.
export function pinSpots(at, v0 = 17.5) {
  const out = [];
  for (let row = 0; row < 4; row++) for (let k = 0; k <= row; k++) out.push(at((k - row / 2) * 0.62, v0 + row * 0.55));
  return out;
}
export const newPins = (spots, y) => spots.map(s => ({ x: s.x, y, z: s.z, hx: s.x, hz: s.z, down: false, vx: 0, vz: 0 }));
// Balls and falling pins knock pins over. Returns how many pins are down.
export function bowlStep(pins, ball, dt) {
  const sp = ball ? Math.hypot(ball.vx, ball.vz) : 0;
  for (const p of pins) {
    if (!p.down && ball && sp > 0.7 && Math.hypot(p.x - ball.x, p.z - ball.z) < 0.18 + SPORTS.bowling.r && Math.abs(p.y + 0.4 - ball.y) < 0.8) {
      p.down = true; p.vx = ball.vx * 0.8 + (p.x - ball.x) * 3; p.vz = ball.vz * 0.8 + (p.z - ball.z) * 3;
    }
  }
  for (const a of pins) {
    if (!a.down || Math.hypot(a.vx, a.vz) < 0.8) continue;
    for (const p of pins) {
      if (p.down || Math.hypot(p.x - a.x, p.z - a.z) > 0.42) continue;
      p.down = true; p.vx = a.vx * 0.7 + (p.x - a.x) * 2; p.vz = a.vz * 0.7 + (p.z - a.z) * 2;
    }
  }
  for (const p of pins) if (p.down) { p.x += p.vx * dt; p.z += p.vz * dt; const k = Math.max(0, 1 - 3 * dt); p.vx *= k; p.vz *= k; }
  return pins.filter(p => p.down).length;
}
export const pinsDown = pins => pins.filter(p => p.down).length;
// Bowling: 3 racks, 2 rolls each. After a roll: what happens next.
export function bowlNext(s, down) {         // s = { rack, roll, total, last }; returns the new state and what to do
  const n = { ...s };
  const got = down - (s.last || 0);
  n.total += Math.max(0, got);
  n.last = down;
  if (down >= 10 || s.roll >= 2) {                // strike, spare or second roll: next rack
    if (s.roll === 1 && down >= 10) n.total += 3;      // strike bonus
    n.rack = s.rack + 1; n.roll = 1; n.last = 0;
    return { s: n, reset: true, over: n.rack > 3 };
  }
  n.roll = 2;
  return { s: n, reset: false, over: false };
}

// ---------- sports kit: what each arena is ----------
export const ARENAS = {
  football: { name: 'Football pitch', icon: '⚽', sport: 'football' },
  basketball: { name: 'Basketball court', icon: '🏀', sport: 'basketball' },
  tennis: { name: 'Tennis court', icon: '🎾', sport: 'tennis' },
  golf: { name: 'Golf hole', icon: '⛳', sport: 'golf' },
  bowling: { name: 'Bowling lane', icon: '🎳', sport: 'bowling' },
  track: { name: 'Racing track', icon: '🏁' },
  obstacle: { name: 'Obstacle course', icon: '🧗' },
  trampoline: { name: 'Trampoline park', icon: '🤸' },
  water: { name: 'Water park', icon: '🌊' },
  ski: { name: 'Ski slope', icon: '⛷️' },
  rink: { name: 'Ice rink', icon: '⛸️' },
  dance: { name: 'Dance floor', icon: '🪩' },
  karaoke: { name: 'Karaoke stage', icon: '🎤' },
  talent: { name: 'Talent stage', icon: '🌟' },
  fireworks: { name: 'Fireworks stage', icon: '🎆' },
  pond: { name: 'Fishing pond', icon: '🎣' },
  dive: { name: 'Diving pool', icon: '🤿' },
};
export const ARENA_IDS = Object.keys(ARENAS);
export const nextArena = (id, step = 1) => ARENA_IDS[(ARENA_IDS.indexOf(id) + step + ARENA_IDS.length) % ARENA_IDS.length] || ARENA_IDS[0];
export const cleanArena = id => (ARENAS[id] ? id : 'football');

const FWD = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// The two directions of a facing: forward and right.
export function axes(f) {
  const F = FWD[((f % 4) + 4) % 4];
  return { F, R: [-F[1], F[0]] };
}
export const facingOfLook = (lx, lz) => (Math.abs(lx) > Math.abs(lz) ? (lx > 0 ? 1 : 3) : (lz > 0 ? 2 : 0));

// Builds the list of blocks of an arena. `o` is the cell where the arena's local (0, 0) is, with o.y the floor block's height.
export function arenaPlan(type, o, f = 0) {
  type = cleanArena(type);
  const { F, R } = axes(f);
  const blocks = [];
  const cell = (u, v) => [o.x + u * R[0] + v * F[0], o.z + u * R[1] + v * F[1]];
  const at = (u, v) => { const [x, z] = cell(u, v); return { x: x + 0.5, z: z + 0.5 }; };           // centre of a cell, as a position
  const put = (u, dy, v, id) => { const [x, z] = cell(u, v); blocks.push([x, o.y + dy, z, id]); };
  const fill = (u0, u1, dy0, dy1, v0, v1, id) => { for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) for (let dy = dy0; dy <= dy1; dy++) put(u, dy, v, id); };
  // a box in world positions from local cell ranges
  const box = (u0, u1, v0, v1, dy0, dy1) => {
    const a = at(Math.min(u0, u1) - 0.5, Math.min(v0, v1) - 0.5), b = at(Math.max(u0, u1) + 0.5, Math.max(v0, v1) + 0.5);
    return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), y0: o.y + dy0, y1: o.y + dy1 + 1 };
  };
  const cellAt = (u, dy, v) => { const [x, z] = cell(u, v); return { x, y: o.y + dy, z }; };
  const info = { type, spawn: at(0, 1), floorY: o.y + 1, goals: [], hoops: [], holes: [], pins: null, checkpoints: [], balls: [] };
  let rect = { u0: -4, u1: 4, v0: 0, v1: 8 }, height = 8, found = true;
  const ballAt = (u, v) => ({ ...at(u, v), y: o.y + 1 + 0.4 });

  if (type === 'football') {
    rect = { u0: -12, u1: 12, v0: -5, v1: 35 };
    fill(-10, 10, 0, 0, 0, 30, K9_B.TURF);
    fill(-10, 10, 0, 0, 0, 0, B.WOOL); fill(-10, 10, 0, 0, 30, 30, B.WOOL); fill(-10, 10, 0, 0, 15, 15, B.WOOL);
    fill(-10, -10, 0, 0, 0, 30, B.WOOL); fill(10, 10, 0, 0, 0, 30, B.WOOL);
    for (const u of [-11, 11]) fill(u, u, 1, 2, 0, 30, B.GLASS);
    for (const [vl, out] of [[0, -1], [30, 1]]) {
      for (const u of [-11, -10, -9, -8, -7, -6, -5, -4, 4, 5, 6, 7, 8, 9, 10, 11]) fill(u, u, 1, 2, vl, vl, B.GLASS);
      for (const u of [-3, 3]) fill(u, u, 1, 3, vl, vl, B.FENCE);
      fill(-3, 3, 3, 3, vl, vl, B.WOOL);
      for (const k of [1, 2, 3]) { fill(-2, 2, 3, 3, vl + out * k, vl + out * k, K9_B.GOAL_NET); for (const u of [-3, 3]) fill(u, u, 1, 3, vl + out * k, vl + out * k, K9_B.GOAL_NET); }
      fill(-2, 2, 1, 2, vl + out * 3, vl + out * 3, K9_B.GOAL_NET);
      info.goals.push({ id: vl === 0 ? 'A' : 'B', box: box(-2, 2, vl + out, vl + out * 2, 1, 2) });
    }
    info.balls.push(ballAt(0, 15)); info.spawn = at(0, 3);
  } else if (type === 'basketball') {
    rect = { u0: -9, u1: 9, v0: -2, v1: 29 };
    fill(-7, 7, 0, 0, 0, 27, K9_B.COURT_WOOD);
    fill(-7, 7, 0, 0, 0, 0, B.WOOL); fill(-7, 7, 0, 0, 27, 27, B.WOOL); fill(-7, 7, 0, 0, 13, 13, B.WOOL);
    fill(-7, -7, 0, 0, 0, 27, B.WOOL); fill(7, 7, 0, 0, 0, 27, B.WOOL);
    for (const [vb, vp, vh] of [[0, -1, 1], [27, 28, 26]]) {
      fill(0, 0, 1, 3, vp, vp, B.FENCE);
      fill(-1, 1, 3, 4, vb, vb, B.GLASS);
      put(0, 3, vh, K9_B.HOOP);
      info.hoops.push(cellAt(0, 3, vh));
    }
    info.balls.push(ballAt(0, 13)); info.spawn = at(0, 4);
  } else if (type === 'tennis') {
    rect = { u0: -8, u1: 8, v0: -3, v1: 26 };
    fill(-5, 5, 0, 0, 0, 23, K9_B.COURT_BLUE);
    fill(-5, 5, 0, 0, 0, 0, B.WOOL); fill(-5, 5, 0, 0, 23, 23, B.WOOL); fill(-5, -5, 0, 0, 0, 23, B.WOOL); fill(5, 5, 0, 0, 0, 23, B.WOOL);
    fill(-5, 5, 0, 0, 6, 6, B.WOOL); fill(-5, 5, 0, 0, 17, 17, B.WOOL); fill(0, 0, 0, 0, 6, 17, B.WOOL);
    fill(-5, 5, 1, 1, 11, 11, K9_B.GOAL_NET);
    for (const u of [-6, 6]) fill(u, u, 1, 1, 11, 11, B.FENCE);
    info.balls.push(ballAt(0, 4)); info.spawn = at(0, 1); info.net = box(-5, 5, 11, 11, 1, 1);
  } else if (type === 'golf') {
    rect = { u0: -4, u1: 4, v0: -2, v1: 29 };
    fill(-2, 2, 0, 0, 0, 27, K9_B.TURF);
    fill(-1, 1, 0, 0, 11, 13, B.SAND);
    fill(-3, -3, 1, 1, -1, 28, B.PLANKS); fill(3, 3, 1, 1, -1, 28, B.PLANKS); fill(-3, 3, 1, 1, -1, -1, B.PLANKS); fill(-3, 3, 1, 1, 28, 28, B.PLANKS);
    fill(-3, 3, 0, 0, -1, -1, B.PLANKS); fill(-3, 3, 0, 0, 28, 28, B.PLANKS); fill(-3, -3, 0, 0, -1, 28, B.PLANKS); fill(3, 3, 0, 0, -1, 28, B.PLANKS);
    put(0, 0, 25, 0); put(0, -1, 25, B.COAL);
    fill(2, 2, 1, 3, 25, 25, B.FENCE); put(2, 3, 25, B.WOOL_RED);
    info.holes.push(cellAt(0, 0, 25)); info.balls.push({ ...at(0, 1), y: o.y + 1.2 }); info.spawn = at(0, 0); info.par = 5;
  } else if (type === 'bowling') {
    rect = { u0: -4, u1: 4, v0: -2, v1: 22 };
    fill(-1, 1, 0, 0, 0, 19, K9_B.LANE); fill(-2, -2, 0, 0, 0, 19, B.DARK_PLANKS); fill(2, 2, 0, 0, 0, 19, B.DARK_PLANKS);
    fill(-1, 1, 0, 0, 20, 20, B.DARK_PLANKS);
    fill(-3, -3, 0, 2, -1, 21, B.PLANKS); fill(3, 3, 0, 2, -1, 21, B.PLANKS); fill(-3, 3, 0, 3, 21, 21, B.PLANKS); fill(-3, 3, 0, 0, -1, -1, B.PLANKS);
    fill(-2, 2, 4, 4, 21, 21, B.PLANKS);
    info.pins = pinSpots((u, v) => at(u, v)); info.balls.push(ballAt(0, 1)); info.spawn = at(0, -0.5);
  } else if (type === 'track') {
    rect = { u0: -12, u1: 12, v0: -2, v1: 32 };
    for (let u = -10; u <= 10; u++) for (let v = 0; v <= 30; v++) {
      const hole = Math.abs(u) <= 6 && v >= 4 && v <= 26;
      put(u, 0, v, hole ? K9_B.TURF : K9_B.TRACK_TILE);
    }
    for (const [u, v] of [[8, 8], [9, 8], [8, 9], [9, 9], [-9, 20], [-8, 20], [-9, 21], [-8, 21], [3, 28], [4, 28], [3, 29], [4, 29], [5, 1], [6, 1], [5, 2], [6, 2]]) put(u, 0, v, K9_B.BOOST_PAD);
    for (let v = 0; v <= 3; v++) put(0, 0, v, v % 2 ? B.BLACK_BLOCK : B.WOOL);
    info.checkpoints = [at(8.5, 15), at(0, 28.5), at(-8.5, 15), at(0, 1.5)].map(p => ({ ...p, y: o.y + 1, r: 2.8 }));
    info.spawn = at(-2, 1.5); info.laps = 3;
    info.boosts = true;
  } else if (type === 'obstacle') {
    rect = { u0: -4, u1: 4, v0: -2, v1: 38 };
    fill(-2, 2, 0, 0, 0, 12, B.STONE_BRICKS);
    for (const v of [5, 8, 11]) fill(-2, 2, 1, 1, v, v, B.PLANKS);                        // hurdles to jump over
    fill(-2, 2, 0, 0, 13, 19, 0); fill(-2, 2, -4, -4, 13, 19, B.STONE); fill(-2, 2, -3, -1, 13, 19, B.WATER);           // a pond with stepping stones
    for (const [u, v] of [[0, 14], [-1, 16], [1, 18]]) put(u, 0, v, B.STONE_BRICKS);
    fill(-2, 2, 0, 0, 20, 20, B.STONE_BRICKS);
    fill(-2, 2, 0, 0, 21, 27, B.ICE);                                                    // an ice slide
    fill(-2, 2, 0, 0, 28, 28, B.STONE_BRICKS);
    for (let k = 1; k <= 4; k++) fill(-2, 2, 0, k, 28 + k, 28 + k, B.STONE_BRICKS);        // stairs up
    fill(-2, 2, 0, 4, 33, 36, B.STONE_BRICKS);
    fill(-1, 1, 4, 4, 35, 36, B.GOLD_BLOCK);
    info.checkpoints = [
      { ...at(0, 3), y: o.y + 1, r: 2 }, { ...at(0, 14), y: o.y + 1, r: 1.6 }, { ...at(0, 20), y: o.y + 1, r: 1.8 },
      { ...at(0, 28), y: o.y + 1, r: 1.8 }, { ...at(0, 35.5), y: o.y + 5, r: 1.8, finish: true },
    ];
    info.checkpoints[1] = { ...at(0, 12), y: o.y + 1, r: 1.6 };
    info.spawn = at(0, 1); height = 10;
  } else if (type === 'trampoline') {
    rect = { u0: -10, u1: 10, v0: -2, v1: 20 };
    fill(-8, 8, 0, 0, 0, 16, B.STONE_BRICKS);
    for (const [u0, v0] of [[-7, 1], [3, 1], [-7, 9], [3, 9]]) fill(u0, u0 + 3, 0, 0, v0, v0 + 3, B.TRAMPOLINE);
    fill(-1, 1, 0, 0, 5, 13, B.WOOL_LIGHT_BLUE);
    fill(-2, 2, 0, 3, 14, 16, B.STONE_BRICKS);
    for (const u of [-9, 9]) fill(u, u, 1, 2, 0, 16, B.FENCE);
    fill(-9, 9, 1, 2, 17, 17, B.FENCE);
    info.spawn = at(0, 1); height = 14;
  } else if (type === 'water') {
    rect = { u0: -12, u1: 12, v0: -2, v1: 26 };
    fill(-10, 10, 0, 0, 0, 24, B.SANDSTONE);
    fill(-9, 9, -3, 0, 13, 23, B.WATER); fill(-9, 9, -4, -4, 13, 23, B.POOL_TILE);
    for (let u = -10; u <= 10; u++) for (const v of [12, 24]) put(u, 0, v, B.POOL_TILE);
    for (let v = 12; v <= 24; v++) for (const u of [-10, 10]) put(u, 0, v, B.POOL_TILE);
    for (let j = 1; j <= 6; j++) fill(-1 - j, -1 - j, 0, j, 4, 4, B.PLANKS);               // the stairs up the slide tower
    fill(-8, -8, 0, 5, 4, 4, B.PLANKS);
    const slide = [[4, 6], [5, 5], [6, 4], [7, 3], [8, 2], [9, 1], [10, 0], [11, 0], [12, 0]];
    slide.forEach(([v, dy]) => { fill(-8, -8, 0, dy - 1, v, v, B.PLANKS); put(-8, dy, v, B.WATER_SLIDE); });
    info.spawn = at(0, 1); height = 12;
    info.slideTop = cellAt(-7, 7, 4);
  } else if (type === 'ski') {
    rect = { u0: -8, u1: 8, v0: -3, v1: 42 };
    for (let u = -6; u <= 6; u++) for (let v = 0; v <= 38; v++) {
      const h = Math.max(0, 12 - Math.floor(v / 3));
      fill(u, u, -1, h - 1, v, v, B.DIRT); put(u, h, v, B.SNOW);
    }
    for (const u of [-5, 5]) { fill(u, u, 13, 14, 0, 0, B.FENCE); fill(u, u, 1, 3, 38, 38, B.FENCE); put(u, 3, 38, B.WOOL_RED); }
    info.spawn = at(0, 2); info.spawnDy = 12; found = false; height = 18;
  } else if (type === 'rink') {
    rect = { u0: -11, u1: 11, v0: -3, v1: 24 };
    fill(-9, 9, 0, 0, 0, 22, B.ICE); fill(-9, 9, 0, 0, 11, 11, B.PACKED_ICE);
    for (let v = 0; v <= 22; v++) for (const u of [-10, 10]) fill(u, u, 1, 2, v, v, B.GLASS);
    for (let u = -10; u <= 10; u++) for (const v of [-1, 23]) if (!(v === -1 && Math.abs(u) <= 1)) fill(u, u, 1, 2, v, v, B.GLASS);
    for (const [u, v] of [[-10, -1], [10, -1], [-10, 23], [10, 23]]) fill(u, u, 3, 3, v, v, B.SEA_LANTERN);
    info.spawn = at(0, 1);
  } else if (type === 'dance') {
    rect = { u0: -8, u1: 8, v0: -3, v1: 16 };
    for (let u = -6; u <= 6; u++) for (let v = 0; v <= 12; v++) put(u, 0, v, [K9_B.DANCE_RED, K9_B.DANCE_BLUE, K9_B.DANCE_GREEN, K9_B.DANCE_YELLOW][(u + 6 + v) % 4]);
    for (const [u, v] of [[-7, -1], [7, -1], [-7, 13], [7, 13]]) fill(u, u, 0, 3, v, v, B.SEA_LANTERN);
    if (B.JUKEBOX) put(0, 1, 13, B.JUKEBOX);
    info.spawn = at(0, 5);
  } else if (type === 'karaoke') {
    rect = { u0: -7, u1: 7, v0: -9, v1: 7 };
    fill(-5, 5, 0, 0, 0, 5, B.PLANKS);
    put(0, 1, 2, K9_B.KARAOKE_STAGE);
    fill(-5, 5, 1, 4, 6, 6, B.WOOL_RED); for (const u of [-5, 5]) fill(u, u, 1, 4, 0, 5, B.WOOL_RED);
    for (const u of [-4, 4]) put(u, 4, 3, B.LANTERN);
    for (const v of [-3, -5, -7]) for (let u = -4; u <= 4; u += 2) put(u, 1, v, B.SLAB_PLANKS || B.PLANKS);
    info.spawn = at(0, 1); info.stage = cellAt(0, 1, 2);
  } else if (type === 'talent') {
    rect = { u0: -9, u1: 9, v0: -10, v1: 10 };
    fill(-7, 7, 0, 0, 0, 7, B.PLANKS); fill(-7, 7, 0, 0, 0, 0, B.WOOL_RED);
    put(0, 1, 3, K9_B.TALENT_STAGE);
    fill(-7, 7, 1, 5, 8, 8, B.WOOL_RED); for (const u of [-7, 7]) fill(u, u, 1, 5, 0, 7, B.WOOL_RED);
    for (const u of [-4, 0, 4]) put(u, 5, 3, B.LIGHT_WHITE || B.SEA_LANTERN);
    for (const v of [-3, -5, -7]) for (let u = -6; u <= 6; u += 2) put(u, 1, v, B.SLAB_PLANKS || B.PLANKS);
    info.spawn = at(0, 1); info.stage = cellAt(0, 1, 3);
  } else if (type === 'fireworks') {
    rect = { u0: -8, u1: 8, v0: -8, v1: 10 };
    fill(-6, 6, 0, 0, 0, 8, B.DEEPSLATE_BRICKS || B.STONE_BRICKS);
    for (const u of [-4, -2, 0, 2, 4]) { put(u, 1, 6, B.FIREWORK_LAUNCHER); info.checkpoints.push({ ...at(u, 6), y: o.y + 2, r: 1 }); }
    for (const v of [-3, -5]) for (let u = -5; u <= 5; u += 2) put(u, 1, v, B.SLAB_PLANKS || B.PLANKS);
    info.spawn = at(0, 1); info.stage = cellAt(0, 1, 6);
  } else if (type === 'pond') {
    rect = { u0: -9, u1: 9, v0: -2, v1: 19 };
    fill(-8, 8, 0, 0, 0, 16, B.SAND); fill(-6, 6, -3, 0, 3, 14, B.WATER); fill(-6, 6, -4, -4, 3, 14, B.SAND);
    for (const [u, v] of [[-7, 1], [7, 1], [-7, 16], [7, 16]]) fill(u, u, 1, 2, v, v, B.FENCE);
    info.spawn = at(0, 0.5); info.water = box(-6, 6, 3, 14, -3, 0);
  } else if (type === 'dive') {
    rect = { u0: -10, u1: 10, v0: -2, v1: 20 };
    fill(-9, 9, 0, 0, 0, 17, B.SANDSTONE);
    fill(-7, 7, -8, -8, 3, 14, B.POOL_TILE); fill(-7, 7, -7, 0, 3, 14, B.WATER);
    fill(-8, 8, -8, 0, 2, 2, B.STONE_BRICKS); fill(-8, 8, -8, 0, 15, 15, B.STONE_BRICKS);
    for (const u of [-8, 8]) fill(u, u, -8, 0, 3, 14, B.STONE_BRICKS);
    info.spawn = at(0, 1); info.diveRect = { u0: -6, u1: 6, v0: 4, v1: 13, y: o.y - 8 };
    info.treasures = [];
    info.waterBox = box(-7, 7, 3, 14, -7, 0);
  }
  info.rect = rect; info.height = height; info.found = found;
  info.world = (() => {
    const a = cell(rect.u0, rect.v0), b = cell(rect.u1, rect.v1);
    return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]) };
  })();
  info.cell = cell; info.at = at;
  return { type, blocks, info };
}

// Where the fish treasures of a diving pool are (deterministic: 6 spots on the bottom).
export function diveSpots(info, hash01, seed, n = 6) {
  const R = info.diveRect, out = [];
  for (let i = 0; i < n; i++) {
    const u = Math.round(R.u0 + hash01(seed, i, 11, 5) * (R.u1 - R.u0)), v = Math.round(R.v0 + hash01(seed, i, 13, 7) * (R.v1 - R.v0));
    const [x, z] = info.cell(u, v);
    out.push({ x, y: R.y + 1, z });
  }
  return out;
}

// ---------- timed courses (obstacle course, racing track) ----------
// state: { i: next checkpoint, lap }. Returns the new state and what happened.
export function courseStep(course, s, p) {
  const cp = course.checkpoints[s.i];
  if (!cp) return { s, event: null };
  if (Math.hypot(p.x - cp.x, p.z - cp.z) > cp.r || Math.abs(p.y - cp.y) > 2.5) return { s, event: null };
  const n = { ...s, i: s.i + 1 };
  if (n.i < course.checkpoints.length) return { s: n, event: 'checkpoint' };
  if (course.laps && s.lap + 1 < course.laps) return { s: { i: 0, lap: s.lap + 1 }, event: 'lap' };
  return { s: n, event: 'finish' };
}
// Course checkpoints for a lap race include the line again: after the last one, the next lap starts at checkpoint 0.
export const raceMessage = (lap, laps) => (lap + 1 >= laps ? 'Last lap!' : `Lap ${lap + 1} of ${laps}`);
// Coins for a finished course: faster is more.
export const courseCoins = (ms, easy, hard) => clamp(Math.round(easy - (ms / 1000 - hard) * 0.25), 5, 25);
// Fall check for the obstacle course: below the last checkpoint's floor.
export const fell = (y, cpY) => y < cpY - 0.9;

// ---------- fishing tournament and treasure dive ----------
export const FISH_MS = 180000, DIVE_MS = 90000, SHOW_MS = 90000, VOTE_MS = 25000;
export const fishPoints = (isFish) => (isFish ? 1 : 3);
export const BOOST_SPEED = 14;

// ---------- votes (fireworks contest, talent show) ----------
// votes: { voterId: performerId } (one each, never for yourself). Returns [{ id, n }] sorted, the winners first.
export function tally(votes, ids) {
  const n = Object.fromEntries(ids.map(id => [id, 0]));
  for (const [voter, to] of Object.entries(votes)) if (voter !== to && n[to] !== undefined) n[to]++;
  return ids.map(id => ({ id, n: n[id] })).sort((a, b) => b.n - a.n);
}
export const winners = rows => (rows.length && rows[0].n > 0 ? rows.filter(r => r.n === rows[0].n).map(r => r.id) : []);
// Silly judges when you play alone: three stars from 1 to 5 each, kinder when you really performed.
export function judgeStars(effort, hash01, seed) {
  return [0, 1, 2].map(j => clamp(1 + Math.floor(hash01(seed, j, 77, 3) * 3) + Math.round(clamp(effort, 0, 1) * 2), 1, 5));
}
export const JUDGES = ['Judge Waffle', 'Judge Bubbles', 'Judge Pickle'];
// Effort 0 to 1: how much of the show you did something (fireworks fired, seconds on stage).
export const effortOf = (n, goal) => clamp(n / goal, 0, 1);

// ---------- karaoke: silly songs written for Mythcraft (nothing copied from real songs) ----------
export const SONGS = [
  { name: 'The Cow Who Wore Socks', lines: ['Moo moo, I lost my socks,', 'They walked away in cardboard boxes!', 'Left sock, right sock, hop hop hop,', 'Now my hooves go flip and flop!', 'Moo moo, I found them please,', 'They were hiding in the cheese!'] },
  { name: 'Creeper Tea Party', lines: ['Sss sss, sip some tea,', 'Little creeper, come with me!', 'Pinkies up and cookies too,', 'No more boom, just peek-a-boo!', 'Sss sss, a sugar cube,', 'Dance around the crafting tube!'] },
  { name: 'Dragon Bubble Bath', lines: ['Splish splash, a dragon bath,', 'Bubbles, bubbles, ha ha ha!', 'Rubber duck is on my nose,', 'Soap goes up between my toes!', 'Whoosh, a burp of rainbow foam,', 'Now I smell just like my home!'] },
  { name: 'Pickaxe Polka', lines: ['Dig dig dig, one two three,', 'Diamonds winking up at me!', 'Left foot stomp and right foot clap,', 'Swing the pickaxe, tap tap tap!', 'Torches glow along the wall,', 'Polka, polka, dance for all!'] },
];
export const SONG_SECONDS = 3.2;
export const nextSong = i => (i + 1) % SONGS.length;
// Which line to show at a time (seconds since the start); -1 before the start and at the end.
export function lyricAt(song, t) {
  const i = Math.floor(t / SONG_SECONDS);
  return i >= 0 && i < song.lines.length ? i : -1;
}
export const songLength = song => song.lines.length * SONG_SECONDS;

// ---------- sled, skis, kite, paper plane ----------
export const SLED_MAX = 17, SKI_MUL = 1.9, SKI_PUSH = 5;
export const SNOWY = new Set([B.SNOW, B.ICE, B.PACKED_ICE]);
export const isSnowy = id => SNOWY.has(id);
// The sled: speed along its heading changes with the slope ahead (heights of the ground here and one cell ahead).
export function sledSpeed(speed, hereY, aheadY, onSnow, dt, boost = 0) {
  const slope = hereY - aheadY;                     // positive when going downhill
  let a = slope * 7 - (onSnow ? 0.35 : 5) + boost;
  if (slope < -0.4) a -= 4;                         // uphill
  const s = speed + a * dt;
  return clamp(s, 0, SLED_MAX);
}
// Skis on snow: a push downhill (blocks per second) from the slope under and ahead.
export const skiPush = (hereY, aheadY) => clamp((hereY - aheadY) * SKI_PUSH, 0, 7);

// A paper plane flies forward and sinks slowly; a better throw glides further. state: { x, y, z, vx, vy, vz, t }.
export function planeStep(s, dt) {
  s.t += dt;
  const sp = Math.hypot(s.vx, s.vz);
  const lift = sp > 3 ? 0.55 : 0.1;
  s.vy += (-GRAV * 0.34 + GRAV * 0.34 * lift * Math.min(1, sp / 9)) * dt;        // gravity minus lift
  s.vy = clamp(s.vy, -4, 3);
  const drag = Math.max(0, 1 - 0.06 * dt);
  s.vx *= drag; s.vz *= drag;
  s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
  return s;
}
export const planeThrow = (look, power = 1) => { const h = Math.hypot(look.x, look.z) || 1; return { vx: look.x / h * 9.5 * power, vz: look.z / h * 9.5 * power, vy: 1.8 + clamp(look.y, -0.2, 0.8) * 5 }; };
// Where the kite hangs: up and a little behind the way the wind blows, with a gentle sway.
export function kiteTarget(px, py, pz, t, wind) {
  return { x: px + Math.cos(wind) * 5 + Math.sin(t * 0.9) * 1.5, y: py + 10 + Math.sin(t * 1.3) * 1.2, z: pz + Math.sin(wind) * 5 + Math.cos(t * 0.7) * 1.5 };
}
export const kiteWind = day => ((Math.floor(day) * 2.399) % (Math.PI * 2));

// ---------- dance floors ----------
export const DANCE = [B.WOOL, K9_B.DANCE_RED, K9_B.DANCE_BLUE, K9_B.DANCE_GREEN, K9_B.DANCE_YELLOW].slice(1);
// On each beat the colours rotate one step: the new id of a dance floor block.
export function danceNext(id, beat) {
  const i = DANCE.indexOf(id);
  return i < 0 ? id : DANCE[(i + 1 + (beat % 2 ? 0 : 1)) % DANCE.length];
}
export const isDanceId = id => DANCE.includes(id);

// ---------- scores and saves ----------
// The numbers kept per world (in the modes save): bests of each game. Only valid numbers survive.
export function cleanBests(o) {
  const out = {};
  if (o && typeof o === 'object') for (const k of ['football', 'basket', 'golf', 'bowling', 'obstacle', 'track', 'fishing', 'dive', 'plane']) {
    const v = Number(o[k]);
    if (Number.isFinite(v) && v > 0 && v < 1e9) out[k] = Math.round(v);
  }
  return out;
}
// The arenas you built with the Sports Kit: { t, x, y, z, f } (max 24).
export function cleanArenas(list) {
  const out = [];
  for (const a of Array.isArray(list) ? list : []) {
    if (!a || !ARENAS[a.t]) continue;
    const x = Math.round(Number(a.x)), y = Math.round(Number(a.y)), z = Math.round(Number(a.z)), f = Math.round(Number(a.f));
    if (![x, y, z, f].every(Number.isFinite) || Math.abs(x) > 1e6 || Math.abs(z) > 1e6 || y < 0 || y > 255) continue;
    out.push({ t: a.t, x, y, z, f: ((f % 4) + 4) % 4 });
    if (out.length >= 24) break;
  }
  return out;
}
export const MAX_ARENAS = 24;
