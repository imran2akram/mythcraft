// Mythcraft creatures that live in their own list (mythcreatures.js): kinds, spawn tables and caps, loot, the mushroom
// people's trades, the sand worm's burrow cycle, the treasure goblin's flight, the shadow cat's fade and the save format.
// (The pets and rides of section F are in mythpets.js.) No Three.js and no world access, so Node tests can load it.
import { BIO } from './creaturelogic.js';

// Ids from the other lists (test/mythcreatures.test.mjs checks them against blocks.js and items.js).
export const ID = {
  SAND: 4, MUSH_STEM: 135, MUSH_RED: 136, MUSH_BROWN: 137, FLOWER_PINK: 83, FLOWER_YELLOW: 84, LAVA: 49,
  CRYSTAL: 1061, AMETHYST: 1081, DIAMOND: 1002, EMERALD: 1136, GOLD: 1054, BLAZE_POWDER: 1031, FEATHER: 1048, HONEYCOMB: 1154,
  SCUTE: 1088, APPLE: 1072, GOLDEN_APPLE: 1086, RAW_FISH: 1051, WHEAT: 1034, CARROT: 1035, BREAD: 1038, COAL: 1001,
};

// w, h: size of the body box. cap: most that live around you at once. dims: where they live. hostile: bites you (not in Peaceful).
// hurtable: left click hurts it. water / lava: lives in that liquid. fly: floats in the air. keepsUp: stays when you walk away.
export const KINDS = {
  rainbow_fish:    { name: 'Rainbow Fish', w: 0.5, h: 0.4, hp: 3, speed: 1.8, cap: 5, dims: ['overworld'], water: true, hurtable: true },
  giant_turtle:    { name: 'Giant Turtle', w: 3.4, h: 1.6, hp: 80, speed: 0.7, cap: 1, dims: ['overworld'], water: true },
  moon_dolphin:    { name: 'Moon Dolphin', w: 0.8, h: 0.7, hp: 20, speed: 4, cap: 4, dims: ['moon'], fly: true },
  sand_worm:       { name: 'Sand Worm', w: 1.2, h: 3, hp: 30, speed: 3, cap: 2, dims: ['overworld'], hostile: true, hurtable: true },
  lava_snake:      { name: 'Lava Snake', w: 0.8, h: 0.8, hp: 16, speed: 3.2, cap: 4, dims: ['nether'], lava: true, hostile: true, hurtable: true },
  flower_fairy:    { name: 'Flower Fairy', w: 0.3, h: 0.4, hp: 6, speed: 2.4, cap: 4, dims: ['overworld'], fly: true },
  ice_penguin:     { name: 'Ice Penguin', w: 0.5, h: 0.9, hp: 8, speed: 1.6, cap: 5, dims: ['overworld'], hurtable: true },
  treasure_goblin: { name: 'Treasure Goblin', w: 0.6, h: 1.1, hp: 10, speed: 6.5, cap: 1, dims: ['overworld'], hurtable: true },
  mimic:           { name: 'Mimic Chest', w: 0.9, h: 0.9, hp: 30, speed: 3.4, cap: 2, dims: ['overworld'], hurtable: true },
  shadow_cat:      { name: 'Shadow Cat', w: 0.5, h: 0.7, hp: 10, speed: 4.5, cap: 2, dims: ['overworld'] },
  sky_jellyfish:   { name: 'Sky Jellyfish', w: 0.9, h: 1.2, hp: 8, speed: 1, cap: 6, dims: ['overworld'], fly: true },
  mushroom_person: { name: 'Mushroom Person', w: 0.6, h: 1.3, hp: 20, speed: 1.2, cap: 4, dims: ['overworld'] },
  honey_bear:      { name: 'Honey Bear', w: 0.9, h: 1.0, hp: 24, speed: 1.6, cap: 2, dims: ['overworld'] },
  crystal_golem:   { name: 'Crystal Golem', w: 1.0, h: 1.9, hp: 40, speed: 1.2, cap: 2, dims: ['overworld'], hurtable: true },
};
// Pink and Yellow Flowers (a fairy gives one, and its flowers show where fairies live).
export const FLOWERS = [ID.FLOWER_PINK, ID.FLOWER_YELLOW];
export const MYTH_KEYS = Object.keys(KINDS);
export const isMythKind = k => Object.prototype.hasOwnProperty.call(KINDS, k);
export const WILD_CAP = 24;                  // all wild kinds together

// A new record for one (the part that is saved and tested).
export function newMyth(kind, opts = {}) {
  if (!isMythKind(kind)) throw new Error('unknown myth creature ' + kind);
  return { kind, hp: KINDS[kind].hp, variant: opts.variant || 0, keep: !!opts.keep, dim: opts.dim || KINDS[kind].dims[0] };
}

// ---------- where they spawn ----------
// c: { dim, biome, day, inWater, depth (blocks of water), surface (top of a deep water column), cave, outdoors, lowland,
//      flowers, sky (a Sky Kingdom is close), nearLava, peaceful }. Returns [[kind, chance], ...] for that spot.
export function spawnCandidates(c) {
  const out = [];
  const add = (kind, p) => { if (KINDS[kind].dims.includes(c.dim) && !(c.peaceful && KINDS[kind].hostile)) out.push([kind, p]); };
  const dry = !c.inWater && !c.cave && c.outdoors !== false;
  if (c.dim === 'nether') { if (c.nearLava) add('lava_snake', 0.45); return out; }
  if (c.dim === 'moon') { if (dry) add('moon_dolphin', 0.3); return out; }
  if (c.dim !== 'overworld') return out;
  if (c.inWater && !c.cave && c.biome === BIO.OCEAN && c.depth >= 3) add('rainbow_fish', 0.3);
  if (c.inWater && !c.cave && c.biome === BIO.OCEAN && c.depth >= 5 && c.surface) add('giant_turtle', 0.12);
  if (c.sky) add('sky_jellyfish', 0.5);
  if (c.cave) { add('crystal_golem', 0.06); add('mimic', 0.08); return out; }
  if (c.inWater) return out;
  if (dry && (c.biome === BIO.DESERT || c.biome === BIO.BADLANDS)) add('sand_worm', 0.3);
  if (dry && c.biome === BIO.MUSHROOM) add('mushroom_person', 0.5);
  if (dry && (c.biome === BIO.SNOW || c.biome === BIO.ICE_SPIKES)) add('ice_penguin', 0.4);
  if (dry && c.day && (c.biome === BIO.FOREST || c.biome === BIO.CHERRY || c.flowers)) add('flower_fairy', 0.3);
  if (dry && c.day && [BIO.FOREST, BIO.CHERRY, BIO.BAMBOO, BIO.JUNGLE].includes(c.biome)) add('honey_bear', 0.15);
  if (dry && !c.day && c.biome !== BIO.OCEAN) add('shadow_cat', 0.15);
  if (dry && c.day && c.biome !== BIO.OCEAN && c.biome !== BIO.MUSHROOM) add('treasure_goblin', 0.02);
  if (dry && c.biome !== BIO.OCEAN && c.biome !== BIO.MUSHROOM) add('mimic', 0.03);
  return out;
}
// Pick one kind to spawn, or null. counts: { kind: how many exist }. A kind at its cap is never picked.
export function pickMyth(c, counts, rnd = Math.random) {
  const total = Object.values(counts).reduce((s, n) => s + n, 0);
  if (total >= WILD_CAP) return null;
  for (const [kind, p] of spawnCandidates(c)) {
    if ((counts[kind] || 0) >= KINDS[kind].cap) continue;
    if (rnd() < p) return kind;
  }
  return null;
}

// ---------- loot ----------
// Each entry: [item id, least, most, chance 0..1]. Dropped when the creature is beaten (or caught, or opened).
export const LOOT = {
  rainbow_fish: [[ID.RAW_FISH, 1, 1, 1]],
  sand_worm: [[ID.SAND, 2, 4, 1], [ID.GOLD, 1, 3, 0.5], [ID.DIAMOND, 1, 1, 0.12]],
  lava_snake: [[ID.BLAZE_POWDER, 1, 2, 0.8], [ID.COAL, 1, 3, 0.6]],
  ice_penguin: [[ID.FEATHER, 1, 2, 0.8], [ID.RAW_FISH, 1, 1, 0.4]],
  treasure_goblin: [[ID.GOLD, 4, 8, 1], [ID.EMERALD, 1, 3, 0.8], [ID.DIAMOND, 1, 2, 0.5], [ID.CRYSTAL, 1, 2, 0.5]],
  mimic: [[ID.GOLD, 3, 6, 1], [ID.EMERALD, 1, 3, 0.9], [ID.DIAMOND, 1, 2, 0.6], [ID.CRYSTAL, 1, 1, 0.4]],
  crystal_golem: [[ID.CRYSTAL, 2, 4, 1], [ID.AMETHYST, 1, 3, 0.7]],
  honey_bear: [[ID.HONEYCOMB, 1, 2, 0.8]],
};
// What a creature drops: a list of { id, n }. `rnd` returns 0..1.
export function lootFor(kind, rnd = Math.random) {
  const out = [];
  for (const [id, lo, hi, p] of LOOT[kind] || []) {
    if (rnd() >= p) continue;
    out.push({ id, n: lo + Math.floor(rnd() * (hi - lo + 1)) });
  }
  return out;
}

// ---------- the mushroom people's trade ----------
// Give one of these and get mushroom blocks back (the Bouncy Mushroom and the Brown Mushroom Cap are blocks you can build with).
export const MUSH_TRADES = [
  { give: ID.APPLE, get: [{ id: ID.MUSH_RED, n: 3 }, { id: ID.MUSH_STEM, n: 2 }] },
  { give: ID.WHEAT, get: [{ id: ID.MUSH_BROWN, n: 3 }] },
  { give: ID.CARROT, get: [{ id: ID.MUSH_BROWN, n: 4 }] },
  { give: ID.BREAD, get: [{ id: ID.MUSH_RED, n: 4 }, { id: ID.MUSH_BROWN, n: 2 }] },
  { give: ID.GOLDEN_APPLE, get: [{ id: ID.MUSH_RED, n: 8 }, { id: ID.MUSH_BROWN, n: 8 }, { id: ID.MUSH_STEM, n: 8 }] },
];
export const mushTradeFor = heldId => MUSH_TRADES.find(t => t.give === heldId) || null;

// ---------- small gifts ----------
// What a friendly creature gives for an item you hold: { give: item id wanted, get: item id, n }.
export const GIFTS = {
  honey_bear: { give: ID.APPLE, get: ID.HONEYCOMB, n: 2, say: 'Yum! Honey bears share their honeycomb.' },
  ice_penguin: { give: ID.RAW_FISH, get: ID.FEATHER, n: 2, say: 'Gulp! The penguin gives you feathers.' },
  crystal_golem: { give: ID.AMETHYST, get: ID.CRYSTAL, n: 1, say: 'The golem hums and gives you a crystal.' },
};
export const GIFT_COOLDOWN = 20;            // seconds before the same creature gives another
export const giftFor = (kind, heldId) => (GIFTS[kind] && GIFTS[kind].give === heldId ? GIFTS[kind] : null);

// ---------- the treasure goblin ----------
export const GOBLIN = { fear: 14, stay: 80 };      // it runs when you are closer than 14 blocks; it vanishes after 80 seconds
// Which way it runs: a unit vector (x, z) away from the player, bent a little by `bend` (radians) so it zig-zags.
export function fleeDir(from, player, bend = 0) {
  const dx = from.x - player.x, dz = from.z - player.z, l = Math.hypot(dx, dz) || 1;
  const a = Math.atan2(dz, dx) + bend;
  return { x: Math.cos(a), z: Math.sin(a), len: l };
}

// ---------- the sand worm ----------
// hidden (a moving ripple of sand) -> rising -> up (bites) -> sinking -> hidden. Times in seconds.
export const WORM = { notice: 20, pop: 3.5, rise: 0.6, up: 4.5, sink: 0.6, rest: 6, bite: 3, biteEvery: 1.3, reach: 2.6 };
export const newWorm = () => ({ mode: 'hidden', t: WORM.rest * 0.4, biteCd: 0 });
// Advance the worm. hd: distance to the player along the ground. Returns 'bite' on the frame it bites, else ''.
export function wormTick(w, dt, hd, peaceful = false) {
  w.t -= dt;
  w.biteCd = Math.max(0, w.biteCd - dt);
  if (w.mode === 'hidden') {
    if (w.t <= 0 && hd < WORM.pop && !peaceful) { w.mode = 'rising'; w.t = WORM.rise; }
  } else if (w.mode === 'rising') {
    if (w.t <= 0) { w.mode = 'up'; w.t = WORM.up; w.biteCd = 0.3; }
  } else if (w.mode === 'up') {
    if (w.t <= 0 || peaceful) { w.mode = 'sinking'; w.t = WORM.sink; }
    else if (w.biteCd <= 0 && hd < WORM.reach) { w.biteCd = WORM.biteEvery; return 'bite'; }
  } else if (w.mode === 'sinking') {
    if (w.t <= 0) { w.mode = 'hidden'; w.t = WORM.rest; }
  }
  return '';
}
// How much of the worm shows (0 hidden, 1 all the way up).
export function wormRise(w) {
  if (w.mode === 'rising') return 1 - Math.max(0, w.t) / WORM.rise;
  if (w.mode === 'up') return 1;
  if (w.mode === 'sinking') return Math.max(0, w.t) / WORM.sink;
  return 0;
}

// ---------- the mimic chest ----------
export const MIMIC = { bite: 4, chompBite: 2, biteEvery: 1.2, wake: 45 };

// ---------- the shadow cat ----------
// How see-through it is: almost invisible, a little more visible when it is close. Gone (0) by day.
export function shadowAlpha(night, dist) {
  if (!night) return 0;
  return 0.12 + 0.2 * Math.max(0, 1 - dist / 8);
}

// ---------- the giant turtle's island ----------
// Blocks of the little island on its back: [dx, dy, dz, colour] with dy counted up from the shell top.
export const ISLAND = (() => {
  const out = [];
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
    out.push([x, 0, z, 0xe6d8a0]);                       // sand
    out.push([x, 1, z, x === 0 && z === 0 ? 0x8a6a40 : 0x5cb85c]);   // grass (dirt in the middle, under the palm)
  }
  for (let y = 2; y <= 4; y++) out.push([0, y, 0, 0x8a5a2b]);        // a palm trunk
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) out.push([x, 5, z, 0x3cb44a]);   // leaves
  out.push([0, 6, 0, 0x3cb44a]);
  return out;
})();

// ---------- saving ----------
// Only creatures you summoned ("kept") are saved; wild ones come and go.
export const saveWorthy = rec => !!rec.keep;
const r2 = n => Math.round(n * 100) / 100;
export const packMyth = (rec, pos, yaw = 0) => ({ k: rec.kind, x: r2(pos.x), y: r2(pos.y), z: r2(pos.z), yw: r2(yaw), v: rec.variant, h: Math.round(rec.hp), d: rec.dim });
export function unpackMyth(o) {
  if (!o || !isMythKind(o.k) || ![o.x, o.y, o.z].every(Number.isFinite)) return null;
  const rec = newMyth(o.k, { variant: Number.isInteger(o.v) && o.v >= 0 && o.v < 8 ? o.v : 0, keep: true, dim: KINDS[o.k].dims.includes(o.d) ? o.d : undefined });
  if (Number.isFinite(o.h) && o.h > 0) rec.hp = Math.min(o.h, KINDS[o.k].hp);
  return { rec, pos: { x: o.x, y: o.y, z: o.z }, yaw: Number(o.yw) || 0 };
}
