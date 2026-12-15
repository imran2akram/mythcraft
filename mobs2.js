// Minecraft mobs, part 2 (ideas 141-160): goats, polar bears, dolphins, turtles, parrots, rabbits, bats, squid and
// glow squid, mooshrooms, hoglins, endermites, silverfish, phantoms, drowned, husks, strays, witches and the Creaking.
// (Foxes, ocelots and the rideable strider are pets: see petlogic.js.) No imports, so Node tests can load it.
// mobs.js adds MOBS2 to its list, asks `pickMob2` what to spawn and calls `mob2Step` for the ones that move their own way.
// Model parts: [width, height, depth, x, y, z, color]. Origin is the feet.

function humanoid(skin, shirt, pants, arm = skin) {
  return [
    [0.5, 0.5, 0.5, 0, 1.7, 0, skin], [0.5, 0.75, 0.25, 0, 1.125, 0, shirt],
    [0.2, 0.75, 0.2, -0.35, 1.125, 0, arm], [0.2, 0.75, 0.2, 0.35, 1.125, 0, arm],
    [0.22, 0.75, 0.22, -0.13, 0.375, 0, pants], [0.22, 0.75, 0.22, 0.13, 0.375, 0, pants],
  ];
}
// Four legs under a body: a list of parts.
const legs4 = (c, y, h, x, z, t = 0.18) => [[t, h, t, -x, y, z, c], [t, h, t, x, y, z, c], [t, h, t, -x, y, -z, c], [t, h, t, x, y, -z, c]];
const squid = (c1, c2) => [[0.7, 0.9, 0.7, 0, 0.9, 0, c1], [0.5, 0.3, 0.05, -0.2, 1.0, 0.36, 0x111111], [0.5, 0.3, 0.05, 0.2, 1.0, 0.36, 0x111111],
  ...[-0.25, 0, 0.25].flatMap(x => [[0.1, 0.5, 0.1, x, 0.25, -0.2, c2], [0.1, 0.5, 0.1, x, 0.25, 0.2, c2]])];

// `m2` marks these (mobs.js keeps them out of the ordinary night spawns). animal = friendly and drops food;
// neutral = fights back only when hit; water/fly = moves in its own element (see mob2Step).
export const MOBS2 = {
  goat: { name: 'Goat', m2: true, animal: true, ram: true, w: 0.8, h: 1.1, hp: 10, speed: 1.8, jump: true, parts: [
    [0.6, 0.55, 1.0, 0, 0.8, 0, 0xe8e2d8], [0.4, 0.45, 0.4, 0, 1.1, 0.6, 0xf0ece4], [0.08, 0.25, 0.08, -0.12, 1.45, 0.6, 0xcfc4a8], [0.08, 0.25, 0.08, 0.12, 1.45, 0.6, 0xcfc4a8],
    [0.1, 0.2, 0.1, 0, 0.9, 0.82, 0xf0ece4], ...legs4(0xcfc9be, 0.25, 0.5, 0.2, 0.35)] },
  polar_bear: { name: 'Polar Bear', m2: true, neutral: true, w: 1.3, h: 1.4, hp: 30, dmg: 4, speed: 2.8, jump: true, parts: [
    [1.0, 0.9, 1.6, 0, 0.95, 0, 0xf6f6f6], [0.6, 0.55, 0.6, 0, 1.1, 1.0, 0xffffff], [0.3, 0.2, 0.25, 0, 1.0, 1.4, 0xe0e0e0],
    [0.15, 0.15, 0.1, -0.22, 1.45, 0.85, 0xffffff], [0.15, 0.15, 0.1, 0.22, 1.45, 0.85, 0xffffff], ...legs4(0xe8e8e8, 0.25, 0.5, 0.35, 0.55, 0.3)] },
  dolphin: { name: 'Dolphin', m2: true, animal: true, water: true, swim: 'dolphin', w: 1.0, h: 0.6, hp: 12, speed: 4, parts: [
    [0.6, 0.55, 1.5, 0, 0.35, 0, 0x6f8aa0], [0.45, 0.45, 0.5, 0, 0.3, 0.95, 0x7f9ab0], [0.2, 0.15, 0.3, 0, 0.25, 1.3, 0xc8d4dc],
    [0.1, 0.45, 0.4, 0, 0.8, -0.1, 0x5f7a90], [0.5, 0.1, 0.4, 0, 0.3, -0.95, 0x5f7a90]] },
  turtle: { name: 'Turtle', m2: true, animal: true, turtle: true, w: 0.9, h: 0.5, hp: 8, speed: 0.7, parts: [
    [0.8, 0.3, 1.0, 0, 0.35, 0, 0x3f8f3a], [0.6, 0.12, 0.8, 0, 0.55, 0, 0x2f7a2a], [0.3, 0.25, 0.3, 0, 0.3, 0.65, 0xa8b878],
    [0.2, 0.15, 0.3, -0.4, 0.1, 0.4, 0xa8b878], [0.2, 0.15, 0.3, 0.4, 0.1, 0.4, 0xa8b878], [0.2, 0.15, 0.3, -0.4, 0.1, -0.4, 0xa8b878], [0.2, 0.15, 0.3, 0.4, 0.1, -0.4, 0xa8b878]] },
  turtle_baby: { name: 'Baby Turtle', m2: true, animal: true, turtle: true, baby: true, w: 0.4, h: 0.25, hp: 4, speed: 0.9, parts: [
    [0.35, 0.15, 0.45, 0, 0.15, 0, 0x4f9f4a], [0.15, 0.12, 0.15, 0, 0.12, 0.3, 0xa8b878]] },
  parrot: { name: 'Parrot', m2: true, animal: true, fly: true, flutter: 'parrot', w: 0.4, h: 0.6, hp: 6, speed: 2.4, parts: [
    [0.25, 0.35, 0.25, 0, 0.35, 0, 0xd8322a], [0.2, 0.2, 0.2, 0, 0.62, 0.05, 0xe8483a], [0.1, 0.08, 0.1, 0, 0.6, 0.18, 0xf0e8d0],
    [0.4, 0.06, 0.2, -0.3, 0.4, 0, 0x2a6ad8], [0.4, 0.06, 0.2, 0.3, 0.4, 0, 0x2a6ad8], [0.1, 0.3, 0.1, 0, 0.2, -0.2, 0x2fb04a]] },
  rabbit: { name: 'Rabbit', m2: true, animal: true, w: 0.4, h: 0.5, hp: 3, speed: 2.4, jump: true, parts: [
    [0.3, 0.3, 0.4, 0, 0.25, 0, 0xb09070], [0.22, 0.22, 0.22, 0, 0.4, 0.25, 0xc0a080], [0.06, 0.25, 0.06, -0.06, 0.65, 0.25, 0xb09070],
    [0.06, 0.25, 0.06, 0.06, 0.65, 0.25, 0xb09070], [0.12, 0.12, 0.12, 0, 0.25, -0.25, 0xffffff]] },
  bat: { name: 'Bat', m2: true, animal: true, fly: true, flutter: 'bat', w: 0.4, h: 0.5, hp: 6, speed: 3, parts: [
    [0.25, 0.3, 0.25, 0, 0.3, 0, 0x4a3a2a], [0.5, 0.05, 0.3, -0.38, 0.35, 0, 0x2a2018], [0.5, 0.05, 0.3, 0.38, 0.35, 0, 0x2a2018],
    [0.05, 0.1, 0.05, -0.08, 0.5, 0, 0x4a3a2a], [0.05, 0.1, 0.05, 0.08, 0.5, 0, 0x4a3a2a]] },
  squid: { name: 'Squid', m2: true, animal: true, water: true, swim: 'squid', w: 0.8, h: 1.1, hp: 10, speed: 1.2, parts: squid(0x2f4f78, 0x2a4468) },
  glow_squid: { name: 'Glow Squid', m2: true, animal: true, water: true, swim: 'squid', glow: true, w: 0.8, h: 1.1, hp: 10, speed: 1.2, parts: squid(0x3ad8c8, 0x2ab0a8) },
  mooshroom: { name: 'Mooshroom', m2: true, animal: true, w: 0.9, h: 1.4, hp: 10, speed: 1.4, jump: true, parts: [
    [0.8, 0.7, 1.3, 0, 0.95, 0, 0xb02020], [0.4, 0.3, 0.02, -0.2, 1.1, 0.66, 0xf0f0f0], [0.6, 0.55, 0.5, 0, 1.2, 0.85, 0xc02828],
    [0.32, 0.2, 0.1, 0, 1.1, 1.12, 0xd8b8a0], [0.25, 0.2, 0.25, -0.15, 1.45, 0, 0xd83030], [0.25, 0.2, 0.25, 0.2, 1.45, -0.3, 0xe8e0d0],
    ...legs4(0x8a1818, 0.3, 0.6, 0.25, 0.45, 0.2)] },
  hoglin: { name: 'Hoglin', m2: true, nether: true, w: 1.3, h: 1.4, hp: 30, dmg: 4, speed: 3.4, jump: true, parts: [
    [1.0, 0.85, 1.6, 0, 0.95, 0, 0xa8704a], [0.7, 0.6, 0.6, 0, 1.0, 1.0, 0xb87c52], [0.5, 0.3, 0.2, 0, 0.85, 1.35, 0xe0a090],
    [0.1, 0.3, 0.1, -0.22, 1.2, 1.35, 0xf0e8d0], [0.1, 0.3, 0.1, 0.22, 1.2, 1.35, 0xf0e8d0], [0.9, 0.2, 0.8, 0, 1.45, 0.3, 0x6a4430],
    ...legs4(0x8a5a3a, 0.25, 0.5, 0.35, 0.55, 0.3)] },
  endermite: { name: 'Endermite', m2: true, w: 0.4, h: 0.3, hp: 8, dmg: 2, speed: 3.4, jump: true, parts: [
    [0.3, 0.25, 0.35, 0, 0.14, 0.1, 0x3a1a4a], [0.22, 0.2, 0.25, 0, 0.12, -0.2, 0x5a2a7a], [0.06, 0.06, 0.04, -0.07, 0.2, 0.28, 0xc35cff], [0.06, 0.06, 0.04, 0.07, 0.2, 0.28, 0xc35cff]] },
  silverfish: { name: 'Silverfish', m2: true, w: 0.4, h: 0.3, hp: 8, dmg: 1, speed: 3.2, jump: true, parts: [
    [0.28, 0.22, 0.3, 0, 0.12, 0.25, 0x9a9aa4], [0.34, 0.26, 0.3, 0, 0.14, 0, 0xb0b0ba], [0.24, 0.2, 0.3, 0, 0.1, -0.28, 0x8a8a94], [0.16, 0.14, 0.2, 0, 0.08, -0.5, 0x7a7a84]] },
  phantom: { name: 'Phantom', m2: true, phantom: true, fly: true, w: 0.9, h: 0.5, hp: 18, dmg: 3, speed: 5, parts: [
    [0.5, 0.3, 1.0, 0, 0.3, 0, 0x3a4a8a], [0.4, 0.3, 0.4, 0, 0.3, 0.65, 0x4a5aa0], [1.1, 0.06, 0.6, -0.8, 0.4, 0, 0x2a3a78], [1.1, 0.06, 0.6, 0.8, 0.4, 0, 0x2a3a78],
    [0.15, 0.1, 0.04, -0.12, 0.34, 0.86, 0x7aff7a], [0.15, 0.1, 0.04, 0.12, 0.34, 0.86, 0x7aff7a], [0.2, 0.15, 0.8, 0, 0.3, -0.9, 0x3a4a8a]] },
  drowned: { name: 'Drowned', m2: true, w: 0.6, h: 1.95, hp: 20, dmg: 3, speed: 2.3, jump: true, parts: humanoid(0x6aa89a, 0x2a8a9a, 0x3a5a7a) },
  husk: { name: 'Husk', m2: true, w: 0.6, h: 1.95, hp: 20, dmg: 3, speed: 2.3, jump: true, parts: humanoid(0xc8b070, 0xa89060, 0x8a7a50) },
  stray: { name: 'Stray', m2: true, w: 0.6, h: 1.95, hp: 20, dmg: 3, speed: 2.4, jump: true, bow: { range: 15, keep: 6, cd: 2.8, dmg: 3, speed: 16 },
    parts: humanoid(0xcfe4ec, 0x8ab4d0, 0x6a9ac0, 0xcfe4ec) },
  witch: { name: 'Witch', m2: true, witch: true, w: 0.6, h: 2.2, hp: 26, dmg: 0, speed: 2.2, jump: true, parts: [
    ...humanoid(0xd8a878, 0x4a2a8a, 0x3a2a5a), [0.7, 0.1, 0.7, 0, 2.0, 0, 0x2a1a4a], [0.4, 0.3, 0.4, 0, 2.2, 0, 0x2a1a4a], [0.2, 0.2, 0.2, 0, 2.4, 0, 0x2a1a4a],
    [0.1, 0.2, 0.1, 0, 1.62, 0.28, 0xb88858], [0.08, 0.08, 0.04, 0, 1.58, 0.3, 0x3a7a2a]] },
  // The Creaking: it only walks while nobody looks at it, and it stands still as stone when you do.
  creaking: { name: 'The Creaking', m2: true, creaking: true, w: 0.8, h: 2.6, hp: 40, dmg: 5, speed: 3.4, jump: true, parts: [
    [0.7, 0.7, 0.5, 0, 2.2, 0, 0x5a4a44], [0.6, 1.0, 0.4, 0, 1.35, 0, 0x4a3a34], [0.2, 1.2, 0.2, -0.5, 1.5, 0, 0x4a3a34], [0.2, 1.2, 0.2, 0.5, 1.5, 0, 0x4a3a34],
    [0.25, 0.8, 0.25, -0.15, 0.4, 0, 0x3a2e2a], [0.25, 0.8, 0.25, 0.15, 0.4, 0, 0x3a2e2a], [0.14, 0.1, 0.05, -0.15, 2.3, 0.26, 0xff7a1a], [0.14, 0.1, 0.05, 0.15, 2.3, 0.26, 0xff7a1a]] },
};
export const KEYS2 = Object.keys(MOBS2);

// ---------- where they spawn ----------
// Biome numbers (the same as BIOME in world.js; the test checks they match).
export const BIO = { PLAINS: 0, FOREST: 1, DESERT: 2, SNOW: 3, JUNGLE: 4, MOUNTAINS: 5, OCEAN: 6, CHERRY: 7, MUSHROOM: 8, ICE_SPIKES: 9, BADLANDS: 10, BAMBOO: 11 };
// The most of each kind alive around you at once.
export const CAPS = { goat: 3, polar_bear: 2, dolphin: 4, turtle: 3, turtle_baby: 4, parrot: 3, rabbit: 5, bat: 4, squid: 5, glow_squid: 3, mooshroom: 3,
  hoglin: 3, endermite: 2, silverfish: 4, phantom: 4, drowned: 4, husk: 5, stray: 5, witch: 2, creaking: 2 };
export const HOSTILE2 = ['hoglin', 'endermite', 'silverfish', 'phantom', 'drowned', 'husk', 'stray', 'witch', 'creaking'];
export const isHostile2 = k => HOSTILE2.includes(k);

// A deterministic patch of "dark forest" inside ordinary forests, for the Creaking when no Pale Garden biome exists.
// If the world has a Pale Garden biome (paleBiome, its BIOME number, or undefined when the game has none), that is used too.
export function creakingZone(biome, x, z, paleBiome) {
  if (paleBiome !== undefined && paleBiome !== null && biome === paleBiome) return true;
  if (biome !== BIO.FOREST) return false;
  const cx = Math.floor(x / 28), cz = Math.floor(z / 28);
  const h = Math.imul(cx * 73856093 ^ cz * 19349663 ^ 0x5bd1e995, 0x9e3779b1) >>> 0;
  return h % 5 === 0;
}

// c: { dim, biome, night, inWater, depth (blocks of water), underground, zone (creakingZone), sleepless (nights without sleep) }
// Returns [kind, chance to try] pairs, most likely first.
export function spawnTable(c) {
  const out = [];
  const day = !c.night, B = c.biome;
  if (c.dim === 'nether') return [['hoglin', 0.12]];
  if (c.dim === 'end') return [['endermite', 0.06]];
  if (c.dim !== 'overworld') return out;
  if (c.inWater) {
    if (B === BIO.OCEAN && c.depth >= 3) out.push(['squid', 0.4], ['dolphin', 0.2], ['glow_squid', c.night ? 0.3 : 0.05]);
    if (B === BIO.OCEAN && c.night) out.push(['drowned', 0.3]);
    else if (B === BIO.JUNGLE && c.depth >= 1) out.push(['drowned', 0.1]);
    return out;
  }
  if (c.underground) { out.push(['bat', 0.5]); if (B === BIO.MOUNTAINS) out.push(['silverfish', 0.4]); return out; }
  if (day) {
    if (B === BIO.MOUNTAINS) out.push(['goat', 0.4]);
    if (B === BIO.SNOW || B === BIO.ICE_SPIKES) out.push(['polar_bear', 0.25], ['rabbit', 0.3]);
    if (B === BIO.DESERT || B === BIO.PLAINS || B === BIO.FOREST) out.push(['rabbit', 0.3]);
    if (B === BIO.JUNGLE || B === BIO.BAMBOO) out.push(['parrot', 0.4]);
    if (B === BIO.MUSHROOM) out.push(['mooshroom', 0.5]);
    if (B === BIO.OCEAN || B === BIO.PLAINS) out.push(['turtle', 0.05]);
  } else {
    if (B === BIO.DESERT || B === BIO.BADLANDS) out.push(['husk', 0.5]);
    if (B === BIO.SNOW || B === BIO.ICE_SPIKES) out.push(['stray', 0.5]);
    if (B === BIO.FOREST || B === BIO.JUNGLE || B === BIO.PLAINS) out.push(['witch', 0.05]);
    if (B === BIO.MOUNTAINS) out.push(['goat', 0.15]);
    if (c.zone) out.push(['creaking', 0.5]);
    out.push(['bat', 0.1]);
    if (B !== BIO.MUSHROOM && (c.sleepless || 0) >= PHANTOM_NIGHTS) out.push(['phantom', 0.6]);
  }
  return out;
}
// Pick one kind to spawn, or null. counts: { kind: how many exist }. A kind at its cap is never picked.
export function pickMob2(c, counts, rnd = Math.random) {
  for (const [kind, p] of spawnTable(c)) {
    if ((counts[kind] || 0) >= CAPS[kind]) continue;
    if (rnd() < p) return kind;
  }
  return null;
}

// ---------- phantoms: nights without sleeping ----------
export const PHANTOM_NIGHTS = 3;
export const newInsomnia = () => ({ nights: 0 });
// A night has passed. slept: the player slept in a bed during it.
export function endNight(s, slept) { s.nights = slept ? 0 : s.nights + 1; return s; }
// Sleeping in a bed resets the count at once.
export function sleepNow(s) { s.nights = 0; return s; }
// How many phantoms may circle at night: 0 before three sleepless nights, then one more for each extra night, up to 4.
export const phantomCap = s => (s.nights >= PHANTOM_NIGHTS ? Math.min(CAPS.phantom, 1 + s.nights - PHANTOM_NIGHTS) : 0);

// ---------- the Creaking: moves only when not looked at ----------
// look: the player's flat look direction {x, z}; from the player to the creaking: (dx, dz). It is "seen" when it is in front
// of the player (within about 75 degrees of where they look) and closer than 40 blocks.
export function seenBy(look, dx, dz) {
  const d = Math.hypot(dx, dz);
  if (d > 40) return false;
  if (d < 0.01) return true;
  const l = Math.hypot(look.x, look.z) || 1;
  return (look.x * -dx + look.z * -dz) / (l * d) > 0.26;   // (the vector from the player to the creaking is -dx, -dz)
}
export const creakingMoves = (look, dx, dz) => !seenBy(look, dx, dz);

// ---------- music: parrots dance near a played note block ----------
let music = { t: -99, x: 0, y: 0, z: 0 };
export function noteHeard(x, y, z, now = Date.now() / 1000) { music = { t: now, x, y, z }; }
export const partyNear = (x, y, z, now = Date.now() / 1000) => now - music.t < 8 && Math.hypot(x - music.x, y - music.y, z - music.z) < 14;

// ---------- drops ----------
// Item names (resolved in main.js against items.js; TRIDENT and SCUTE come from the creature and pet items): [name, lo, hi, chance].
export const DROPS2 = {
  goat: [['RAW_MUTTON', 1, 2, 1]], rabbit: [['RAW_CHICKEN', 0, 1, 1], ['LEATHER', 0, 1, 0.4]], polar_bear: [['RAW_FISH', 1, 2, 1]],
  dolphin: [['RAW_FISH', 1, 1, 1]], squid: [['STRING', 0, 1, 0.5]], glow_squid: [['STRING', 0, 1, 0.5]], mooshroom: [['RAW_BEEF', 1, 3, 1], ['LEATHER', 0, 2, 1]],
  turtle: [['SCUTE', 0, 1, 0.5]], parrot: [['FEATHER', 1, 2, 1]], bat: [],
  drowned: [['TRIDENT', 1, 1, 0.1], ['RAW_FISH', 0, 1, 0.5]], husk: [['RAW_MUTTON', 0, 1, 0.5]], stray: [['ARROW', 0, 2, 0.6]],
  witch: [['POTION_HEALING', 1, 1, 0.3], ['POTION_SWIFTNESS', 1, 1, 0.2], ['STICK', 0, 2, 0.8], ['REDSTONE', 0, 2, 0.5]],
  phantom: [['FEATHER', 0, 2, 0.5]], hoglin: [['RAW_PORK', 1, 3, 1], ['LEATHER', 0, 1, 0.5]], endermite: [], silverfish: [], creaking: [['STICK', 1, 3, 1]],
};
// Roll drops: [[name, count]].
export function rollDrops2(key, rnd = Math.random) {
  const out = [];
  for (const [name, lo, hi, p] of DROPS2[key] || []) {
    if (rnd() >= p) continue;
    const n = lo + Math.floor(rnd() * (hi - lo + 1));
    if (n > 0) out.push([name, n]);
  }
  return out;
}

// ---------- behaviour ----------
const rnd = Math.random;
// Walk one way with gravity (and hop up steps). Used by the mobs that choose their own direction.
function walk(m, dt, c, dx, dz, speed) {
  if (m.knockT > 0) { m.vel.x = m.kx; m.vel.z = m.kz; } else { m.vel.x = dx * speed; m.vel.z = dz * speed; }
  m.vel.y = Math.max(m.vel.y - 28 * dt, -30);
  c.moveBody(m, dt);
  if (m.knockT <= 0 && m.onGround && (m.bumpX || m.bumpZ) && m.def.jump) m.vel.y = 8;
  if (m.onGround && m.vel.y < 0) m.vel.y = 0;
  if (dx || dz) m.group.rotation.y = Math.atan2(dx, dz);
}
function wanderDir(m, dt, idleChance = 0.4) {
  m.wanderT -= dt;
  if (m.wanderT <= 0) {
    m.wanderT = 2 + rnd() * 4;
    const a = rnd() * Math.PI * 2, idle = rnd() < idleChance;
    m.wanderDir.set(idle ? 0 : Math.cos(a), idle ? 0 : Math.sin(a));
  }
}
const waterAt = (c, x, y, z) => c.getBlock(Math.floor(x), Math.floor(y), Math.floor(z)) === c.WATER;
const tint = (m, on) => { for (const mat of m.group.userData.mats) mat.emissive.setHex(m.hurt > 0 ? 0xff3333 : on || 0); };

// Swimmers: squid drift and squirt ink when hurt, dolphins race about and circle a swimmer.
function swimStep(m, dt, c) {
  const def = m.def;
  if (m.knockT > 0) { m.vel.x = m.kx; m.vel.z = m.kz; m.vel.y = 0; }
  else {
    wanderDir(m, dt, def.swim === 'dolphin' ? 0.1 : 0.3);
    let sp = def.speed, vy = Math.sin(m.pos.x * 0.3 + m.pos.z * 0.2) * 0.3;
    if (def.swim === 'dolphin') {
      const p = c.player.pos;
      if (c.dist < 14 && waterAt(c, p.x, p.y + 0.5, p.z)) {          // swim in circles around a swimmer
        const a = Math.atan2(m.pos.z - p.z, m.pos.x - p.x) + 0.6;
        m.wanderDir.set(p.x + Math.cos(a) * 4 - m.pos.x, p.z + Math.sin(a) * 4 - m.pos.z).normalize();
        vy = (p.y - m.pos.y) * 0.5;
      }
    }
    if (m.fleeT > 0) { m.fleeT -= dt; sp *= 2; m.wanderDir.set(m.fleeX, m.fleeZ); }
    m.vel.set(m.wanderDir.x * sp, vy, m.wanderDir.y * sp);
  }
  const next = { x: m.pos.x + m.vel.x * dt, y: m.pos.y + m.vel.y * dt, z: m.pos.z + m.vel.z * dt };
  if (waterAt(c, next.x, next.y, next.z) && waterAt(c, next.x, next.y + m.height * 0.5, next.z)) { m.pos.x = next.x; m.pos.y = next.y; m.pos.z = next.z; }
  else m.wanderT = 0;
  if (m.vel.x || m.vel.z) m.group.rotation.y = Math.atan2(m.vel.x, m.vel.z);
  if (def.swim === 'squid' && m.hurt > 0.2 && !m.inked) { m.inked = true; for (let i = 0; i < 14; i++) c.fx(m.pos.x, m.pos.y + 0.5, m.pos.z, (rnd() - 0.5) * 3, (rnd() - 0.5) * 2, (rnd() - 0.5) * 3, def.glow ? 0x40ffe0 : 0x151520, 1.2, 0); }
  if (m.hurt <= 0) m.inked = false;
  m.group.scale.y = m.baseScale * (def.swim === 'squid' ? 1 + Math.sin(c.t * 3 + m.pos.x) * 0.06 : 1);
  tint(m, def.glow ? 0x0e5a50 : 0);
}

// Flyers (parrots, bats): flutter about. Parrots dance (bob and spin) while a note block plays.
function flutterStep(m, dt, c) {
  const def = m.def;
  m.fleeT = Math.max(0, (m.fleeT || 0) - dt);
  const dancing = def.flutter === 'parrot' && c.party(m.pos);
  if (dancing) {
    m.vel.set(0, Math.sin(c.t * 8) * 1.2, 0);
    m.group.rotation.y += dt * 5;
  } else {
    wanderDir(m, dt, 0.2);
    const sp = def.speed * (m.fleeT > 0 ? 2 : 1);
    const dx = m.fleeT > 0 ? m.fleeX : m.wanderDir.x, dz = m.fleeT > 0 ? m.fleeZ : m.wanderDir.y;
    let vy = Math.sin(c.t * 2 + m.pos.x) * 0.8;
    const ground = c.surface(m.pos.x, m.pos.z);
    if (m.pos.y < ground + 2) vy += 2; else if (m.pos.y > ground + 9) vy -= 2;
    m.vel.set(dx * sp, vy, dz * sp);
    if (m.vel.x || m.vel.z) m.group.rotation.y = Math.atan2(m.vel.x, m.vel.z);
  }
  if (m.knockT > 0) { m.vel.x = m.kx; m.vel.z = m.kz; }
  c.moveBody(m, dt);
  tint(m, 0);
}

// The phantom: circles above the player, then dives. It fades in daylight.
function phantomStep(m, dt, c) {
  if (c.opts.day) { m.hp -= 2 * dt; m.hurt = 0.1; }
  m.swoopT = (m.swoopT || 0) - dt;
  const p = c.player.pos;
  m.circle = (m.circle || rnd() * 6) + dt * 0.9;
  let tx = p.x + Math.cos(m.circle) * 7, ty = p.y + 8, tz = p.z + Math.sin(m.circle) * 7;
  if (m.swoopT < 0 && m.swoopT > -1.6) { tx = p.x; ty = p.y + 1; tz = p.z; }       // dive
  else if (m.swoopT <= -1.6) m.swoopT = 4 + rnd() * 3;
  const ddx = tx - m.pos.x, ddy = ty - m.pos.y, ddz = tz - m.pos.z, l = Math.hypot(ddx, ddy, ddz) || 1, sp = m.swoopT < 0 ? m.def.speed * 1.3 : m.def.speed;
  m.vel.set(ddx / l * sp, ddy / l * sp, ddz / l * sp);
  if (m.knockT > 0) { m.vel.x = m.kx; m.vel.z = m.kz; }
  m.pos.x += m.vel.x * dt; m.pos.y += m.vel.y * dt; m.pos.z += m.vel.z * dt;
  m.group.rotation.y = Math.atan2(m.vel.x, m.vel.z);
  if (m.atkCd <= 0 && c.dist < 1.4) { m.atkCd = 1.2; c.callbacks.onHurt(m.def.dmg * (c.opts.dmgMul || 1), m.pos); }
  tint(m, 0);
}

// The Creaking: frozen while you look at it, otherwise it walks at you.
function creakingStep(m, dt, c) {
  const moves = c.opts.look ? creakingMoves(c.opts.look, c.dx, c.dz) : true;
  m.frozen = !moves;
  if (c.opts.peaceful || c.dist > 40) { walk(m, dt, c, 0, 0, 0); return; }
  if (moves && c.hd > 0.9) walk(m, dt, c, c.dx / c.hd, c.dz / c.hd, m.def.speed);
  else { m.vel.x = 0; m.vel.z = 0; m.vel.y = Math.max(m.vel.y - 28 * dt, -30); c.moveBody(m, dt); if (m.onGround && m.vel.y < 0) m.vel.y = 0; }
  if (moves && m.atkCd <= 0 && c.hd < 1.5 && Math.abs(c.dy) < 2.5) { m.atkCd = 1; c.callbacks.onHurt(m.def.dmg * (c.opts.dmgMul || 1), m.pos); }
  m.group.rotation.y = Math.atan2(c.dx, c.dz);
  tint(m, m.frozen ? 0x201008 : 0x401a08);
}

// The witch keeps its distance and throws potions: a splash of harm, and now and then a healing sip for itself.
function witchStep(m, dt, c) {
  const near = c.dist < 16 && !c.opts.peaceful && (!c.opts.friendly || m.playerHit > 0);
  let dx = 0, dz = 0;
  if (near) {
    if (c.hd > 8) { dx = c.dx / c.hd; dz = c.dz / c.hd; } else if (c.hd < 5) { dx = -c.dx / c.hd; dz = -c.dz / c.hd; }
    m.sipT = Math.max(0, (m.sipT || 0) - dt);
    if (m.hp < m.maxHp * 0.4 && m.sipT <= 0) { m.sipT = 10; m.hp = Math.min(m.maxHp, m.hp + 8); for (let i = 0; i < 8; i++) c.fx(m.pos.x, m.pos.y + 1.8, m.pos.z, (rnd() - 0.5) * 2, 1.5, (rnd() - 0.5) * 2, 0xff4a6a, 0.8, 2); }
    else if (m.atkCd <= 0 && c.hd < 14) {
      m.atkCd = 3.5;
      for (let i = 0; i < 10; i++) c.fx(c.player.pos.x, c.player.pos.y + 1, c.player.pos.z, (rnd() - 0.5) * 3, rnd() * 2, (rnd() - 0.5) * 3, 0x8a2aa8, 0.8, 4);
      c.callbacks.onHurt(3 * (c.opts.dmgMul || 1), m.pos);
    }
  } else wanderDir(m, dt, 0.5), dx = m.wanderDir.x, dz = m.wanderDir.y;
  walk(m, dt, c, dx, dz, m.def.speed);
  if (near) m.group.rotation.y = Math.atan2(c.dx, c.dz);
  tint(m, 0);
}

// Goats wander, and ram a player who comes close: a short charge and a bump.
function goatStep(m, dt, c) {
  m.ramT = Math.max(0, (m.ramT || 0) - dt);
  m.fleeT = Math.max(0, (m.fleeT || 0) - dt);
  let dx, dz, sp = m.def.speed;
  if (m.ramT > 0) { dx = m.ramX; dz = m.ramZ; sp = 6; }
  else if (m.fleeT > 0) { dx = m.fleeX; dz = m.fleeZ; sp *= 2; }
  else {
    if (m.ramCd > 0) m.ramCd -= dt;
    if (!c.opts.peaceful && !c.opts.invisible && c.hd < 9 && c.hd > 2 && !(m.ramCd > 0)) { m.ramT = 1.2; m.ramCd = 6 + rnd() * 6; m.ramX = c.dx / c.hd; m.ramZ = c.dz / c.hd; }
    wanderDir(m, dt); dx = m.wanderDir.x; dz = m.wanderDir.y;
  }
  walk(m, dt, c, dx, dz, sp);
  if (m.ramT > 0 && c.hd < 1.3 && Math.abs(c.dy) < 2 && m.atkCd <= 0) { m.atkCd = 1.5; m.ramT = 0; c.callbacks.onHurt(2 * (c.opts.dmgMul || 1), m.pos); }
  tint(m, 0);
}

// Turtles amble, and lay a few eggs that hatch into baby turtles near sand (never too many).
function turtleStep(m, dt, c) {
  m.fleeT = Math.max(0, (m.fleeT || 0) - dt);
  wanderDir(m, dt, 0.5);
  const fleeing = m.fleeT > 0;
  walk(m, dt, c, fleeing ? m.fleeX : m.wanderDir.x, fleeing ? m.fleeZ : m.wanderDir.y, m.def.speed * (fleeing ? 2 : 1));
  if (!m.def.baby) {
    m.eggT = (m.eggT === undefined ? 90 + rnd() * 90 : m.eggT) - dt;
    if (m.eggT <= 0) { m.eggT = 150 + rnd() * 90; if (c.spawn && c.count('turtle_baby') < CAPS.turtle_baby) c.spawn('turtle_baby', { x: m.pos.x + 0.4, y: m.pos.y + 0.2, z: m.pos.z }); }
  } else {
    m.growT = (m.growT === undefined ? 180 : m.growT) - dt;                // a baby grows up
    if (m.growT <= 0 && c.spawn && c.count('turtle') < CAPS.turtle) { m.hp = 0; m.grownUp = true; c.spawn('turtle', { x: m.pos.x, y: m.pos.y + 0.2, z: m.pos.z }); }
  }
  tint(m, 0);
}

// Called by mobs.js for every mob with m2 set. Returns true when it moved the mob completely (nothing more to do),
// false to let the ordinary rules (chasing, melee, arrows, the friendly wander) run.
export function mob2Step(m, dt, c) {
  const def = m.def;
  if (def.water) { swimStep(m, dt, c); return true; }
  if (def.flutter) { flutterStep(m, dt, c); return true; }
  if (def.phantom) { phantomStep(m, dt, c); return true; }
  if (def.creaking) { creakingStep(m, dt, c); return true; }
  if (def.witch) { witchStep(m, dt, c); return true; }
  if (def.ram) { goatStep(m, dt, c); return true; }
  if (def.turtle) { turtleStep(m, dt, c); return true; }
  return false;
}
