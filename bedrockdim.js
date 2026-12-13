// The Bedrock Dimension (reached by the Bedrock Portal): terrain made only of bedrock, and the rules of the Bedrock Golem.
// Pure functions (no Three.js, no screen), so Node tests can use them. Height H = 48 like every dimension.
import { B } from './blocks.js';

export const BEDROCK_DIM = 'bedrock';
export const BEDROCK_NAME = 'the Bedrock Dimension', BEDROCK_TITLE = 'Bedrock Dimension', BEDROCK_ICON = '🪨';
export const BEDROCK_TEXT = 'Everything is made of bedrock, and the Bedrock Golems are as tall as the sky. Keep away from their hands! Step back into the portal to go home.';
export const BEDROCK_LOOK = { sky: 0x2b2b30, ambient: 0xdcdce8, light: 0.6, stars: false };      // dark grey sky and fog
export const BUILD_HEIGHT = 48;                                  // the same as H in world.js (a test checks it)

// ---------- terrain ----------
function hash2(x, z, s) {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise2(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi, s), b = hash2(xi + 1, zi, s), c = hash2(xi, zi + 1, s), d = hash2(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const noise3 = (x, y, z, s) => {
  const yi = Math.floor(y), f = y - yi, t = f * f * (3 - 2 * f);
  const a = noise2(x + yi * 17.3, z - yi * 9.1, s), b = noise2(x + (yi + 1) * 17.3, z - (yi + 1) * 9.1, s);
  return a + (b - a) * t;
};

// Ground height at x, z: rolling bedrock hills between 12 and 30.
export function bedrockHeight(seed, x, z) {
  const h = 16 + noise2(x / 40, z / 40, seed + 901) * 12 + noise2(x / 13, z / 13, seed + 902) * 4 - 2;
  return Math.max(12, Math.min(30, Math.floor(h)));
}
// Where to put the arrival portal near x, z: the floor to stand on.
export const bedrockFloor = (seed, x, z) => bedrockHeight(seed, Math.round(x), Math.round(z));

const CELL = 40;
// The crazy shape of a 40-block cell: { kind: 'pillars'|'arch'|'ring'|'spike', x, z, ... }.
export function featureOf(seed, cx, cz) {
  const r = hash2(cx, cz, seed + 903);
  const x = cx * CELL + 8 + Math.floor(hash2(cx, cz, seed + 904) * (CELL - 16)), z = cz * CELL + 8 + Math.floor(hash2(cx, cz, seed + 905) * (CELL - 16));
  const h = hash2(cx, cz, seed + 906);
  if (r < 0.25) return { kind: 'pillars', x, z, n: 3 + Math.floor(h * 3), top: 24 + Math.floor(h * 20) };
  if (r < 0.5) return { kind: 'arch', x, z, span: 8 + Math.floor(h * 8), top: 26 + Math.floor(h * 14), axis: h < 0.5 ? 'x' : 'z' };
  if (r < 0.75) return { kind: 'ring', x, z, R: 6 + Math.floor(h * 5), y: 30 + Math.floor(h * 8), vertical: hash2(cx, cz, seed + 907) < 0.5 };
  return { kind: 'spike', x, z, r: 4 + Math.floor(h * 4), top: 28 + Math.floor(h * 16) };
}

// The block a feature wants at an offset, shared by all shapes: mostly Bedrock, some Bedrock Bricks, a few Glowing Bedrock lamps.
const pick = (seed, x, y, z, glowChance = 0.06) => {
  const q = hash2(x + y * 31, z - y * 17, seed + 908);
  return q < glowChance ? B.GLOWING_BEDROCK : q < 0.3 ? B.BEDROCK_BRICKS : B.BEDROCK;
};

export function bedrockChunk(seed, x0, z0, size, put) {
  // ground, caves, glowing lamps
  for (let lz = 0; lz < size; lz++) for (let lx = 0; lx < size; lx++) {
    const x = x0 + lx, z = z0 + lz, h = bedrockHeight(seed, x, z);
    put(x, 0, z, B.BEDROCK);
    for (let y = 1; y <= h; y++) {
      if (y > 3 && y < h - 2 && noise3(x / 7, y / 5, z / 7, seed + 909) > 0.74) continue;      // caves
      const top = y === h;
      put(x, y, z, top ? (hash2(x, z, seed + 910) < 0.025 ? B.GLOWING_BEDROCK : B.BEDROCK) : (y === h - 1 && hash2(x, z, seed + 911) < 0.06 ? B.BEDROCK_BRICKS : B.BEDROCK));
    }
  }
  // the cells that reach into this chunk (a shape is at most about 24 blocks wide)
  const c0x = Math.floor((x0 - 26) / CELL), c1x = Math.floor((x0 + size + 26) / CELL), c0z = Math.floor((z0 - 26) / CELL), c1z = Math.floor((z0 + size + 26) / CELL);
  for (let cz = c0z; cz <= c1z; cz++) for (let cx = c0x; cx <= c1x; cx++) {
    const f = featureOf(seed, cx, cz), top = BUILD_HEIGHT - 1;
    if (f.kind === 'pillars') {
      for (let i = 0; i < f.n; i++) {
        const px = f.x + Math.floor((hash2(cx + i, cz, seed + 912) - 0.5) * 12), pz = f.z + Math.floor((hash2(cx, cz + i, seed + 913) - 0.5) * 12);
        const rad = 1 + (i % 2), ht = Math.min(top, f.top - i * 3);
        for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
          if (dx * dx + dz * dz > rad * rad + 1) continue;
          for (let y = bedrockHeight(seed, px + dx, pz + dz); y <= ht; y++) put(px + dx, y, pz + dz, y === ht && i === 0 ? B.GLOWING_BEDROCK : pick(seed, px + dx, y, pz + dz, 0.03));
        }
      }
    } else if (f.kind === 'arch') {
      const half = Math.floor(f.span / 2), ax = f.axis === 'x';
      for (const sgn of [-1, 1]) {
        const px = f.x + (ax ? sgn * half : 0), pz = f.z + (ax ? 0 : sgn * half);
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let y = bedrockHeight(seed, px + dx, pz + dz); y <= f.top; y++) put(px + dx, y, pz + dz, pick(seed, px + dx, y, pz + dz, 0.03));
      }
      for (let u = -half; u <= half; u++) {              // the curved beam across the top
        const lift = Math.round((1 - (u / half) ** 2) * 3);
        for (let w = -1; w <= 1; w++) for (let t = 0; t < 2; t++) put(f.x + (ax ? u : w), Math.min(top, f.top + lift - t), f.z + (ax ? w : u), u === 0 ? B.GLOWING_BEDROCK : pick(seed, u, t, w, 0.04));
      }
    } else if (f.kind === 'ring') {
      const R = f.R;
      for (let a = -R - 2; a <= R + 2; a++) for (let b = -R - 2; b <= R + 2; b++) {
        const d = Math.hypot(a, b);
        if (Math.abs(d - R) > 1.5) continue;
        for (let t = 0; t < 2; t++) {
          const y = Math.min(top, f.vertical ? f.y + b : f.y + t), px = f.x + a, pz = f.z + (f.vertical ? t : b);
          if (y < 4) continue;
          put(px, y, pz, (a + b) % 5 === 0 ? B.GLOWING_BEDROCK : pick(seed, px, y, pz, 0.02));
        }
      }
    } else {                                              // a spike: a bedrock cone
      for (let dx = -f.r; dx <= f.r; dx++) for (let dz = -f.r; dz <= f.r; dz++) {
        const d = Math.hypot(dx, dz);
        if (d > f.r) continue;
        const ht = Math.min(top, Math.floor(f.top * (1 - d / f.r)));
        for (let y = bedrockHeight(seed, f.x + dx, f.z + dz); y <= ht; y++) put(f.x + dx, y, f.z + dz, y === ht && d < 1 ? B.GLOWING_BEDROCK : pick(seed, f.x + dx, y, f.z + dz, 0.03));
      }
    }
  }
}

// Every block the generator can make (for tests): the bedrock family.
export const bedrockFamily = () => [B.BEDROCK, B.GLOWING_BEDROCK, B.BEDROCK_BRICKS];

// ---------- the Bedrock Golem ----------
export const GOLEM_HEIGHT = BUILD_HEIGHT;     // as tall as the maximum build height
export const GOLEM_HALF = 3;                  // half the width of its body
export const GOLEM_REACH = 5;                 // its hands only reach 5 blocks (measured from the edge of its body)
export const GOLEM_ARM_SPAN = 30;             // its hands only reach up this high above its feet
export const GOLEM_CAP = 3;                   // never more than 3 at a time
export const GOLEM_HP = 400;
export const GOLEM_HEARTS = '1,000,000,000,000,000,000,000';       // "1 million quadrillion hearts" (1,000,000 x 10^15)
export const BIG_HIT = 12;                    // damage (6 hearts) of a hit against a player in full Bedrock Armour
export const GOLEM_WINDUP = 1.4;              // seconds the arm is raised before it comes down (walk out of reach!)
export const GOLEM_COOLDOWN = 3.5;
export const hitMessage = () => `The Bedrock Golem hit you for ${GOLEM_HEARTS} hearts!`;

// hd: sideways distance from the middle of the golem to the player; dy: player's feet above the golem's feet.
export const golemCanReach = (hd, dy) => hd - GOLEM_HALF <= GOLEM_REACH && dy > -3 && dy < GOLEM_ARM_SPAN;

// A worn piece is { tier, unbreakable } (or null). Bedrock tier or anything unbreakable (better or equal) survives.
export const armourSurvives = p => !!p && (p.tier === 'bedrock' || p.unbreakable === true);
// What a golem hit does: the indexes of the pieces that break, and then 'kill' (an instant defeat) or 'big' (a big hit)
// when all four pieces are Bedrock (or better) armour.
export function golemStrike(worn) {
  const broken = [];
  worn.forEach((p, i) => { if (p && !armourSurvives(p)) broken.push(i); });
  const full = worn.length === 4 && worn.every(armourSurvives);
  return { broken, full, outcome: full ? 'big' : 'kill' };
}
// A tool or weapon is { tier, bedrock, unbreakable } (or null for a fist). Bedrock tier (6) or better is safe, everything else shatters.
export const toolIsBedrock = t => !!t && (t.bedrock === true || t.unbreakable === true || t.tier >= 6);
export const weaponShatters = t => !!t && !toolIsBedrock(t);
// Only Bedrock tools hurt a golem; a fist or anything else does nothing.
export const golemTakesHit = toolIsBedrock;

// Where a golem may come from: 3 at most, and not on top of another.
export const canSpawnGolem = (count, nearestOther) => count < GOLEM_CAP && nearestOther > 50;
