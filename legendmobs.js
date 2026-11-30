// Mobs for the Legends update: the Ice Dragon, pirates, the goblin shopkeeper, friendly ghosts, the Giant Slime
// (and its children), moon bunnies and tiny aliens. No imports, so Node tests can load it.
// mobs.js adds LEGEND_MOBS to its list and calls `legendStep` for the ones that move in their own way.
// Model parts: [width, height, depth, x, y, z, color]. Origin is the feet.

function humanoid(skin, shirt, pants, arm = skin) {
  return [
    [0.5, 0.5, 0.5, 0, 1.7, 0, skin],
    [0.5, 0.75, 0.25, 0, 1.125, 0, shirt],
    [0.2, 0.75, 0.2, -0.35, 1.125, 0, arm],
    [0.2, 0.75, 0.2, 0.35, 1.125, 0, arm],
    [0.22, 0.75, 0.22, -0.13, 0.375, 0, pants],
    [0.22, 0.75, 0.22, 0.13, 0.375, 0, pants],
  ];
}
const pirateHat = [[0.66, 0.12, 0.66, 0, 2.02, 0, 0x15151a], [0.4, 0.14, 0.4, 0, 2.14, 0, 0x15151a], [0.14, 0.14, 0.04, 0, 2.1, 0.22, 0xf0f0f0]];

// A slime of any size: a cube with a darker middle and two eyes.
const slimeParts = (s, c1, c2) => [
  [s, s, s, 0, s / 2, 0, c1], [s * 0.6, s * 0.6, s * 0.6, 0, s / 2, 0, c2],
  [s * 0.14, s * 0.14, s * 0.05, -s * 0.22, s * 0.62, s / 2 + 0.01, 0x14301a], [s * 0.14, s * 0.14, s * 0.05, s * 0.22, s * 0.62, s / 2 + 0.01, 0x14301a],
];

export const LEGEND_MOBS = {
  // The Ice Dragon: lives in a frozen lair on an ice mound. It flies in circles and breathes a cone of frost.
  ice_dragon: { name: 'Ice Dragon', boss: true, iceDragon: true, legend: true, w: 4, h: 3, hp: 400, dmg: 9, speed: 6, fly: true, parts: [
    [3.2, 1.5, 1.5, 0, 1.5, 0, 0xcfeaff], [1.1, 0.9, 1.2, 0, 1.9, 2.1, 0xe6f6ff], [0.9, 0.35, 0.7, 0, 1.6, 2.9, 0xb4dcfa],
    [0.2, 0.2, 0.1, -0.3, 2.15, 2.72, 0x2a9ad8], [0.2, 0.2, 0.1, 0.3, 2.15, 2.72, 0x2a9ad8],
    [4.2, 0.1, 1.9, -2.5, 2.1, 0, 0x8cc4f0], [4.2, 0.1, 1.9, 2.5, 2.1, 0, 0x8cc4f0],
    [0.5, 0.4, 2.6, 0, 1.4, -2.1, 0xcfeaff], [0.3, 0.3, 1.6, 0, 1.3, -4, 0xb4dcfa],
    [0.2, 0.5, 0.2, 0, 2.5, 0.4, 0xffffff], [0.2, 0.5, 0.2, 0, 2.5, -0.4, 0xffffff], [0.2, 0.6, 0.2, 0, 2.4, -1.2, 0xffffff]] },

  // Pirates: the crew of a pirate ship (they only appear there) and the captain, a mini-boss with a boss bar.
  pirate_zombie: { name: 'Zombie Pirate', legend: true, w: 0.6, h: 2.1, hp: 20, dmg: 3, speed: 2.3, jump: true,
    parts: [...humanoid(0x5b8f3a, 0xb33a3a, 0x2a2a3a), ...pirateHat] },
  pirate_skeleton: { name: 'Skeleton Pirate', legend: true, w: 0.6, h: 2.1, hp: 20, dmg: 3, speed: 2.5, jump: true,
    parts: [...humanoid(0xd9d9d9, 0x2a4a8a, 0x2a2a3a, 0xd9d9d9), ...pirateHat] },
  pirate_captain: { name: 'Pirate Captain', legend: true, boss: true, w: 0.8, h: 2.5, hp: 120, dmg: 6, speed: 3, jump: true, parts: [
    [0.6, 0.6, 0.6, 0, 2.0, 0, 0xc9a07a], [0.7, 0.9, 0.4, 0, 1.3, 0, 0x8a1c1c], [0.72, 0.14, 0.42, 0, 0.95, 0, 0xf2c230],
    [0.25, 0.85, 0.25, -0.5, 1.3, 0, 0x8a1c1c], [0.25, 0.85, 0.25, 0.5, 1.3, 0, 0x8a1c1c],
    [0.28, 0.85, 0.28, -0.17, 0.42, 0, 0x1a1a22], [0.28, 0.85, 0.28, 0.17, 0.42, 0, 0x1a1a22],
    [1.0, 0.14, 0.9, 0, 2.38, 0, 0x15151a], [0.6, 0.3, 0.6, 0, 2.55, 0, 0x15151a], [0.1, 0.4, 0.1, 0.3, 2.75, 0, 0xd62b2b],
    [0.3, 0.18, 0.06, 0, 1.95, 0.32, 0x4a2a14]] },

  // The goblin shopkeeper: friendly, never hurt, right click it to shop.
  goblin: { name: 'Goblin Shopkeeper', legend: true, friendly: true, invulnerable: true, talk: 'goblin', w: 0.7, h: 1.5, hp: 20, speed: 0, parts: [
    [0.56, 0.5, 0.5, 0, 1.25, 0, 0x6fb84a], [0.1, 0.4, 0.3, -0.38, 1.35, 0, 0x6fb84a], [0.1, 0.4, 0.3, 0.38, 1.35, 0, 0x6fb84a],
    [0.14, 0.14, 0.05, -0.14, 1.32, 0.26, 0xffe040], [0.14, 0.14, 0.05, 0.14, 1.32, 0.26, 0xffe040], [0.12, 0.16, 0.1, 0, 1.2, 0.28, 0x58a03a],
    [0.5, 0.6, 0.3, 0, 0.7, 0, 0x7a4a24], [0.14, 0.5, 0.14, -0.34, 0.7, 0, 0x6fb84a], [0.14, 0.5, 0.14, 0.34, 0.7, 0, 0x6fb84a],
    [0.18, 0.4, 0.18, -0.12, 0.2, 0, 0x4a3018], [0.18, 0.4, 0.18, 0.12, 0.2, 0, 0x4a3018],
    [0.2, 0.2, 0.16, 0.3, 0.5, 0.2, 0x4fd6ff]] },

  // Friendly ghosts: see-through, float about, tell jokes and riddles when you right click them. They never hurt.
  ghost: { name: 'Friendly Ghost', legend: true, friendly: true, invulnerable: true, ghost: true, talk: 'ghost', w: 0.8, h: 1.9, hp: 20, speed: 1.2, fly: true, parts: [
    [0.7, 0.7, 0.7, 0, 1.55, 0, 0xf4f8ff], [0.8, 0.9, 0.6, 0, 0.9, 0, 0xe8f0ff], [0.6, 0.3, 0.5, 0, 0.35, 0, 0xdce8ff],
    [0.14, 0.2, 0.05, -0.16, 1.6, 0.36, 0x222233], [0.14, 0.2, 0.05, 0.16, 1.6, 0.36, 0x222233], [0.2, 0.12, 0.05, 0, 1.35, 0.36, 0x222233]] },

  // The Giant Slime (8 x 8 x 8) splits in two when it dies, and so does each medium slime. Small ones do not split.
  giant_slime: { name: 'Giant Slime', legend: true, boss: true, splits: 'slime_medium', hop: true, w: 8, h: 8, hp: 240, dmg: 5, speed: 2.4, jump: true, parts: slimeParts(8, 0x6fd44a, 0x3f9a2a) },
  slime_medium: { name: 'Medium Slime', legend: true, splits: 'slime_small', hop: true, w: 4, h: 4, hp: 40, dmg: 3, speed: 3, jump: true, parts: slimeParts(4, 0x7ed957, 0x4aa83a) },
  slime_small: { name: 'Small Slime', legend: true, hop: true, w: 2, h: 2, hp: 12, dmg: 2, speed: 3.4, jump: true, parts: slimeParts(2, 0x8ee866, 0x58b844) },

  // The Moon: friendly bunnies and (at night) tiny aliens.
  moon_bunny: { name: 'Moon Bunny', legend: true, friendly: true, invulnerable: true, bunny: true, w: 0.5, h: 0.6, hp: 8, speed: 2, parts: [
    [0.4, 0.35, 0.55, 0, 0.3, 0, 0xf2f2f6], [0.3, 0.3, 0.3, 0, 0.5, 0.3, 0xffffff], [0.08, 0.4, 0.06, -0.08, 0.85, 0.28, 0xf2f2f6], [0.08, 0.4, 0.06, 0.08, 0.85, 0.28, 0xf2f2f6],
    [0.06, 0.06, 0.04, -0.09, 0.55, 0.46, 0x222233], [0.06, 0.06, 0.04, 0.09, 0.55, 0.46, 0x222233], [0.16, 0.16, 0.14, 0, 0.3, -0.32, 0xffffff]] },
  alien: { name: 'Tiny Alien', legend: true, w: 0.5, h: 1.0, hp: 8, dmg: 2, speed: 3.4, jump: true, parts: [
    [0.45, 0.4, 0.4, 0, 0.8, 0, 0x8ee0a0], [0.3, 0.35, 0.2, 0, 0.45, 0, 0x6ac08a], [0.1, 0.3, 0.1, -0.09, 0.15, 0, 0x5ab07a], [0.1, 0.3, 0.1, 0.09, 0.15, 0, 0x5ab07a],
    [0.12, 0.16, 0.05, -0.12, 0.84, 0.21, 0x111122], [0.12, 0.16, 0.05, 0.12, 0.84, 0.21, 0x111122],
    [0.04, 0.2, 0.04, -0.1, 1.1, 0, 0x6ac08a], [0.04, 0.2, 0.04, 0.1, 1.1, 0, 0x6ac08a], [0.1, 0.1, 0.1, -0.1, 1.24, 0, 0xffe040], [0.1, 0.1, 0.1, 0.1, 1.24, 0, 0xffe040]] },
};

// What a mob turns into when it dies: the Giant Slime into 2 medium ones, each of those into 2 small ones, then no more.
export function splitKinds(key) {
  const next = LEGEND_MOBS[key] && LEGEND_MOBS[key].splits;
  return next ? [next, next] : [];
}
// How many slimes there are in all after a Giant Slime and everything it splits into has been beaten (1 + 2 + 4).
export function slimeFamilySize(key = 'giant_slime') {
  return 1 + splitKinds(key).reduce((n, k) => n + slimeFamilySize(k), 0);
}

// Experience, coins and trophies for the new mobs.
export const LEGEND_XP = { ice_dragon: 300, pirate_captain: 80, pirate_zombie: 6, pirate_skeleton: 6, giant_slime: 120, slime_medium: 8, slime_small: 4, alien: 4 };
export const LEGEND_COINS = { ice_dragon: 5, pirate_captain: 5, pirate_zombie: 2, pirate_skeleton: 2, giant_slime: 5, slime_medium: 1, slime_small: 1, alien: 2 };

// ---------- jokes and riddles ----------
export const GHOST_JOKES = [
  'Why did the ghost go to the party? For the boos!',
  'What is a ghost\'s favourite pudding? I-scream!',
  'Where do ghosts buy their sheets? At the boo-tique!',
  'What do you call a ghost with no body? Nobody!',
  'What kind of street does a ghost haunt? A dead end!',
  'Why are ghosts bad at lying? You can see right through them!',
  'What do baby ghosts wear on their feet? Boo-ties!',
];
// [riddle, answer]
export const GHOST_RIDDLES = [
  ['I have keys but no locks, and a space but no room. What am I?', 'A keyboard!'],
  ['The more you take, the more you leave behind. What am I?', 'Footsteps!'],
  ['I get wetter the more I dry. What am I?', 'A towel!'],
  ['What has hands but cannot clap?', 'A clock!'],
  ['I follow you all day but disappear in the dark. What am I?', 'Your shadow!'],
  ['Something is hiding behind my bookshelves... what could open them?', 'Mine one of the middle bookshelves in the big house!'],
];
export const GOBLIN_LINES = ['Shiny gems! Get your shiny gems!', 'Diamonds, crystals, amethyst... I buy and sell them all!', 'Good coins for good gems, friend!'];

// Pick a line for a ghost: jokes and riddles take turns. `n` counts how many times it was asked.
export function ghostSay(n, rand = Math.random) {
  if (n % 2 === 0) return { title: '👻 Ghost joke', text: GHOST_JOKES[Math.floor(rand() * GHOST_JOKES.length)] };
  const r = GHOST_RIDDLES[Math.floor(rand() * GHOST_RIDDLES.length)];
  return { title: '👻 Ghost riddle', text: r[0], answer: r[1] };
}

// ---------- the gem shop ----------
// [item or block id key, name hint, price you pay to buy, coins you get when you sell]. The ids are filled in by legendgame.js.
export const GEM_PRICES = [
  { key: 'DIAMOND', buy: 45, sell: 25 },
  { key: 'CRYSTAL', buy: 30, sell: 15 },
  { key: 'AMETHYST_SHARD', buy: 12, sell: 6 },
  { key: 'QUARTZ', buy: 10, sell: 5 },
  { key: 'CRYSTAL_BLUE', buy: 20, sell: 8 },
  { key: 'CRYSTAL_PINK', buy: 20, sell: 8 },
  { key: 'AMETHYST_BLOCK', buy: 40, sell: 20 },
  { key: 'ICE_DRAGON_SCALE', buy: 0, sell: 60 },     // buy 0 = the goblin does not sell it
];

// ---------- behaviour ----------
// api: { moveBody, player: {pos}, callbacks }. Returns true when it moved the mob itself (mobs.js then skips the usual AI).
const clampLen = (x, y, z, max) => { const l = Math.hypot(x, y, z); return l > max ? [x / l * max, y / l * max, z / l * max] : [x, y, z]; };

function ghostStep(m, dt, a) {
  const h = m.home || (m.home = { x: m.pos.x, y: m.pos.y, z: m.pos.z, ph: Math.random() * 6 });
  m.t = (m.t || 0) + dt;
  let tx = h.x + Math.cos(m.t * 0.4 + h.ph) * 3, tz = h.z + Math.sin(m.t * 0.4 + h.ph) * 3;
  const ty = h.y + 0.3 + Math.sin(m.t * 1.3 + h.ph) * 0.35;
  if (a.hd < 8 && a.hd > 2.6) { tx = a.player.pos.x - a.dx / a.hd * 2.6; tz = a.player.pos.z - a.dz / a.hd * 2.6; }   // drifts over to say hello
  const [vx, vy, vz] = clampLen(tx - m.pos.x, ty - m.pos.y, tz - m.pos.z, m.def.speed);
  m.pos.x += vx * dt; m.pos.y += vy * dt; m.pos.z += vz * dt;
  return true;
}

function goblinStep(m, dt, a) {
  m.vel.x = 0; m.vel.z = 0;
  m.vel.y = Math.max(m.vel.y - 28 * dt, -30);
  a.moveBody(m, dt);
  if (m.onGround && m.vel.y < 0) m.vel.y = 0;
  return true;
}

function bunnyStep(m, dt, a) {
  m.wanderT -= dt;
  if (m.wanderT <= 0) {
    m.wanderT = 1.2 + Math.random() * 2.5;
    const an = Math.random() * Math.PI * 2, idle = Math.random() < 0.35;
    m.wanderDir.set(idle ? 0 : Math.cos(an), idle ? 0 : Math.sin(an));
  }
  if (m.onGround) {
    m.vel.x = 0; m.vel.z = 0;
    m.hopT = (m.hopT || 0) - dt;
    if (m.hopT <= 0 && (m.wanderDir.x || m.wanderDir.y)) {      // a little hop
      m.hopT = 0.5 + Math.random() * 0.5;
      m.vel.y = 7;
      m.hopVx = m.wanderDir.x * m.def.speed; m.hopVz = m.wanderDir.y * m.def.speed;
    }
  } else { m.vel.x = m.hopVx || 0; m.vel.z = m.hopVz || 0; }
  m.vel.y = Math.max(m.vel.y - 28 * dt, -30);
  a.moveBody(m, dt);
  if (m.onGround && m.vel.y < 0) m.vel.y = 0;
  if (m.wanderDir.x || m.wanderDir.y) m.group.rotation.y = Math.atan2(m.wanderDir.x, m.wanderDir.y);
  return 'own';
}

// The Ice Dragon circles the player, breathes frost now and then and bites if you are right next to it.
// callbacks.onFrost(origin, dir, range, dt) hurts and slows the player in the cone and freezes water in it.
export const BREATH = { range: 15, time: 2.2, every: 5, cos: 0.84 };
function dragonStep(m, dt, a) {
  const d = m.dragon || (m.dragon = { ang: Math.random() * 6, breath: 0, cd: 3, home: { x: m.pos.x, y: m.pos.y, z: m.pos.z } });
  const p = a.player.pos;
  const near = a.dist < 70 && !a.calm;
  const tx = near ? p.x + Math.cos(d.ang) * 11 : d.home.x, tz = near ? p.z + Math.sin(d.ang) * 11 : d.home.z;
  const ty = near ? p.y + 6 + Math.sin(d.ang * 2) * 1.5 : d.home.y;
  if (d.breath <= 0) d.ang += dt * 0.45;
  const speed = d.breath > 0 ? 1.5 : m.def.speed;
  const [vx, vy, vz] = clampLen(tx - m.pos.x, ty - m.pos.y, tz - m.pos.z, speed);
  m.pos.x += vx * dt; m.pos.y += vy * dt; m.pos.z += vz * dt;
  if (m.knockT > 0) { m.pos.x += m.kx * dt * 0.3; m.pos.z += m.kz * dt * 0.3; }
  if (near) {
    d.cd -= dt;
    if (d.breath > 0) {
      d.breath -= dt;
      const o = { x: m.pos.x + Math.sin(m.group.rotation.y) * 2.8, y: m.pos.y + 1.8, z: m.pos.z + Math.cos(m.group.rotation.y) * 2.8 };
      const l = Math.hypot(p.x - o.x, p.y + 0.9 - o.y, p.z - o.z) || 1;
      const dir = { x: (p.x - o.x) / l, y: (p.y + 0.9 - o.y) / l, z: (p.z - o.z) / l };
      if (a.callbacks.onFrost) a.callbacks.onFrost(o, dir, BREATH.range, dt);
    } else if (d.cd <= 0 && a.dist < 20) { d.breath = BREATH.time; d.cd = BREATH.every + Math.random() * 2; }
    if (m.atkCd <= 0 && a.hd < 3.5 && Math.abs(a.dy) < 3) { m.atkCd = 1.4; a.callbacks.onHurt(m.def.dmg * (a.opts.dmgMul || 1), m.pos); }
  }
  return true;
}

// Returns true when the usual AI should be skipped for this mob. 'own' means the mob already moved and faced itself (bunny).
export function legendStep(m, dt, a) {
  const def = m.def;
  if (def.ghost) return ghostStep(m, dt, a);
  if (def.talk === 'goblin') return goblinStep(m, dt, a);
  if (def.bunny) return bunnyStep(m, dt, a);
  if (def.iceDragon) return dragonStep(m, dt, a);
  return false;
}
