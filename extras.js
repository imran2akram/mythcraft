// Fun extras: the pure rules (no Three.js, no page), so tests can run them in Node.
// Day length, skins, seasons, the winter event, golden eggs, presents, coaster tracks, water slides, trampolines,
// arcade mini-games, firework settings, planets and tunes. The things you see and hear live in extrasfx.js and extrasrides.js.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function hash(a, b, c, d = 0) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 982451653) + Math.imul(d | 0, 1597334677);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export const extrasHash = hash;

// ---------- day length (settings slider, in minutes; 4 is the normal game) ----------
export const DAY_MINUTES_DEFAULT = 4, DAY_MINUTES_MIN = 1, DAY_MINUTES_MAX = 20;
export const dayLengthSeconds = minutes => clamp(Math.round(Number(minutes) || DAY_MINUTES_DEFAULT), DAY_MINUTES_MIN, DAY_MINUTES_MAX) * 60;

// ---------- skins and capes ----------
export const SKIN_PATTERNS = ['Plain', 'Stripes', 'Dots', 'Checks', 'Stars', 'Zigzag'];
export const DEFAULT_SKIN = { skin: 'd9a477', hair: '4a2f1d', shirt: '3cb4c8', pants: '3a3a8a', sp: 0, cape: '', cp: 0 };
const HEX6 = /^[0-9a-f]{6}$/;
const hex6 = (v, d) => (typeof v === 'string' && HEX6.test(v.toLowerCase()) ? v.toLowerCase() : d);
const pat = v => (Number.isInteger(v) && v >= 0 && v < SKIN_PATTERNS.length ? v : 0);

// Make any object into a valid skin (bad colours fall back to the default).
export function cleanSkin(s) {
  s = s && typeof s === 'object' ? s : {};
  return {
    skin: hex6(s.skin, DEFAULT_SKIN.skin), hair: hex6(s.hair, DEFAULT_SKIN.hair),
    shirt: hex6(s.shirt, DEFAULT_SKIN.shirt), pants: hex6(s.pants, DEFAULT_SKIN.pants), sp: pat(s.sp),
    cape: hex6(s.cape, ''), cp: pat(s.cp),
  };
}
// Is pixel (x, y) of a 16 x 16 pattern dark? 1 stripes, 2 dots, 3 checks, 4 stars, 5 zigzag, 0 plain.
export function patternOn(p, x, y) {
  switch (p) {
    case 1: return y % 4 < 2;
    case 2: return x % 4 === 1 && y % 4 === 1;
    case 3: return (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0;
    case 4: return (x % 8 === 3 && y % 8 >= 2 && y % 8 <= 4) || (y % 8 === 3 && x % 8 >= 2 && x % 8 <= 4);
    case 5: return y % 8 === (Math.abs((x % 8) - 4) + 0) % 8 || y % 8 === ((Math.abs((x % 8) - 4)) + 1) % 8;
    default: return false;
  }
}
// The short string sent to other players: skin, hair, shirt, pants (6 hex each), shirt pattern, cape pattern,
// cape yes/no, cape colour = 33 characters.
export function encodeSkin(s) {
  s = cleanSkin(s);
  return `${s.skin}${s.hair}${s.shirt}${s.pants}${s.sp}${s.cp}${s.cape ? 1 : 0}${s.cape || '000000'}`;
}
const SKIN_RE = /^[0-9a-f]{24}[0-5][0-5][01][0-9a-f]{6}$/;
export function decodeSkin(str) {
  if (typeof str !== 'string' || !SKIN_RE.test(str)) return null;
  return cleanSkin({
    skin: str.slice(0, 6), hair: str.slice(6, 12), shirt: str.slice(12, 18), pants: str.slice(18, 24),
    sp: Number(str[24]), cp: Number(str[25]), cape: str[26] === '1' ? str.slice(27, 33) : '',
  });
}
// The `look` object that playermodel.js understands (colours as numbers).
export function skinLook(s) {
  s = cleanSkin(s);
  const n = h => parseInt(h, 16);
  const look = { skin: n(s.skin), hair: n(s.hair), shirt: n(s.shirt), pants: n(s.pants), shirtPattern: s.sp };
  if (s.cape) { look.cape = n(s.cape); look.capePattern = s.cp; }
  return look;
}

// ---------- seasons ----------
export const SEASON_DAYS = 6;                         // in-game days in one season (a year is 24 days)
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_NAMES = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
export function seasonOf(day) {
  const d = Math.max(0, Math.floor(day) || 0);
  const idx = Math.floor(d / SEASON_DAYS) % 4;
  return { idx, name: SEASONS[idx], dayIn: d % SEASON_DAYS, year: Math.floor(d / (SEASON_DAYS * 4)) };
}
const mix = (a, b, t) => {
  const ch = s => ((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t;
  return (Math.round(ch(16)) << 16) | (Math.round(ch(8)) << 8) | Math.round(ch(0));
};
// Changes a grass or leaf colour for the season. Summer is the normal game.
export function seasonTint(season, tint, leaf) {
  switch (season) {
    case 'spring': return leaf ? mix(tint, 0xf6b8da, 0.3) : mix(tint, 0xb8e070, 0.25);
    case 'autumn': return leaf ? mix(tint, 0xd8742a, 0.7) : mix(tint, 0xb89a3a, 0.55);
    case 'winter': return leaf ? mix(tint, 0xd2e2ea, 0.55) : mix(tint, 0xeaf2f6, 0.75);
    default: return tint;
  }
}

// ---------- winter holiday event (December) ----------
export const isWinterEvent = (date = new Date()) => date.getMonth() === 11;
export const eventYear = (date = new Date()) => date.getFullYear();
// One present may lie in a chunk (about 1 chunk in 5). Returns local block x and z, or null.
export function presentIn(seed, year, cx, cz) {
  if (hash(cx, cz, seed + year, 61) > 0.2) return null;
  return { lx: Math.floor(hash(cx, cz, seed, 62) * 14) + 1, lz: Math.floor(hash(cx, cz, seed, 63) * 14) + 1 };
}
// Small loot for a present: [[item id or key, count]]. `keys` names the things; main.js turns them into ids.
export const PRESENT_LOOT = [['apple', 2], ['snowball', 8], ['bread', 2], ['coal', 3], ['candy', 1], ['planks', 6], ['coins', 3], ['cookie', 3]];
export const presentLoot = (seed, cx, cz) => PRESENT_LOOT[Math.floor(hash(cx, cz, seed, 64) * PRESENT_LOOT.length)];

// ---------- golden Easter eggs ----------
export const EGG_COUNT = 10;
// 10 places, the same for a seed every time: spread round the spawn between 24 and 280 blocks away.
export function eggSpots(seed) {
  const out = [];
  for (let i = 0; i < EGG_COUNT; i++) {
    const ang = ((i + hash(i, 5, seed, 71) * 0.8) / EGG_COUNT) * Math.PI * 2;
    const r = 24 + hash(i, 6, seed, 72) * 256;
    out.push({ i, x: Math.round(Math.cos(ang) * r), z: Math.round(Math.sin(ang) * r) });
  }
  return out;
}
// Which way and how far is the nearest egg that is not found yet? `found` is a Set (or array) of egg numbers.
export function nearestEgg(seed, found, x, z) {
  const f = new Set(found);
  let best = null;
  for (const e of eggSpots(seed)) {
    if (f.has(e.i)) continue;
    const d = Math.hypot(e.x - x, e.z - z);
    if (!best || d < best.dist) best = { ...e, dist: d };
  }
  if (!best) return null;
  const a = Math.atan2(best.x - x, -(best.z - z));            // 0 = north (-z), clockwise
  const names = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  best.dir = names[Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8];
  return best;
}

// ---------- trampolines, water slides, coaster tracks ----------
// Landing speed -> the speed you bounce back with (0 = too gentle, no bounce). Holding jump adds a little.
export function bounceVelocity(vyBefore, jumpHeld = false) {
  if (vyBefore > -3) return jumpHeld ? 13 : 0;
  return clamp(-vyBefore * 1.05 + (jumpHeld ? 3 : 0), 11, 23);
}

export const DIRS4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// Which way does a water slide push someone who stands on slide cell (x, y, z) with horizontal speed (vx, vz)?
// Down a step is best, then straight on level, never back. Returns [dx, dz] or null at the end of the slide.
export function slideDir(isSlide, x, y, z, vx = 0, vz = 0) {
  const sp = Math.hypot(vx, vz);
  let best = null, bs = 0;
  for (const [dx, dz] of DIRS4) {
    const dot = sp > 0.5 ? (dx * vx + dz * vz) / sp : 0;
    if (dot < -0.5) continue;
    let s = 0;
    if (isSlide(x + dx, y - 1, z + dz)) s = 3;
    else if (isSlide(x + dx, y, z + dz)) s = 2;
    if (!s) continue;
    s += dot * 0.5;
    if (s > bs) { bs = s; best = [dx, dz]; }
  }
  return best;
}

// Roller coaster: the next cell after (x, y, z) when heading `dir` = [dx, dz]. Tries straight on (level, up, down),
// then left, then right. Returns { x, y, z, dir } or null at the end of the track.
export function nextTrack(isTrack, x, y, z, dir) {
  const [dx, dz] = dir;
  const turns = [[dx, dz], [dz, -dx], [-dz, dx]];             // straight, left, right
  for (const [tx, tz] of turns) {
    for (const dy of [0, 1, -1]) {
      if (isTrack(x + tx, y + dy, z + tz)) return { x: x + tx, y: y + dy, z: z + tz, dir: [tx, tz] };
    }
  }
  return null;
}
// The way to roll off from a track cell, the best match for a look direction.
export function startDir(isTrack, x, y, z, fx, fz) {
  let best = null, bv = -9;
  for (const d of DIRS4) {
    if (![0, 1, -1].some(dy => isTrack(x + d[0], y + dy, z + d[1]))) continue;
    const v = d[0] * fx + d[1] * fz;
    if (v > bv) { bv = v; best = d; }
  }
  return best;
}
// Cart speed (blocks per second) after dt seconds when the next step goes up (dy 1), level (0) or down (-1).
export function coasterSpeed(speed, dy, dt) {
  if (dy > 0) return Math.max(3.5, speed - 5 * dt);          // the chain lift pulls it up slowly
  if (dy < 0) return Math.min(16, speed + 9 * dt);           // gravity speeds it up
  return Math.max(3, speed - 0.6 * dt);
}

// ---------- zip lines ----------
// Two posts on the same row or column, at most 40 apart. Returns the nearest other post cell along an axis, or null.
export function zipTarget(isPost, x, y, z, dir, maxLen = 40) {
  const [dx, dz] = dir;
  for (let n = 2; n <= maxLen; n++) {
    for (let dy = -16; dy <= 16; dy++) if (isPost(x + dx * n, y + dy, z + dz * n)) return { x: x + dx * n, y: y + dy, z: z + dz * n, len: n };
  }
  return null;
}
// Height of a zip rope at fraction t from the start (a slight sag in the middle).
export const zipHeight = (y0, y1, t, len) => y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * Math.min(1.2, len * 0.03);

// ---------- firework launchers ----------
export const FIREWORK_COLORS = [0xff4040, 0xffa030, 0xffe040, 0x50e050, 0x40c8ff, 0x6a6aff, 0xd060ff, 0xffffff];
export const FIREWORK_COLOR_NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Cyan', 'Blue', 'Purple', 'White'];
export const FIREWORK_SHAPES = ['Ball', 'Ring', 'Fan'];
export const cleanLauncher = d => {
  d = d && typeof d === 'object' ? d : {};
  const int = (v, lo, hi, def) => (Number.isInteger(v) ? clamp(v, lo, hi) : def);
  return { c: int(d.c, 0, 7, 0), delay: int(d.delay, 0, 10, 0), h: int(d.h, 6, 24, 14), shape: int(d.shape, 0, 2, 0) };
};
// Points of a burst: unit vectors for a shape.
export function burstDirs(shape, n = 28) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (shape === 1) out.push([Math.cos(a), 0, Math.sin(a)]);
    else if (shape === 2) { const f = (i / (n - 1)) * 1.6 - 0.8; out.push([Math.sin(f), Math.cos(f) * 0.9, 0]); }
    else {
      const u = (i + 0.5) / n * 2 - 1, r = Math.sqrt(1 - u * u), t = i * 2.399963;
      out.push([r * Math.cos(t), u, r * Math.sin(t)]);
    }
  }
  return out;
}

// ---------- planets (the rocket) ----------
export const PLANETS = ['overworld', 'moon', 'mars'];
export const PLANET_NAMES = { overworld: 'the Earth', moon: 'the Moon', mars: 'Mars' };
export const PLANET_GRAVITY = { overworld: 1, moon: 0.3, mars: 0.38 };
export const planetGravity = dim => PLANET_GRAVITY[dim] ?? 1;
export const nextPlanet = dim => PLANETS[(PLANETS.indexOf(dim) + 1) % PLANETS.length] || 'overworld';

function noise2(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi, s), b = hash(xi + 1, zi, s), c = hash(xi, zi + 1, s), d = hash(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// Mars ground height: rolling dunes, a few tall mesas and winding canyons. Always 6 to 40.
export function marsHeight(seed, x, z) {
  let h = 21 + noise2(x / 45, z / 45, seed + 800) * 7 + noise2(x / 13, z / 13, seed + 801) * 2.5;
  const mesa = noise2(x / 70 + 40, z / 70, seed + 802);
  if (mesa > 0.72) h += (mesa - 0.72) * 55;
  const canyon = Math.abs(noise2(x / 90, z / 90, seed + 803) - 0.5);
  if (canyon < 0.035) h -= (0.035 - canyon) * 260;
  return clamp(Math.round(h), 6, 40);
}
// Fill one chunk of Mars. `put(x, y, z, id)` ignores anything outside the chunk; `ids` = { DUST, ROCK, IRON, BEDROCK, ICE }.
export function marsChunk(seed, x0, z0, size, put, ids) {
  for (let lz = 0; lz < size; lz++) for (let lx = 0; lx < size; lx++) {
    const x = x0 + lx, z = z0 + lz, h = marsHeight(seed, x, z);
    put(x, 0, z, ids.BEDROCK);
    for (let y = 1; y <= h; y++) {
      let id = y >= h - 1 ? ids.DUST : ids.ROCK;
      if (y < h - 2) {
        const r = hash(x + y * 7919, z, seed + 810);
        if (r < 0.012) id = ids.IRON;
        else if (r < 0.014 && y < 12) id = ids.DIAMOND;
      }
      put(x, y, z, id);
    }
  }
}

// ---------- arcade mini-games ----------
// Snake on a 14 x 14 board. dir is [dx, dy]. rnd() is any 0..1 source (a test can pass a fixed one).
export function snakeNew(rnd = Math.random) {
  const st = { w: 14, h: 14, snake: [[6, 7], [5, 7], [4, 7]], dir: [1, 0], next: [1, 0], food: null, score: 0, dead: false };
  snakePlaceFood(st, rnd);
  return st;
}
export function snakePlaceFood(st, rnd = Math.random) {
  const free = [];
  for (let y = 0; y < st.h; y++) for (let x = 0; x < st.w; x++) if (!st.snake.some(s => s[0] === x && s[1] === y)) free.push([x, y]);
  st.food = free.length ? free[Math.floor(rnd() * free.length) % free.length] : null;
}
export function snakeTurn(st, dx, dy) {
  if (dx === -st.dir[0] && dy === -st.dir[1]) return;       // no turning straight back
  st.next = [dx, dy];
}
export function snakeStep(st, rnd = Math.random) {
  if (st.dead) return st;
  st.dir = st.next;
  const head = [st.snake[0][0] + st.dir[0], st.snake[0][1] + st.dir[1]];
  const eats = st.food && head[0] === st.food[0] && head[1] === st.food[1];
  const body = eats ? st.snake : st.snake.slice(0, -1);
  if (head[0] < 0 || head[1] < 0 || head[0] >= st.w || head[1] >= st.h || body.some(s => s[0] === head[0] && s[1] === head[1])) { st.dead = true; return st; }
  st.snake.unshift(head);
  if (eats) { st.score++; snakePlaceFood(st, rnd); } else st.snake.pop();
  return st;
}

// Block breaker on a 160 x 120 board. Paddle moves with left/right; the ball bounces off walls, paddle and bricks.
export function breakoutNew() {
  const bricks = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) bricks.push({ x: 6 + c * 18.5, y: 10 + r * 9, w: 16, h: 7, row: r, alive: true });
  return { w: 160, h: 120, px: 80, pw: 28, bx: 80, by: 95, vx: 40, vy: -62, bricks, score: 0, lives: 3, dead: false, won: false };
}
export function breakoutStep(st, dt, move = 0) {
  if (st.dead || st.won) return st;
  st.px = clamp(st.px + move * 110 * dt, st.pw / 2, st.w - st.pw / 2);
  st.bx += st.vx * dt; st.by += st.vy * dt;
  if (st.bx < 2) { st.bx = 2; st.vx = Math.abs(st.vx); }
  if (st.bx > st.w - 2) { st.bx = st.w - 2; st.vx = -Math.abs(st.vx); }
  if (st.by < 2) { st.by = 2; st.vy = Math.abs(st.vy); }
  // paddle at the bottom (y 108 to 112): the hit point sets the angle
  if (st.vy > 0 && st.by >= 106 && st.by <= 112 && Math.abs(st.bx - st.px) <= st.pw / 2 + 2) {
    const off = (st.bx - st.px) / (st.pw / 2);
    const sp = Math.min(110, Math.hypot(st.vx, st.vy) * 1.02);
    st.vx = off * sp * 0.75; st.vy = -Math.sqrt(Math.max(100, sp * sp - st.vx * st.vx));
    st.by = 106;
  }
  for (const b of st.bricks) {
    if (!b.alive || st.bx < b.x - 2 || st.bx > b.x + b.w + 2 || st.by < b.y - 2 || st.by > b.y + b.h + 2) continue;
    b.alive = false; st.score++;
    const fromSide = Math.min(Math.abs(st.bx - b.x), Math.abs(st.bx - b.x - b.w)) < Math.min(Math.abs(st.by - b.y), Math.abs(st.by - b.y - b.h));
    if (fromSide) st.vx = -st.vx; else st.vy = -st.vy;
    break;
  }
  if (st.by > st.h + 4) {
    st.lives--;
    if (st.lives <= 0) st.dead = true;
    else { st.bx = st.px; st.by = 95; st.vx = 40; st.vy = -62; }
  }
  if (st.bricks.every(b => !b.alive)) st.won = true;
  return st;
}
// Coins for a finished game: snake 1 per 2 apples, block breaker 1 per 3 bricks (10 at most; a win adds 5).
export function arcadeCoins(game, st) {
  if (game === 'snake') return Math.min(10, Math.floor(st.score / 2));
  return Math.min(10, Math.floor(st.score / 3) + (st.won ? 5 : 0));
}

// ---------- tunes: made up in code, one short loop each, nothing copied ----------
export const TUNES = [
  { name: 'Meadow Walk', bpm: 96, root: 60, scale: [0, 2, 4, 7, 9], seed: 11 },
  { name: 'Starry Night', bpm: 70, root: 57, scale: [0, 3, 5, 7, 10], seed: 22 },
  { name: 'Brave Journey', bpm: 112, root: 62, scale: [0, 2, 3, 7, 9], seed: 33 },
  { name: 'Sleepy Cave', bpm: 58, root: 52, scale: [0, 1, 5, 7, 8], seed: 44 },
];
// A tune as notes: { melody: [[startBeat, midi, beats]], bass: [[startBeat, midi, beats]], beats }. 16 bars of 4 beats.
export function tuneNotes(index) {
  const t = TUNES[((index % TUNES.length) + TUNES.length) % TUNES.length];
  const melody = [], bass = [];
  const beats = 64;
  let pos = 2, beat = 0;
  const lens = [0.5, 0.5, 1, 1, 1.5, 2];
  while (beat < beats) {
    const bar = Math.floor(beat / 4);
    const rest = hash(bar, Math.floor(beat), t.seed, 1) < 0.14;
    const len = Math.min(beats - beat, lens[Math.floor(hash(bar, Math.floor(beat * 2), t.seed, 2) * lens.length)]);
    const step = Math.round((hash(bar, Math.floor(beat * 2), t.seed, 3) - 0.5) * 4);
    pos = clamp(pos + step, 0, t.scale.length * 2 - 1);
    if (!rest) melody.push([beat, t.root + 12 + t.scale[pos % t.scale.length] + 12 * Math.floor(pos / t.scale.length), len]);
    beat += len;
  }
  for (let b = 0; b < beats; b += 4) {
    const degree = [0, 3, 4, 2][(b / 4) % 4] % t.scale.length;
    bass.push([b, t.root - 12 + t.scale[degree], 3.5]);
  }
  return { name: t.name, bpm: t.bpm, melody, bass, beats };
}
export const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);
// Which tune to play: night and caves are calm, dimensions have their own.
export function tuneFor(dim, night) {
  if (dim === 'nether' || dim === 'end') return 3;
  if (dim === 'moon' || dim === 'mars') return 1;
  return night ? 1 : 0;
}

// ---------- vehicles ----------
export const RIDES = {
  coaster: { name: 'Roller Coaster Cart' },
  kart: { name: 'Go-kart' },
  balloon: { name: 'Hot-air Balloon' },
  sub: { name: 'Submarine' },
};
// Next ground height for a kart/rider: the highest solid top within a one-block step above `y` and a short drop below.
// `solidAt(x, y, z)` says if a block stops you. Returns the new feet y, or null if a wall blocks (more than 1 up).
export function groundStep(solidAt, x, y, z, maxUp = 1, maxDown = 3) {
  let fy = Math.floor(y + 0.001);
  if (solidAt(x, fy, z)) {
    for (let up = 1; up <= maxUp; up++) if (!solidAt(x, fy + up, z) && !solidAt(x, fy + up + 1, z)) return fy + up;
    return null;
  }
  for (let d = 1; d <= maxDown; d++) if (solidAt(x, fy - d, z)) return fy - d + 1;
  return fy - maxDown;
}
