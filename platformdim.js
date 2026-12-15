// The Platform World: a bright sky with no ground and a long obstacle course of floating, colourful platforms running along +X,
// like a 2D platformer. Pure functions of the seed (no Three.js), so Node tests can use them. world.js calls platformChunk.
//
// The course is LEVELS levels in a row, each harder and longer, with a checkpoint flag about every 40 blocks and a goal flag with a
// castle at the end. Everything lives in a lane: platforms are 4 blocks wide (z = Z0..Z1) and the player is kept on LANE_Z in side view.
// The side camera looks from +Z toward -Z, so +X is to the right of the screen; flags, castles and clouds are behind the lane (z < Z0).
// Every jump between two platforms is checked against the player's real jump (see PHYS and maxGap): the course is always jumpable.
import { B } from './blocks.js';

export const PLATFORM = 'platform';
export const PLATFORM_NAME = 'Platform World', PLATFORM_ICON = '🏁';
export const PLATFORM_TEXT = 'A sky of floating platforms! Run right, jump the gaps, collect coins and reach the flag at the end of each level. Press the View button to change the camera. Step back into the portal to go home.';
export const PLATFORM_LOOK = { sky: 0x8fd4ff, ambient: 0xffffff, light: 0.9, stars: false };

// The player's movement (these are the constants in main.js; test/platform.test.mjs checks that they still match).
export const PHYS = { WALK: 5.5, JUMP: 9, GRAVITY: 28, BOUNCE: 16 };
// Seconds in the air from a jump or bounce of speed v until you land dy blocks above (negative: below) where you took off. 0 if you can't get that high.
export function airtime(v, dy) {
  const disc = v * v - 2 * PHYS.GRAVITY * dy;
  return disc < 0 ? 0 : (v + Math.sqrt(disc)) / PHYS.GRAVITY;
}
const MARGIN = 1;     // blocks to spare: the player's body is 0.6 wide, and nobody jumps at exactly the last moment
// The widest gap (empty blocks between two platforms) you can always jump at height difference dy (0 = none).
export const maxGap = dy => (dy > 1 ? 0 : Math.min(3, Math.floor(PHYS.WALK * airtime(PHYS.JUMP, dy) - MARGIN)));
// The same for a jump off a Slime Block, which is one block wide and where you start from its near edge.
export const springGap = dy => (dy > 3 ? 0 : Math.max(0, Math.floor(PHYS.WALK * airtime(PHYS.BOUNCE, dy) - MARGIN)));

export const LEVELS = 6;
export const START_Y = 24, YMIN = 18, YMAX = 32;       // heights of the tops of the platforms
export const Z0 = -1, Z1 = 2, LANE_Z = 1;               // platform width in Z, and where the player stands in side view
export const PORTAL_X = 0, PORTAL_Z = -1;               // the return portal at the start (frame along Z, so you walk into it along X)
export const ARRIVAL = { x: 3.5, y: START_Y + 1, z: LANE_Z };
export const FALL_Y = 8;                                 // below this you are back at the last checkpoint (the lowest platform is YMIN - 1)
export const CP_EVERY = 30;                              // checkpoint flags about this far apart
export const HAZARD_H = 0.45;                            // the Oops Block is a low strip: you jump over it

const PALETTE = [B.CONCRETE_ORANGE, B.CONCRETE_YELLOW, B.CONCRETE_LIME, B.CONCRETE_LIGHT_BLUE, B.CONCRETE_PINK, B.CONCRETE_PURPLE,
  B.CONCRETE_CYAN, B.CONCRETE_RED, B.CONCRETE_MAGENTA, B.CONCRETE_BLUE];
const levelLength = lv => 130 + 20 * lv;

function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cache = new Map();
export function courseOf(seed) {
  seed = Math.floor(Number(seed) || 0);
  let c = cache.get(seed);
  if (!c) { c = build(seed); cache.set(seed, c); if (cache.size > 4) cache.delete(cache.keys().next().value); }
  return c;
}

function build(seed) {
  const rnd = mulberry32((seed ^ 0x51ed270b) | 0);
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const C = { seed, plats: [], boxes: [], marks: [], links: [], checkpoints: [], goals: [], levels: [], hazards: [], coins: [] };
  const taken = new Set();
  const markAt = (x, y, z, id) => { C.marks.push({ x, y, z, id }); taken.add(`${x},${y},${z}`); };
  const box = (x0, x1, y0, y1, z0, z1, id) => C.boxes.push({ x0, x1, y0, y1, z0, z1, id });
  let colour = ri(0, PALETTE.length - 1);
  const add = (x0, x1, y, kind, o = {}) => {
    const p = { n: C.plats.length, x0, x1, y, kind, z0: o.z0 ?? Z0, z1: o.z1 ?? Z1, id: o.id ?? PALETTE[colour++ % PALETTE.length], thick: o.thick ?? 2 };
    C.plats.push(p);
    return p;
  };
  const link = (a, b, kind) => C.links.push({ a: a.n, b: b.n, gap: b.x0 - a.x1 - 1, dy: b.y - a.y, kind });
  const flag = (x, y, z, h, cloth, clothId) => {                // a pole standing on the platform top y, with cloth at the top
    box(x, x, y + 1, y + h, z, z, B.FENCE);
    const c = { x0: x + 1, x1: x + cloth, y0: y + h - 1, y1: y + h, z0: z, z1: z, id: clothId };
    box(c.x0, c.x1, c.y0, c.y1, c.z0, c.z1, clothId);
    return c;
  };

  // the start: a wide platform with the return portal
  let cur = add(-3, 12, START_Y, 'start');
  for (let v = 0; v <= 4; v++) for (let u = 0; u <= 3; u++) {
    const edge = u === 0 || u === 3 || v === 0 || v === 4;
    if (edge && !(u % 3 === 0 && v % 4 === 0)) markAt(PORTAL_X, START_Y + v, PORTAL_Z + u, B.PLATFORM_FRAME);
    else if (!edge) markAt(PORTAL_X, START_Y + v, PORTAL_Z + u, B.PLATFORM_PORTAL);
  }
  C.checkpoints.push({ n: 0, x: 6.5, y: START_Y + 1, level: 1, cloth: null });
  let lastCp = 6;
  let prevKind = '';

  const yOk = y => y >= YMIN && y <= YMAX;
  const pickDy = (list, y) => { const ok = list.filter(d => yOk(y + d)); return ok.length ? ok[ri(0, ok.length - 1)] : 0; };

  for (let lv = 0; lv < LEVELS; lv++) {
    const d = lv, gapCap = Math.min(3, 1 + Math.floor((d + 1) / 2));
    const startX = lv === 0 ? 3 : cur.x0 + 4;
    const xEnd = cur.x1 + levelLength(lv);
    const gapFor = dy => ri(1, Math.max(1, Math.min(gapCap, maxGap(dy))));
    const pieces = {
      gap() {
        const dy = pickDy(d === 0 ? [-1, 0, 0, 1] : [-1, 0, 1], cur.y), g = gapFor(dy);
        const p = add(cur.x1 + g + 1, cur.x1 + g + ri(d === 0 ? 4 : 3, 6), cur.y + dy, 'run');
        link(cur, p, 'jump'); return p;
      },
      run() { const p = add(cur.x1 + 1, cur.x1 + ri(4, 7), cur.y, 'run'); link(cur, p, 'walk'); return p; },
      stairs() {
        const n = ri(2, 4), up = cur.y + n > YMAX ? false : cur.y - n < YMIN ? true : rnd() < 0.5;
        let p = cur;
        for (let i = 0; i < n; i++) { const q = add(p.x1 + 1, p.x1 + 2, p.y + (up ? 1 : -1), 'step'); link(p, q, 'jump'); p = q; }
        const end = add(p.x1 + 1, p.x1 + ri(3, 5), p.y, 'run'); link(p, end, 'walk'); return end;
      },
      stones() {
        let p = cur;
        const n = ri(3, 5);
        for (let i = 0; i < n; i++) {
          const dy = pickDy([-1, 0, 0, 1], p.y), g = gapFor(dy);
          const q = add(p.x1 + g + 1, p.x1 + g + (d < 2 ? 2 : ri(1, 2)), p.y + dy, 'stone', { thick: 1 });
          link(p, q, 'jump'); p = q;
        }
        const end = add(p.x1 + 2, p.x1 + ri(4, 6), p.y, 'run'); link(p, end, 'jump'); return end;      // a gap of 1 to a landing platform
      },
      beam() {
        const g = gapFor(0), len = ri(6, 9);
        const p = add(cur.x1 + g + 1, cur.x1 + g + len, cur.y, 'beam', { z0: 0, z1: 1, id: B.PLANKS, thick: 1 });
        link(cur, p, 'jump'); return p;
      },
      spring() {
        if (cur.y + 1 > YMAX) return null;
        const g = ri(0, 1), ledge = add(cur.x1 + g + 1, cur.x1 + g + 4, cur.y, 'spring');
        link(cur, ledge, g ? 'jump' : 'walk');
        markAt(ledge.x1, ledge.y, Z0, B.SLIME_BLOCK);
        for (let z = Z0 + 1; z <= Z1; z++) markAt(ledge.x1, ledge.y, z, B.SLIME_BLOCK);
        const dy = Math.min(ri(1, 3), YMAX - ledge.y), sg = ri(2, Math.max(2, Math.min(4, springGap(dy))));
        const p = add(ledge.x1 + sg + 1, ledge.x1 + sg + ri(4, 6), ledge.y + dy, 'run');
        link(ledge, p, 'spring'); return p;
      },
      hazard() {
        const two = d >= 2 && rnd() < 0.6, g = ri(0, 1);
        const len = two ? ri(11, 12) : ri(7, 10);
        const p = add(cur.x1 + g + 1, cur.x1 + g + len, cur.y, 'hazard');
        link(cur, p, g ? 'jump' : 'walk');
        const xs = [p.x0 + 3];
        if (two) xs.push(p.x0 + 7);
        for (const x of xs) {
          C.hazards.push({ x, y: p.y + 1 });
          for (let z = Z0; z <= Z1; z++) markAt(x, p.y + 1, z, B.OOPS_BLOCK);
        }
        return p;
      },
    };
    const weights = d === 0 ? { gap: 4, stairs: 3, run: 1, stones: 1, hazard: 1 }
      : d === 1 ? { gap: 3, stairs: 2, stones: 2, hazard: 2, spring: 2, beam: 1 }
        : { gap: 3, stairs: 1, stones: 3, hazard: 2, spring: 2, beam: 2 };
    const bag = Object.entries(weights).flatMap(([k, w]) => Array(w).fill(k));
    while (cur.x1 < xEnd) {
      if (cur.x1 - lastCp >= CP_EVERY && cur.kind !== 'hazard') {            // a checkpoint flag on a flat platform
        const g = ri(0, 1), p = add(cur.x1 + g + 1, cur.x1 + g + 6, cur.y, 'checkpoint');
        link(cur, p, g ? 'jump' : 'walk');
        const fx = p.x0 + 2, cloth = flag(fx, p.y, Z0, 3, 2, B.WOOL_RED);
        C.checkpoints.push({ n: C.checkpoints.length, x: fx + 0.5, y: p.y + 1, level: lv + 1, cloth });
        lastCp = fx; cur = p; prevKind = 'checkpoint'; continue;
      }
      let kind = bag[ri(0, bag.length - 1)];
      if (kind === prevKind && kind !== 'gap') kind = 'gap';
      cur = pieces[kind]() || pieces.gap();
      prevKind = kind;
    }
    // the goal: a long platform with a gold flag in front of a castle (behind the lane, so it is only a backdrop)
    const g = ri(0, 1), gp = add(cur.x1 + g + 1, cur.x1 + g + 16, cur.y, 'goal');
    link(cur, gp, g ? 'jump' : 'walk');
    const gx = gp.x0 + 3, y = gp.y;
    flag(gx, y, Z0, 6, 3, B.WOOL_YELLOW);
    const cx = gp.x0 + 6;
    box(cx, cx + 9, y + 1, y + 6, -9, -5, B.STONE_BRICKS);                                      // the keep
    box(cx + 3, cx + 5, y + 1, y + 3, -5, -5, B.AIR);                                           // a door
    for (let x = cx; x <= cx + 9; x += 2) box(x, x, y + 7, y + 7, -9, -5, B.STONE_BRICKS);      // battlements
    box(cx - 1, cx + 1, y + 1, y + 9, -9, -7, B.STONE_BRICKS); box(cx + 8, cx + 10, y + 1, y + 9, -9, -7, B.STONE_BRICKS);    // two towers
    box(cx, cx, y + 10, y + 10, -9, -9, B.STONE_BRICKS); box(cx + 10, cx + 10, y + 10, y + 10, -9, -9, B.STONE_BRICKS);
    box(cx + 5, cx + 5, y + 7, y + 11, -7, -7, B.FENCE); box(cx + 6, cx + 7, y + 10, y + 11, -7, -7, B.WOOL_YELLOW);
    C.goals.push({ level: lv + 1, x: gx + 0.5, y: y + 1, rx: gp.x0 + 8.5, ry: y + 1 });
    C.levels.push({ n: lv + 1, startX, goalX: gx + 0.5, coins: 0 });
    C.checkpoints.push({ n: C.checkpoints.length, x: gp.x0 + 8.5, y: y + 1, level: lv + 2, cloth: null });
    lastCp = gp.x0 + 8; cur = gp; prevKind = 'goal';
  }

  // coins: rows on the platforms and arcs over the gaps
  const coin = (x, y) => {
    const key = `${x},${y},${LANE_Z}`;
    if (taken.has(key) || x < 8) return;
    taken.add(key); C.coins.push({ x, y, z: LANE_Z });
  };
  for (const p of C.plats) {
    if (p.kind === 'start' || p.kind === 'goal' || p.kind === 'checkpoint') continue;
    if (p.kind === 'stone') coin(p.x0, p.y + 1);
    else if (rnd() < 0.7) { const a = p.x0 + 1, n = Math.min(3, p.x1 - p.x0 - 1); for (let i = 0; i < n; i++) coin(a + i, p.y + 1); }
  }
  for (const l of C.links) {
    if (l.gap < 1) continue;
    const a = C.plats[l.a], b = C.plats[l.b], top = Math.max(a.y, b.y) + (l.kind === 'spring' ? 3 : 2);
    for (let x = a.x1 + 1; x <= b.x0 - 1; x++) coin(x, top);
  }
  for (const k of C.coins) { const lv = C.levels.find(l => k.x < l.goalX) || C.levels[C.levels.length - 1]; lv.coins++; }
  return C;
}

// The level (1..LEVELS) at x, and LEVELS + 1 once the last goal is passed.
export function levelAt(course, x) {
  const i = course.levels.findIndex(l => x < l.goalX);
  return i < 0 ? course.levels.length + 1 : i + 1;
}
// Where to put the player at the start of a level (1..LEVELS).
export function levelStart(course, n) {
  n = Math.max(1, Math.min(course.levels.length, Math.floor(n) || 1));
  if (n === 1) return { x: ARRIVAL.x, y: ARRIVAL.y, z: LANE_Z };
  const g = course.goals[n - 2];
  return { x: g.rx, y: g.ry, z: LANE_Z };
}

// ---------- the chunk ----------
function puffs(seed, x0, size, put) {
  const CELL = 18;
  for (let c = Math.floor((x0 - 6) / CELL); c <= Math.floor((x0 + size + 6) / CELL); c++) {
    const rnd = mulberry32((seed * 31 + c * 7919) | 0);
    for (let i = 0; i < 2; i++) {
      const px = c * CELL + Math.floor(rnd() * CELL), py = 8 + Math.floor(rnd() * 28), pz = -16 + Math.floor(rnd() * 8), r = 2 + Math.floor(rnd() * 3);
      for (let dx = -r - 1; dx <= r + 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = 0; dy <= 1; dy++) {
        if (Math.abs(dx) + (dy ? 1 : 0) > r + 1 - Math.abs(dz)) continue;
        put(px + dx, py + dy, pz + dz, B.CLOUD);
      }
    }
  }
}

export function platformChunk(seed, x0, z0, size, put) {
  const c = courseOf(seed), x1 = x0 + size - 1, zEnd = z0 + size - 1;
  if (z0 <= -4) puffs(seed, x0, size, (x, y, z, id) => { if (x >= x0 && x <= x1 && z >= z0 && z <= zEnd) put(x, y, z, id); });
  if (z0 > Z1 || zEnd < -10) return;
  for (const p of c.plats) {
    if (p.x1 < x0 || p.x0 > x1) continue;
    for (let x = Math.max(p.x0, x0); x <= Math.min(p.x1, x1); x++) for (let z = Math.max(p.z0, z0); z <= Math.min(p.z1, zEnd); z++) {
      put(x, p.y, z, p.id);
      if (p.thick > 1) put(x, p.y - 1, z, p.id);
    }
  }
  for (const b of c.boxes) {
    if (b.x1 < x0 || b.x0 > x1) continue;
    for (let x = Math.max(b.x0, x0); x <= Math.min(b.x1, x1); x++) for (let z = Math.max(b.z0, z0); z <= Math.min(b.z1, zEnd); z++) for (let y = b.y0; y <= b.y1; y++) put(x, y, z, b.id);
  }
  for (const m of c.marks) if (m.x >= x0 && m.x <= x1 && m.z >= z0 && m.z <= zEnd) put(m.x, m.y, m.z, m.id);
  for (const k of c.coins) if (k.x >= x0 && k.x <= x1 && k.z >= z0 && k.z <= zEnd) put(k.x, k.y, k.z, B.GOLD_COIN);
}
