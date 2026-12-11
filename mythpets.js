// Mythcraft pets and rides (section F): Fire Fox, Cloud Whale, Mini Dragons, Robot Dog, Star Deer, Baby Yeti.
// Plain data: petlogic.js adds MYTH_PET_KINDS to its KINDS, and pets.js draws them with mythPetParts (so they ride,
// tame, follow, save and spawn with the rest of the pets). No Three.js here, so Node tests can load it.
// A part: [width, height, depth, x, y, z, color, tag]. The model faces +z, the origin is the feet.
import { PET_I as P, MEAT } from './petitems.js';
import { MYTH_I } from './mythitems.js';

const meat = n => Object.fromEntries(MEAT.map(id => [id, n]));
const FISH = [1051, 1052];       // Raw and Cooked Fish (items.js; test/mythcreatures.test.mjs checks them)
const fish = n => Object.fromEntries(FISH.map(id => [id, n]));
// biome numbers: 0 Plains, 1 Forest, 2 Desert, 3 Snow, 4 Jungle, 5 Mountains, 7 Cherry, 9 Ice Spikes, 10 Badlands, 13 Volcano
export const MYTH_PET_KINDS = {
  fire_fox: { name: 'Fire Fox', w: 0.6, h: 0.8, group: 'pet', speed: 6, jump: 8.5, follows: true, tame: 'item', tameItems: { ...meat(0.4) }, hp: 14,
    wild: { biomes: [2, 10, 13], weight: 0.25, cap: 2 } },
  // The Cloud Whale is a big, friendly flyer: feed it 3 Apples, then ride it (no saddle). Space up, Shift down.
  cloud_whale: { name: 'Cloud Whale', w: 2.2, h: 2.2, group: 'ride', ride: 'fly', speed: 6, vspeed: 5, seat: 2.5, saddle: false, follows: true, flies: true,
    tame: 'item', tameItems: { [P.APPLE]: 0.34, [P.GOLDEN_APPLE]: 1 }, hp: 60, wild: { biomes: [0, 5, 7], weight: 0.06, cap: 1, fly: true } },
  mini_dragon: { name: 'Mini Dragon', w: 0.6, h: 0.6, group: 'pet', speed: 6.5, jump: 8, follows: true, flies: true, tame: 'item', tameItems: { ...meat(0.5) }, hp: 16,
    wild: { biomes: [5, 13, 10], weight: 0.15, cap: 2, fly: true } },
  robot_dog: { name: 'Robot Dog', w: 0.6, h: 0.8, group: 'pet', speed: 6, jump: 8.5, follows: true, attacks: true, dmg: 3, tame: 'auto', tameItems: {}, hp: 30,
    item: MYTH_I.ROBOT_DOG },
  // The Star Deer only comes out at night. Feed it an Apple (3) or a Golden Apple, then ride it: no saddle, and it leaves a trail of stars.
  star_deer: { name: 'Star Deer', w: 0.9, h: 1.7, group: 'ride', ride: 'ground', speed: 9, jump: 11, seat: 1.5, saddle: false, trail: true,
    tame: 'item', tameItems: { [P.APPLE]: 0.34, [P.GOLDEN_APPLE]: 1 }, hp: 30, wild: { biomes: [1, 7], weight: 0.2, cap: 1, night: true } },
  baby_yeti: { name: 'Baby Yeti', w: 0.8, h: 1.1, group: 'pet', speed: 4.5, jump: 8, follows: true, tame: 'item', tameItems: { ...fish(0.5) }, hp: 24,
    wild: { biomes: [3, 9], weight: 0.25, cap: 2 } },
};
export const MYTH_PET_KEYS = Object.keys(MYTH_PET_KINDS);
export const MINI_COLORS = [0xe0402a, 0x3a7ae0, 0x3cb44a, 0xa050e0, 0xf2c230];     // mini dragon scales (the pet's coat picks one)
export const miniColor = coat => MINI_COLORS[((coat % MINI_COLORS.length) + MINI_COLORS.length) % MINI_COLORS.length];

const legs = (x, zf, zb, h, w, c) => [[w, h, w, -x, h / 2, zf, c, 'leg'], [w, h, w, x, h / 2, zf, c, 'leg'], [w, h, w, -x, h / 2, zb, c, 'leg'], [w, h, w, x, h / 2, zb, c, 'leg']];

function foxParts() {
  const o = 0xf07a1a, w = 0xffffff, d = 0x3a2a22, f = 0xffd23a;
  return [
    [0.4, 0.36, 0.7, 0, 0.5, 0, o], [0.36, 0.32, 0.34, 0, 0.66, 0.48, o], [0.2, 0.14, 0.2, 0, 0.58, 0.74, w], [0.07, 0.07, 0.05, 0, 0.64, 0.86, d],
    [0.1, 0.16, 0.08, -0.12, 0.9, 0.44, o], [0.1, 0.16, 0.08, 0.12, 0.9, 0.44, o], [0.06, 0.06, 0.04, -0.1, 0.7, 0.66, d], [0.06, 0.06, 0.04, 0.1, 0.7, 0.66, d],
    [0.3, 0.24, 0.12, 0, 0.42, 0.34, w], [0.22, 0.22, 0.5, 0, 0.52, -0.55, o, 'tail'], [0.18, 0.18, 0.22, 0, 0.52, -0.9, f, 'tail'],
    ...legs(0.12, 0.25, -0.25, 0.32, 0.1, d),
  ];
}
function whaleParts() {
  const b = 0xcfe0ff, w = 0xffffff, d = 0x4a6ab0;
  return [
    [1.9, 1.5, 3.4, 0, 1.2, 0, b], [1.7, 0.6, 3.0, 0, 0.6, 0.1, w], [1.5, 1.2, 1.0, 0, 1.15, 2.1, b],
    [0.16, 0.2, 0.06, -0.7, 1.45, 2.62, 0x1a2a4a], [0.16, 0.2, 0.06, 0.7, 1.45, 2.62, 0x1a2a4a], [0.5, 0.1, 0.06, 0, 0.9, 2.62, 0x1a2a4a],
    [0.8, 0.5, 0.8, -0.4, 2.15, 0.6, w], [0.9, 0.6, 0.9, 0.3, 2.2, -0.4, w], [0.6, 0.4, 0.6, 0, 2.2, 1.4, w],
    [0.5, 0.5, 1.2, 0, 1.2, -2.0, b], [1.6, 0.2, 0.6, 0, 1.2, -2.8, d, 'tail'],
    [0.2, 0.2, 0.9, -1.0, 0.6, 0.6, d], [0.2, 0.2, 0.9, 1.0, 0.6, 0.6, d],
  ];
}
function miniDragonParts(coat) {
  const c = miniColor(coat), belly = 0xf2e6b0, h = 0x20202a;
  return [
    [0.4, 0.34, 0.64, 0, 0.4, 0, c], [0.3, 0.12, 0.5, 0, 0.28, 0, belly], [0.34, 0.3, 0.32, 0, 0.62, 0.42, c], [0.18, 0.12, 0.16, 0, 0.56, 0.62, c],
    [0.06, 0.06, 0.04, -0.1, 0.68, 0.59, h], [0.06, 0.06, 0.04, 0.1, 0.68, 0.59, h], [0.05, 0.14, 0.05, -0.1, 0.86, 0.38, belly], [0.05, 0.14, 0.05, 0.1, 0.86, 0.38, belly],
    [0.14, 0.14, 0.5, 0, 0.36, -0.5, c, 'tail'], [0.08, 0.1, 0.1, 0, 0.5, -0.1, belly], [0.08, 0.1, 0.1, 0, 0.5, 0.15, belly],
    [0.5, 0.05, 0.34, -0.4, 0.62, -0.05, belly, 'wl'], [0.5, 0.05, 0.34, 0.4, 0.62, -0.05, belly, 'wr'],
    [0.1, 0.1, 0.1, -0.12, 0.15, 0.2, c], [0.1, 0.1, 0.1, 0.12, 0.15, 0.2, c],
  ];
}
function robotDogParts() {
  const m = 0xb8c0c8, dk = 0x6d767d, e = 0x4fd6ff, r = 0xe03030;
  return [
    [0.42, 0.4, 0.8, 0, 0.55, 0, m], [0.36, 0.34, 0.34, 0, 0.78, 0.5, m], [0.2, 0.14, 0.14, 0, 0.7, 0.72, dk],
    [0.08, 0.08, 0.05, -0.1, 0.84, 0.68, e, 'eyes'], [0.08, 0.08, 0.05, 0.1, 0.84, 0.68, e, 'eyes'],
    [0.04, 0.2, 0.04, -0.1, 1.04, 0.42, dk], [0.04, 0.2, 0.04, 0.1, 1.04, 0.42, dk], [0.08, 0.08, 0.08, -0.1, 1.16, 0.42, r], [0.08, 0.08, 0.08, 0.1, 1.16, 0.42, r],
    [0.38, 0.08, 0.2, 0, 0.62, 0.36, r], [0.06, 0.06, 0.4, 0, 0.62, -0.55, dk, 'tail'],
    ...legs(0.14, 0.3, -0.3, 0.36, 0.12, dk),
  ];
}
function yetiParts() {
  const w = 0xf4f8ff, s = 0xcfe0f4, f = 0x8ac8f0, d = 0x2a3a5a;
  return [
    [0.7, 0.7, 0.5, 0, 0.78, 0, w], [0.6, 0.5, 0.5, 0, 1.35, 0.05, w], [0.4, 0.26, 0.06, 0, 1.32, 0.33, f], [0.07, 0.07, 0.04, -0.1, 1.38, 0.37, d], [0.07, 0.07, 0.04, 0.1, 1.38, 0.37, d],
    [0.16, 0.08, 0.04, 0, 1.24, 0.37, d], [0.14, 0.2, 0.14, -0.28, 1.68, 0.05, s], [0.14, 0.2, 0.14, 0.28, 1.68, 0.05, s],
    [0.2, 0.6, 0.2, -0.46, 0.8, 0.05, w], [0.2, 0.6, 0.2, 0.46, 0.8, 0.05, w],
    [0.26, 0.34, 0.32, -0.18, 0.17, 0.05, s, 'leg'], [0.26, 0.34, 0.32, 0.18, 0.17, 0.05, s, 'leg'],
  ];
}
function starDeerParts() {
  const b = 0x2a2f7a, spot = 0xfff2a0, a = 0xffe14a, w = 0xe8eeff;
  return [
    [0.7, 0.7, 1.3, 0, 1.0, 0, b], [0.24, 0.6, 0.3, 0, 1.45, 0.62, b], [0.36, 0.34, 0.5, 0, 1.78, 0.78, b], [0.14, 0.12, 0.1, 0, 1.72, 1.06, 0x111122],
    [0.06, 0.06, 0.04, -0.12, 1.84, 1.03, w], [0.06, 0.06, 0.04, 0.12, 1.84, 1.03, w],
    [0.08, 0.5, 0.08, -0.12, 2.2, 0.72, a], [0.08, 0.5, 0.08, 0.12, 2.2, 0.72, a], [0.3, 0.06, 0.06, -0.24, 2.4, 0.72, a], [0.3, 0.06, 0.06, 0.24, 2.4, 0.72, a],
    [0.1, 0.1, 0.1, -0.3, 2.5, 0.72, spot], [0.1, 0.1, 0.1, 0.3, 2.5, 0.72, spot],
    [0.1, 0.1, 0.04, -0.36, 1.2, 0.3, spot], [0.1, 0.1, 0.04, 0.36, 1.1, -0.3, spot], [0.1, 0.1, 0.04, -0.36, 1.0, -0.1, spot], [0.1, 0.1, 0.04, 0.36, 1.25, 0.2, spot],
    [0.2, 0.2, 0.2, 0, 1.2, -0.7, w, 'tail'],
    ...legs(0.22, 0.5, -0.5, 0.65, 0.16, 0x1a1f55),
  ];
}
// The model of a myth pet (pets.js calls this for the kinds it does not draw itself).
export function mythPetParts(rec) {
  switch (rec.kind) {
    case 'fire_fox': return foxParts();
    case 'cloud_whale': return whaleParts();
    case 'mini_dragon': return miniDragonParts(rec.coat);
    case 'robot_dog': return robotDogParts();
    case 'star_deer': return starDeerParts();
    case 'baby_yeti': return yetiParts();
    default: return null;
  }
}
