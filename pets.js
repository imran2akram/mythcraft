// Rides and pets: horses, camels, boats, wolves, cats, pet slimes, unicorns, griffins, dinosaurs,
// magic carpets, robot miners and the pet dragon. They live in their own list (not in mobs.js),
// so hostile-monster code never touches them. main.js calls the functions at the bottom.
// Rules and the save format are in petlogic.js (testable without Three.js).
import * as THREE from 'three';
import { getBlock, isSolid, moveBody, surfaceY, SEA, standableAt, collidesBox, biomeAt } from './world.js';
import { B } from './blocks.js';
import { I, itemName } from './items.js';
import { hitMob, hostilesWithin, nearestHostile } from './mobs.js';
import * as L from './petlogic.js';
import { MEAT } from './petitems.js';
import { mythPetParts } from './mythpets.js';
import { animalPetParts } from './animalmodels.js';
import { spray as animalSpray } from './animals.js';
import { VEHICLE_PARTS, VEHICLE_OF_ITEM } from './vehicles.js';
import * as K7 from './k7fx.js';
import { K7_BOAT_OF_ITEM, hopSpeed } from './k7data.js';
import { STORE_I } from './storeblocks.js';
import { modOn } from './modgate.js';
import { PACK } from './modlist.js';

const { KINDS } = L;
export const PET_KEYS = L.PET_KEYS;
export const petName = key => KINDS[key].name;

const GRAVITY = 28;
const REACH = 4.5;
const TELEPORT_DIST = 22;
const WILD_CAP = 14;
const ORES = new Set([B.COAL, B.IRON, B.DIAMOND, B.REDSTONE_ORE, B.NETHER_QUARTZ_ORE]);
const MINE_EVERY = 10, MINE_RANGE = 6;
const CAT_COATS = [0xe08a3a, 0x222222, 0x9a9a9a, 0xeeeeee, 0xb5835a, 0xd9c7a0];
const RAINBOW = [0xff3b3b, 0xff9a2a, 0xffe14a, 0x4bd16a, 0x4aa8ff, 0xa66bff];
const rnd = Math.random;

const pets = [];                 // every pet, mount and vehicle in the world
let riding = null;               // the one the player sits on
let spawnT = 2;
let prevSneak = false;
const eggs = [];                 // Dragon Eggs that are hatching: { x, y, z, t, mesh }
const particles = [];
const balls = [];                // the dragon's fireballs
let sceneRef = null;

// ---------- models ----------
// A part: [width, height, depth, x, y, z, color, tag]. Tags: leg, wl/wr (wings), tail, saddle, armor, collar,
// nrm/ball (armadillo shapes), eyes.
function horseParts(coat, mane, unicorn) {
  const parts = [
    [0.8, 0.8, 1.5, 0, 1.0, 0, coat], [0.36, 0.8, 0.4, 0, 1.55, 0.7, coat], [0.4, 0.4, 0.7, 0, 1.9, 1.0, coat],
    [0.12, 0.16, 0.1, -0.13, 2.2, 0.85, coat], [0.12, 0.16, 0.1, 0.13, 2.2, 0.85, coat],
    [0.3, 0.2, 0.2, 0, 1.8, 1.4, 0x3a2a22],
    [0.84, 0.12, 0.6, 0, 1.46, 0, 0x7a4a24, 'saddle'],
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push([0.2, 0.6, 0.2, sx * 0.25, 0.3, sz * 0.55, coat, 'leg']);
  if (unicorn) {
    parts.push([0.1, 0.45, 0.1, 0, 2.45, 1.05, 0xffd24a], [0.05, 0.1, 0.05, 0, 2.7, 1.05, 0xffffff]);
    RAINBOW.forEach((c, i) => parts.push([0.14, 0.16, 0.2, 0, 2.05 - i * 0.12, 0.72 - i * 0.1, c]));        // rainbow mane
    RAINBOW.forEach((c, i) => parts.push([0.12, 0.12, 0.14, 0, 1.3 - i * 0.12, -0.8 - i * 0.04, c, 'tail']));  // and tail
  } else {
    parts.push([0.12, 0.7, 0.2, 0, 1.65, 0.5, mane], [0.14, 0.8, 0.14, 0, 1.05, -0.82, mane, 'tail']);
  }
  return parts;
}
const llamaParts = (coat) => {
  const parts = [
    [0.8, 0.9, 1.1, 0, 1.15, 0, coat], [0.4, 1.0, 0.4, 0, 1.75, 0.55, coat], [0.45, 0.45, 0.6, 0, 2.35, 0.7, coat],
    [0.1, 0.25, 0.1, -0.13, 2.7, 0.62, coat], [0.1, 0.25, 0.1, 0.13, 2.7, 0.62, coat], [0.2, 0.15, 0.2, 0, 2.28, 1.0, 0xd8c8a8],
    [0.84, 0.12, 0.6, 0, 1.64, 0, 0x7a4a24, 'saddle'], [0.12, 0.3, 0.12, 0, 1.2, -0.6, coat, 'tail'],
    [0.5, 0.35, 0.05, 0, 1.4, 0.0, 0xc83a3a],
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push([0.2, 0.7, 0.2, sx * 0.25, 0.35, sz * 0.4, coat, 'leg']);
  return parts;
};
const camelParts = () => {
  const c = 0xc9a064, d = 0xa5804a;
  const parts = [
    [1.0, 1.0, 2.0, 0, 1.6, 0, c], [0.6, 0.5, 0.5, 0, 2.35, -0.55, d], [0.6, 0.5, 0.5, 0, 2.35, 0.6, d],
    [0.4, 1.1, 0.4, 0, 2.3, 1.1, c], [0.45, 0.45, 0.8, 0, 3.0, 1.4, c], [0.3, 0.2, 0.3, 0, 2.85, 1.85, d],
    [0.9, 0.08, 0.4, 0, 2.14, 0.02, 0x7a4a24, 'saddle'], [0.2, 0.5, 0.2, 0, 1.6, -1.1, d, 'tail'],
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push([0.25, 1.1, 0.25, sx * 0.35, 0.55, sz * 0.75, c, 'leg']);
  return parts;
};
const wolfParts = (tamed) => {
  const g = 0xc4c4c4, l = 0xeeeeee;
  const parts = [
    [0.5, 0.5, 0.9, 0, 0.6, 0, g], [0.45, 0.4, 0.4, 0, 0.8, 0.6, g], [0.2, 0.18, 0.25, 0, 0.72, 0.88, l],
    [0.12, 0.15, 0.1, -0.15, 1.06, 0.55, g], [0.12, 0.15, 0.1, 0.15, 1.06, 0.55, g], [0.12, 0.12, 0.5, 0, 0.78, -0.65, g, 'tail'],
    [0.52, 0.1, 0.2, 0, 0.8, 0.42, 0xd62b2b, 'collar'], [0.56, 0.22, 0.7, 0, 0.82, 0, 0x9aa4ad, 'armor'],
    [0.5, 0.1, 0.3, 0, 0.74, 0.45, 0xc4ccd2, 'armor'],
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push([0.15, 0.4, 0.15, sx * 0.17, 0.2, sz * 0.3, g, 'leg']);
  return parts;
};
const foxParts = () => {
  const o = 0xe07a2a, w = 0xf4ecdc, parts = [
    [0.4, 0.35, 0.8, 0, 0.45, 0, o], [0.38, 0.32, 0.36, 0, 0.55, 0.55, o], [0.2, 0.15, 0.25, 0, 0.5, 0.8, w], [0.08, 0.14, 0.06, -0.12, 0.8, 0.55, o],
    [0.08, 0.14, 0.06, 0.12, 0.8, 0.55, o], [0.06, 0.06, 0.03, 0, 0.56, 0.95, 0x222222], [0.2, 0.22, 0.6, 0, 0.5, -0.65, o, 'tail'], [0.18, 0.2, 0.15, 0, 0.5, -0.98, w, 'tail'],
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push([0.1, 0.3, 0.1, sx * 0.12, 0.15, sz * 0.25, 0x3a2a22, 'leg']);
  return parts;
};
const striderParts = () => {
  const r = 0xa02a2a, d = 0x6a1a1a, parts = [
    [0.9, 0.9, 0.9, 0, 1.1, 0, r], [0.7, 0.5, 0.15, 0, 1.0, 0.5, d], [0.12, 0.5, 0.5, -0.5, 1.2, 0, d], [0.12, 0.5, 0.5, 0.5, 1.2, 0, d],
    [0.2, 0.2, 0.05, -0.2, 1.4, 0.47, 0xf0e0a0], [0.2, 0.2, 0.05, 0.2, 1.4, 0.47, 0xf0e0a0], [0.8, 0.12, 0.7, 0, 1.58, 0, 0x7a4a24, 'saddle'],
  ];
  for (const sx of [-1, 1]) parts.push([0.2, 0.85, 0.2, sx * 0.28, 0.42, 0, 0x8a2020, 'leg']);
  return parts;
};
const catParts = (coat) => {
  const parts = [
    [0.3, 0.3, 0.7, 0, 0.4, 0, coat], [0.3, 0.28, 0.28, 0, 0.58, 0.45, coat], [0.08, 0.1, 0.06, -0.1, 0.78, 0.45, coat],
    [0.08, 0.1, 0.06, 0.1, 0.78, 0.45, coat], [0.06, 0.06, 0.03, -0.07, 0.6, 0.6, 0x4aa84a], [0.06, 0.06, 0.03, 0.07, 0.6, 0.6, 0x4aa84a],
    [0.08, 0.08, 0.5, 0, 0.5, -0.55, coat, 'tail'], [0.32, 0.06, 0.1, 0, 0.5, 0.32, 0xd62b2b, 'collar'],
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push([0.1, 0.3, 0.1, sx * 0.1, 0.15, sz * 0.25, coat, 'leg']);
  return parts;
};
const armadilloParts = () => [
  [0.5, 0.35, 0.7, 0, 0.3, 0, 0x8a6f5a, 'nrm'], [0.52, 0.15, 0.5, 0, 0.5, 0, 0xb59b82, 'nrm'], [0.22, 0.2, 0.3, 0, 0.3, 0.45, 0x7a6150, 'nrm'],
  [0.1, 0.18, 0.08, 0, 0.5, 0.5, 0x7a6150, 'nrm'], [0.12, 0.1, 0.4, 0, 0.3, -0.5, 0x7a6150, 'nrm'],
  [0.12, 0.15, 0.12, -0.18, 0.08, 0.2, 0x7a6150, 'nrm'], [0.12, 0.15, 0.12, 0.18, 0.08, 0.2, 0x7a6150, 'nrm'],
  [0.12, 0.15, 0.12, -0.18, 0.08, -0.2, 0x7a6150, 'nrm'], [0.12, 0.15, 0.12, 0.18, 0.08, -0.2, 0x7a6150, 'nrm'],
  [0.5, 0.5, 0.5, 0, 0.25, 0, 0xb59b82, 'ball'], [0.52, 0.12, 0.52, 0, 0.25, 0, 0x8a6f5a, 'ball'], [0.52, 0.52, 0.12, 0, 0.25, 0, 0x8a6f5a, 'ball'],
];
const slimeParts = () => [
  [0.7, 0.7, 0.7, 0, 0.35, 0, 0x6fdc4a], [0.4, 0.4, 0.4, 0, 0.35, 0, 0x4fb02f],
  [0.12, 0.12, 0.05, -0.17, 0.45, 0.36, 0x113311], [0.12, 0.12, 0.05, 0.17, 0.45, 0.36, 0x113311], [0.2, 0.06, 0.05, 0, 0.25, 0.36, 0x113311],
];
const griffinParts = () => {
  const b = 0xb88a3b, f = 0xf4efe0, y = 0xf2b01e;
  const parts = [
    [0.9, 0.8, 1.5, 0, 1.0, 0, b], [0.6, 0.6, 0.6, 0, 1.55, 0.95, f], [0.2, 0.2, 0.3, 0, 1.45, 1.35, y],
    [0.1, 0.1, 0.05, -0.15, 1.65, 1.26, 0x222222], [0.1, 0.1, 0.05, 0.15, 1.65, 1.26, 0x222222],
    [2.2, 0.1, 1.1, -1.5, 1.4, 0, 0xf2d26b, 'wl'], [2.2, 0.1, 1.1, 1.5, 1.4, 0, 0xf2d26b, 'wr'],
    [0.2, 0.2, 0.9, 0, 1.0, -1.1, 0x8a6a2b, 'tail'], [0.9, 0.1, 0.6, 0, 1.42, 0, 0x7a4a24, 'saddle'],
  ];
  for (const sx of [-1, 1]) {
    parts.push([0.2, 0.6, 0.2, sx * 0.25, 0.5, 0.5, y, 'leg'], [0.25, 0.6, 0.3, sx * 0.25, 0.5, -0.5, b, 'leg']);
  }
  return parts;
};
const trexParts = () => {
  const g = 0x4a8a3a, d = 0x2e5f24;
  const parts = [
    [1.2, 1.3, 2.2, 0, 2.0, 0, g], [1.22, 0.2, 0.3, 0, 2.3, 0.3, d], [1.22, 0.2, 0.3, 0, 2.3, -0.5, d],
    [0.7, 0.9, 0.8, 0, 2.9, 1.2, g], [1.0, 0.7, 1.1, 0, 3.0, 1.9, g], [0.9, 0.22, 1.0, 0, 2.55, 1.85, 0xcfd9c0],
    [0.16, 0.12, 0.05, -0.3, 3.2, 2.45, 0xffe14a], [0.16, 0.12, 0.05, 0.3, 3.2, 2.45, 0xffe14a],
    [0.15, 0.5, 0.15, -0.55, 2.0, 1.1, g], [0.15, 0.5, 0.15, 0.55, 2.0, 1.1, g],
    [0.6, 0.6, 1.8, 0, 2.0, -1.9, g, 'tail'], [1.0, 0.1, 0.8, 0, 2.67, 0, 0x7a4a24, 'saddle'],
  ];
  for (const sx of [-1, 1]) parts.push([0.5, 1.4, 0.6, sx * 0.4, 0.7, -0.1, d, 'leg']);
  return parts;
};
const triceratopsParts = () => {
  const g = 0x7a8f5a, t = 0xf2ede0;
  const parts = [
    [1.2, 1.1, 2.0, 0, 1.25, 0, g], [1.6, 1.4, 0.15, 0, 1.9, 0.95, 0xc9a24a], [0.8, 0.7, 0.8, 0, 1.4, 1.35, g],
    [0.12, 0.12, 0.6, -0.3, 1.8, 1.75, t], [0.12, 0.12, 0.6, 0.3, 1.8, 1.75, t], [0.14, 0.14, 0.3, 0, 1.45, 1.85, t],
    [0.4, 0.4, 1.0, 0, 1.1, -1.3, g, 'tail'], [1.0, 0.1, 0.8, 0, 1.82, -0.2, 0x7a4a24, 'saddle'],
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push([0.4, 0.7, 0.4, sx * 0.45, 0.35, sz * 0.7, g, 'leg']);
  return parts;
};
const dragonParts = () => {
  const g = 0x3fae5a, d = 0x2a7a3f, y = 0xf2d26b;
  const parts = [
    [1.0, 0.9, 1.8, 0, 1.0, 0, g], [0.8, 0.12, 1.4, 0, 0.58, 0, y], [0.7, 0.6, 0.8, 0, 1.4, 1.2, g], [0.4, 0.3, 0.4, 0, 1.3, 1.75, d],
    [0.1, 0.3, 0.1, -0.2, 1.8, 1.0, y], [0.1, 0.3, 0.1, 0.2, 1.8, 1.0, y],
    [0.12, 0.12, 0.05, -0.2, 1.5, 1.6, 0xffe14a], [0.12, 0.12, 0.05, 0.2, 1.5, 1.6, 0xffe14a],
    [2.0, 0.1, 1.2, -1.5, 1.5, 0, d, 'wl'], [2.0, 0.1, 1.2, 1.5, 1.5, 0, d, 'wr'],
    [0.35, 0.35, 1.5, 0, 0.9, -1.6, g, 'tail'], [0.1, 0.3, 0.1, 0, 1.35, -0.5, y], [0.1, 0.3, 0.1, 0, 1.35, 0.3, y],
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push([0.25, 0.5, 0.25, sx * 0.35, 0.3, sz * 0.5, d, 'leg']);
  return parts;
};
const boatParts = () => [
  [1.2, 0.15, 1.8, 0, 0.1, 0, 0x9a6e3a], [0.12, 0.4, 1.8, -0.6, 0.3, 0, 0xa0743e], [0.12, 0.4, 1.8, 0.6, 0.3, 0, 0xa0743e],
  [1.2, 0.4, 0.12, 0, 0.3, 0.9, 0xa0743e], [1.2, 0.4, 0.12, 0, 0.3, -0.9, 0xa0743e], [0.8, 0.06, 0.3, 0, 0.2, -0.3, 0x7a5230],
];
const carpetParts = () => [
  [1.2, 0.08, 1.6, 0, 0.05, 0, 0xb03ad6], [1.22, 0.09, 0.15, 0, 0.05, 0.8, 0xffd24a], [1.22, 0.09, 0.15, 0, 0.05, -0.8, 0xffd24a],
  [0.5, 0.1, 0.8, 0, 0.05, 0, 0xff7be8],
];
const robotParts = () => [
  [0.5, 0.5, 0.4, 0, 0.6, 0, 0xb8c0c8], [0.4, 0.3, 0.35, 0, 1.0, 0, 0xd0d6dc], [0.08, 0.08, 0.05, -0.1, 1.02, 0.19, 0xff3b2f, 'eyes'],
  [0.08, 0.08, 0.05, 0.1, 1.02, 0.19, 0xff3b2f, 'eyes'], [0.04, 0.2, 0.04, 0, 1.25, 0, 0xff3b2f], [0.12, 0.12, 0.4, 0.35, 0.6, 0.25, 0x666c72],
  [0.18, 0.25, 0.5, -0.22, 0.12, 0, 0x444a50], [0.18, 0.25, 0.5, 0.22, 0.12, 0, 0x444a50],
];

function partsFor(rec) {
  const coat = L.COATS[rec.coat];
  switch (rec.kind) {
    case 'horse': return horseParts(coat, coat === 0x222222 || coat === 0x8c8c8c ? 0x111111 : 0x3a2a22, false);
    case 'unicorn': return horseParts(0xffffff, 0xffffff, true);
    case 'camel': return camelParts();
    case 'llama': return llamaParts([0xe8dcc0, 0xc8a878, 0x8a6a4a, 0xf4f0e8][rec.coat % 4]);
    case 'wolf': return wolfParts();
    case 'fox': return foxParts();
    case 'ocelot': return catParts(0xe8c050);
    case 'strider': return striderParts();
    case 'cat': return catParts(CAT_COATS[rec.coat % CAT_COATS.length]);
    case 'armadillo': return armadilloParts();
    case 'pet_slime': return slimeParts();
    case 'royal_griffin': return griffinParts();
    case 'trex': return trexParts();
    case 'triceratops': return triceratopsParts();
    case 'pet_dragon': return dragonParts();
    case 'boat': return boatParts();
    case 'magic_carpet': return carpetParts();
    case 'robot_miner': return robotParts();
    default: return VEHICLE_PARTS[rec.kind] ? VEHICLE_PARTS[rec.kind]() : (mythPetParts(rec) || animalPetParts(rec) || robotParts());      // vehicles (vehicles.js), Mythcraft pets (mythpets.js)
  }
}

// The box parts of a pet kind (for Block Lab sprites): null for a kind pets.js does not draw.
export function petParts(kind) {
  if (!L.KINDS[kind]) return null;
  return Array.from(partsFor({ kind, coat: 0, name: '', age: 0 }));
}

function buildModel(rec) {
  const group = new THREE.Group();
  const u = group.userData;
  u.legs = []; u.wings = []; u.tails = []; u.tagged = {};
  for (const [w, h, d, x, y, z, color, tag] of partsFor(rec)) {
    const mat = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    let holder = mesh;
    if (tag === 'leg') {                      // a leg swings from its top
      holder = new THREE.Group();
      holder.position.set(x, y + h / 2, z);
      mesh.position.set(0, -h / 2, 0);
      holder.add(mesh);
      u.legs.push({ g: holder, phase: (x > 0 ? 1 : 0) + (z > 0 ? 1 : 0) });
    } else if (tag === 'wl' || tag === 'wr') { // a wing flaps from its inner edge
      holder = new THREE.Group();
      const s = Math.sign(x);
      holder.position.set(x - s * w / 2, y, z);
      mesh.position.set(s * w / 2, 0, 0);
      holder.add(mesh);
      u.wings.push({ g: holder, s });
    } else {
      mesh.position.set(x, y, z);
      if (tag === 'tail') u.tails.push(mesh);
    }
    if (tag) (u.tagged[tag] = u.tagged[tag] || []).push({ node: holder, mat });
    group.add(holder);
  }
  return group;
}

// A name above a tamed pet.
export function nameSprite(text) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, 256, 48);
  g.fillStyle = '#ffffff'; g.font = '28px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 26);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  sprite.scale.set(1.6, 0.3, 1);
  return sprite;
}

// ---------- making pets ----------
function addPet(rec, x, y, z, yaw = 0) {
  const def = KINDS[rec.kind];
  const group = buildModel(rec);
  sceneRef.add(group);
  const p = {
    rec, def, group, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), half: def.w / 2, height: def.h,
    onGround: false, bumpX: false, bumpZ: false, yaw, scale: 1, tag: null, tagged: false,
    wanderT: 0, wx: 0, wz: 0, target: null, atkCd: 0, hopT: 0, hopVx: 0, hopVz: 0, animT: rnd() * 10, speedNow: 0,
    ridden: false, buckT: 0, dashT: 0, dashCd: 0, rollT: 0, scuteT: 0, downT: 0, mineT: MINE_EVERY, trailT: 0, healT: 0,
    fearT: 0, noOre: false, flyPhase: rnd() * 6, hold: 0,
  };
  pets.push(p);
  syncLook(p);
  return p;
}

// Make a model match its record: scale, saddle, armour, collar, name tag.
function syncLook(p) {
  const rec = p.rec, def = p.def, tg = p.group.userData.tagged;
  const scale = rec.kind === 'pet_dragon' ? L.dragonScale(rec) : 1;
  p.scale = scale;
  p.group.scale.setScalar(scale);
  p.half = def.w * scale / 2;
  p.height = def.h * scale;
  const show = (tag, on) => { for (const t of tg[tag] || []) t.node.visible = on; };
  show('saddle', rec.saddled);
  show('armor', rec.armor);
  show('collar', rec.tamed);
  show('nrm', !p.rollT);
  show('ball', p.rollT > 0);
  const named = (rec.tamed || rec.named) && def.group !== 'vehicle';
  if (named && !p.tag) { p.tag = nameSprite(rec.name); if (p.tag) p.group.add(p.tag); }
  if (p.tag) p.tag.position.y = (def.h + 0.6) ;     // (the group is scaled, so this scales too)
  const eyes = tg.eyes || [];
  for (const e of eyes) e.mat.color.setHex(rec.mine ? 0x4bd16a : 0xff3b2f);
}

function removePet(p) {
  if (riding === p) riding = null;
  sceneRef.remove(p.group);
  const i = pets.indexOf(p);
  if (i >= 0) pets.splice(i, 1);
}

// Put a pet in the world. opts: { tamed, name }. Returns it.
export function spawnPet(scene, kind, pos, opts = {}) {
  sceneRef = scene;
  const rec = L.newPet(kind, opts);
  if (kind === 'pet_dragon') rec.tamed = true;
  const p = addPet(rec, pos.x, pos.y, pos.z, rnd() * 6.28);
  if (KINDS[kind].group === 'vehicle') p.group.position.copy(p.pos);
  return p;
}

// ---------- particles and fireballs ----------
const cube = new THREE.BoxGeometry(1, 1, 1);
const puffMats = new Map();
function puff(pos, color, n = 6, spread = 0.6, up = 1.5, size = 0.16, life = 0.8) {
  if (!sceneRef) return;
  if (!puffMats.has(color)) puffMats.set(color, new THREE.MeshBasicMaterial({ color }));
  for (let i = 0; i < n && particles.length < 220; i++) {
    const mesh = new THREE.Mesh(cube, puffMats.get(color));
    mesh.position.set(pos.x + (rnd() - 0.5) * spread, pos.y + (rnd() - 0.5) * spread * 0.5, pos.z + (rnd() - 0.5) * spread);
    mesh.scale.setScalar(size);
    sceneRef.add(mesh);
    particles.push({ mesh, vel: new THREE.Vector3((rnd() - 0.5) * spread * 2, up * (0.4 + rnd() * 0.6), (rnd() - 0.5) * spread * 2), life, max: life, size });
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const q = particles[i];
    q.life -= dt;
    q.mesh.position.addScaledVector(q.vel, dt);
    q.vel.y -= 2 * dt;
    q.mesh.scale.setScalar(Math.max(0.001, q.size * q.life / q.max));
    if (q.life <= 0) { sceneRef.remove(q.mesh); particles.splice(i, 1); }
  }
}

const fireMat = new THREE.MeshBasicMaterial({ color: 0xff8a1a });
// The grown dragon's fireball: hurts monsters, never breaks blocks.
function shootFireball(from, dir) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), fireMat);
  mesh.position.copy(from);
  sceneRef.add(mesh);
  balls.push({ mesh, pos: from.clone(), vel: dir.clone().multiplyScalar(20), life: 2.5 });
}
function updateBalls(dt) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const f = balls[i];
    f.pos.addScaledVector(f.vel, dt);
    f.mesh.position.copy(f.pos);
    f.mesh.rotation.x += dt * 8;
    f.life -= dt;
    const hit = hostilesWithin(f.pos, 1.4)[0];
    const wall = isSolid(Math.floor(f.pos.x), Math.floor(f.pos.y), Math.floor(f.pos.z));
    if (hit) hitMob(hit, 8, f.pos);
    if (hit || wall || f.life <= 0) {
      puff(f.pos, 0xff8a1a, 8, 0.8, 1.5, 0.2, 0.5);
      sceneRef.remove(f.mesh);
      balls.splice(i, 1);
    }
  }
}

// ---------- movement ----------
const waterAt = (x, y, z) => getBlock(Math.floor(x), Math.floor(y), Math.floor(z)) === B.WATER;

// Walk-and-fall physics for ground animals. (wx, wz) is the wanted direction, 0 for standing.
function groundStep(p, dt, wx, wz, speed) {
  const def = p.def;
  if (def.hop) {                                 // slimes hop: still on the ground, moving in the air
    if (p.onGround) {
      p.vel.x = p.vel.z = 0;
      p.hopT -= dt;
      if ((wx || wz) && p.hopT <= 0) { p.hopT = 0.5; p.vel.y = def.jump; p.hopVx = wx * speed; p.hopVz = wz * speed; }
    } else { p.vel.x = p.hopVx; p.vel.z = p.hopVz; }
  } else {
    const k = Math.min(1, 10 * dt);
    p.vel.x += (wx * speed - p.vel.x) * k;
    p.vel.z += (wz * speed - p.vel.z) * k;
  }
  p.vel.y = Math.max(p.vel.y - GRAVITY * dt, -30);
  if (waterAt(p.pos.x, p.pos.y + p.height * 0.5, p.pos.z)) p.vel.y = Math.max(p.vel.y, 2.2);   // swim at the top
  moveBody(p, dt);
  if (def.lava) {                                // striders stand on top of lava
    const bx = Math.floor(p.pos.x), bz = Math.floor(p.pos.z), fy = Math.floor(p.pos.y - 0.05);
    if (getBlock(bx, fy, bz) === B.LAVA && getBlock(bx, fy + 1, bz) !== B.LAVA && p.vel.y <= 0) { p.pos.y = fy + 1; p.vel.y = 0; p.onGround = true; }
  }
  if (p.onGround && p.vel.y < 0) p.vel.y = 0;
  if (p.onGround && (p.bumpX || p.bumpZ) && (wx || wz) && !def.hop) p.vel.y = hopSpeed(def);   // hop up steps (a monster truck hops higher: k7data.js)
  p.speedNow = Math.hypot(p.vel.x, p.vel.z);
}

// Flying physics: (wx, wz) sideways, vy up or down.
function flyStep(p, dt, wx, wz, vy, speed, vspeed) {
  const k = Math.min(1, 6 * dt);
  p.vel.x += (wx * speed - p.vel.x) * k;
  p.vel.z += (wz * speed - p.vel.z) * k;
  p.vel.y += (vy * vspeed - p.vel.y) * k;
  moveBody(p, dt);
  p.speedNow = Math.hypot(p.vel.x, p.vel.z);
}

// The top of the water near (x, y, z), or null if there is none.
function waterTop(x, y, z) {
  const bx = Math.floor(x), bz = Math.floor(z);
  for (let by = Math.floor(y) + 2; by >= Math.floor(y) - 3; by--) {
    if (getBlock(bx, by, bz) === B.WATER && getBlock(bx, by + 1, bz) !== B.WATER) return by + 0.9;
  }
  return null;
}

// Trains: they only move along rails (any rail block, also powered ones), and stop where the rails end.
const isRailId = id => id >= B.RAIL_NS && id <= B.POWERED_RAIL_EW_ON;
function railStep(p, dt, wx, wz, speed) {
  p.speedNow = 0;
  p.vel.set(0, 0, 0);
  const dx = Math.abs(wx) >= Math.abs(wz) ? Math.sign(wx) : 0, dz = dx ? 0 : Math.sign(wz);
  if (!dx && !dz) return;
  const nx = p.pos.x + dx * speed * dt, nz = p.pos.z + dz * speed * dt;
  const y = Math.floor(p.pos.y + 0.2);
  for (const dy of [0, -1, 1]) {
    if (!isRailId(getBlock(Math.floor(nx), y + dy, Math.floor(nz)))) continue;
    p.pos.set(dz ? Math.floor(nx) + 0.5 : nx, y + dy + 0.1, dx ? Math.floor(nz) + 0.5 : nz);
    p.speedNow = speed;
    return;
  }
}

// Boats: fast on water, and they stop at the shore.
function boatStep(p, dt, wx, wz, speed) {
  const nx = p.pos.x + wx * speed * dt, nz = p.pos.z + wz * speed * dt;
  const top = (wx || wz) ? waterTop(nx, p.pos.y, nz) : null;
  p.speedNow = 0;
  if (top !== null) { p.pos.x = nx; p.pos.z = nz; p.pos.y = top; p.speedNow = speed; return; }
  const here = waterTop(p.pos.x, p.pos.y, p.pos.z);
  if (here !== null) p.pos.y = here;
  else { p.vel.y = Math.max(p.vel.y - GRAVITY * dt, -30); moveBody(p, dt); }
}

function teleportNear(p, ppos) {
  for (let t = 0; t < 12; t++) {
    const a = rnd() * 6.28, r = 1.5 + rnd() * 2;
    const x = Math.floor(ppos.x + Math.cos(a) * r), z = Math.floor(ppos.z + Math.sin(a) * r);
    if (p.def.flies) { p.pos.set(x + 0.5, ppos.y + 2.5, z + 0.5); p.vel.set(0, 0, 0); return; }
    for (let y = Math.floor(ppos.y) + 3; y >= Math.floor(ppos.y) - 4; y--) {
      if (standableAt(x, y, z)) { p.pos.set(x + 0.5, y, z + 0.5); p.vel.set(0, 0, 0); return; }
    }
  }
  p.pos.set(ppos.x, ppos.y + 0.5, ppos.z);      // nothing free: stand with the player
  p.vel.set(0, 0, 0);
}

const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- AI ----------
// Wild animals wander about. Armadillos roll up when something scares them.
function wildAI(p, dt, player) {
  const def = p.def;
  if (p.rec.kind === 'armadillo') {
    p.rollT = Math.max(0, p.rollT - dt);
    const scary = dist2(p.pos, player.body.pos) < 3.5 || hostilesWithin(p.pos, 5).length > 0;
    if (scary && p.rollT <= 0.1) { p.rollT = 4; syncLook(p); }
    if (p.rollT <= 0 && p.group.userData.tagged.ball[0].node.visible) syncLook(p);
    if (p.rollT > 0) { groundStep(p, dt, 0, 0, 0); return; }
  }
  if (def.wild && def.wild.fly) {                 // wild griffins glide in big circles
    p.flyPhase += dt * 0.25;
    const wx = Math.cos(p.flyPhase), wz = -Math.sin(p.flyPhase);
    flyStep(p, dt, wx, wz, Math.sin(p.flyPhase * 3) * 0.4, 3, 2);
    if (p.bumpX || p.bumpZ) p.flyPhase += 1.5;
    return;
  }
  p.wanderT -= dt;
  if (p.wanderT <= 0) {
    p.wanderT = 1.5 + rnd() * 3;
    const a = rnd() * 6.28;
    p.wx = rnd() < 0.4 ? 0 : Math.cos(a); p.wz = p.wx ? Math.sin(a) : 0;
  }
  if (waterAt(p.pos.x + p.wx * 1.2, p.pos.y, p.pos.z + p.wz * 1.2)) { p.wx = -p.wx; p.wz = -p.wz; }     // stay out of lakes
  groundStep(p, dt, p.wx, p.wz, def.speed * 0.4);
}

// A pet that follows its owner: teleports when far, comes when called, wolves fight.
function followAI(p, dt, player) {
  const def = p.def, rec = p.rec, pp = player.body.pos;
  p.atkCd = Math.max(0, p.atkCd - dt);
  if (rec.sit && !def.flies) { groundStep(p, dt, 0, 0, 0); return; }
  const d = dist2(p.pos, pp);
  if (d > TELEPORT_DIST || Math.abs(p.pos.y - pp.y) > 14) { teleportNear(p, pp); return; }
  let tx = pp.x, tz = pp.z, ty = pp.y, stop = def.flies ? 3 : 3.5, speed = def.speed * (d > 10 ? 1.3 : 1);
  // wolves go for a monster the player attacked (or that attacked the player)
  if (def.attacks && p.target) {
    const t = p.target;
    if (t.hp <= 0 || Math.hypot(t.pos.x - p.pos.x, t.pos.z - p.pos.z) > 30) p.target = null;
    else { tx = t.pos.x; tz = t.pos.z; ty = t.pos.y; stop = 1.1; speed = def.speed * 1.3; wolfFight(p, t); }
  }
  if (rec.sit) { flyHover(p, dt, pp); return; }
  const dx = tx - p.pos.x, dz = tz - p.pos.z, hd = Math.hypot(dx, dz);
  if (def.flies) {                               // the dragon flies beside you, a little up and to the right
    const side = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const gx = (p.target ? tx : pp.x + side.x * 2.5) - p.pos.x, gz = (p.target ? tz : pp.z + side.z * 2.5) - p.pos.z;
    const gy = (p.target ? ty + 1.5 : pp.y + 2.2 + Math.sin(p.animT * 1.3) * 0.4) - p.pos.y;
    const gl = Math.hypot(gx, gz) || 1;
    const move = gl > 1.5 ? Math.min(1, gl / 4) : 0;
    flyStep(p, dt, gx / gl * move, gz / gl * move, Math.max(-1, Math.min(1, gy)), speed, 5);
    return;
  }
  const go = hd > stop;
  if (!go) {
    p.wanderT -= dt;
    if (p.wanderT <= 0) { p.wanderT = 2 + rnd() * 3; const a = rnd() * 6.28; p.wx = rnd() < 0.6 ? 0 : Math.cos(a) * 0.5; p.wz = p.wx ? Math.sin(a) * 0.5 : 0; }
    groundStep(p, dt, p.wx, p.wz, speed * 0.5);
  } else groundStep(p, dt, dx / hd, dz / hd, speed);
}
function flyHover(p, dt) { flyStep(p, dt, 0, 0, 0, 0, 3); }

// A wolf bites its target, and gets bitten back a little. Wolf Armor halves what it takes.
function wolfFight(p, t) {
  const d = Math.hypot(t.pos.x - p.pos.x, t.pos.z - p.pos.z);
  if (d > 1.6 + t.half || p.atkCd > 0) return;
  p.atkCd = 1;
  hitMob(t, p.def.dmg, p.pos);
  const back = L.wolfDamage(p.rec, Math.min(8, t.def.dmg || 0) * 0.5);
  hurtPet(p, back);
}

function hurtPet(p, n) {
  if (n <= 0 || p.downT > 0) return;
  p.rec.hp -= n;
  if (p.rec.hp <= 0) { p.rec.hp = 0; p.downT = 20; p.rec.sit = true; p.target = null; puff(p.pos, 0xaaaaaa, 6); }
}

// Cats make creepers keep away.
function catAura(p, dt) {
  p.fearT -= dt;
  if (p.fearT > 0) return;
  p.fearT = 0.4;
  for (const m of hostilesWithin(p.pos, 8)) if (m.key === 'creeper') m.fearT = 2.5;
}

// The robot mines ore nearby every 10 seconds while it is switched on.
function robotAI(p, dt, player, ctx) {
  const rec = p.rec;
  if (!rec.mine) return;
  p.mineT -= dt;
  if (p.mineT > 0) return;
  p.mineT = MINE_EVERY;
  const c = { x: Math.floor(p.pos.x), y: Math.floor(p.pos.y), z: Math.floor(p.pos.z) };
  let best = null, bd = Infinity;
  for (let dy = -MINE_RANGE; dy <= MINE_RANGE; dy++) for (let dz = -MINE_RANGE; dz <= MINE_RANGE; dz++) for (let dx = -MINE_RANGE; dx <= MINE_RANGE; dx++) {
    const d = dx * dx + dy * dy + dz * dz;
    if (d < bd && ORES.has(getBlock(c.x + dx, c.y + dy, c.z + dz))) { bd = d; best = [c.x + dx, c.y + dy, c.z + dz]; }
  }
  if (!best) {
    if (!p.noOre) ctx.toast('🤖 Robot Miner', 'No ore within 6 blocks. Walk to a cave and I will keep looking!');
    p.noOre = true;
    return;
  }
  p.noOre = false;
  const name = ctx.mineBlock(best[0], best[1], best[2]);
  puff({ x: best[0] + 0.5, y: best[1] + 0.5, z: best[2] + 0.5 }, 0xff3b2f, 8, 0.8, 1, 0.12, 0.5);
  if (name) ctx.toast('🤖 Robot Miner', `Mined ${name} for you!`);
}

// ---------- riding ----------
function mount(p, ctx) {
  if (riding) return;
  riding = p;
  p.ridden = true;
  p.rec.sit = false;
  p.buckT = p.rec.tamed ? 0 : 2 + rnd() * 2.5;
  p.target = null;
  const pl = ctx.player;
  pl.body.vel.set(0, 0, 0);
  pl.flying = false;
  ctx.toast(`🐎 Riding ${p.rec.name} the ${p.def.name}`, p.def.ride === 'fly' ? 'Space = up, Shift = down. Shift on the ground to get off.' : 'WASD steers. Shift gets you off.');
}

function dismount(ctx, thrown) {
  const p = riding;
  if (!p) return;
  riding = null;
  p.ridden = false;
  const pl = ctx.player;
  const px = Math.cos(p.yaw) * (p.def.w / 2 + 0.6), pz = -Math.sin(p.yaw) * (p.def.w / 2 + 0.6);
  let y = p.pos.y;
  for (let t = 0; t < 8 && collidesBox(p.pos.x + px, y, p.pos.z + pz, 0.3, 1.8); t++) y += 0.5;
  pl.body.pos.set(p.pos.x + px, y + 0.05, p.pos.z + pz);
  pl.body.vel.set(0, thrown ? 7 : 0, 0);
  pl.fallPeak = pl.body.pos.y;
  if (p.def.noFall) pl.fallPeak = pl.body.pos.y;
}

// A ridden mount moves with the player's keys. input: { wx, wz, jump, sneak, sprint }.
let boatMulFn = () => 1;
export const setBoatMul = f => { boatMulFn = f; };
function rideStep(p, dt, input, ctx) {
  const def = p.def;
  p.atkCd = Math.max(0, p.atkCd - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.dashT = Math.max(0, p.dashT - dt);
  if (def.dash && input.sprint && (input.wx || input.wz) && p.dashCd <= 0 && p.dashT <= 0) { p.dashT = 1.5; p.dashCd = 6; }
  const speed = def.speed * (p.dashT > 0 ? 2.4 : 1) * (def.ride === 'boat' ? boatMulFn() : 1) * (def.k7 ? K7.speedMul(p) : 1);      // (the Pirate Hat: faster boats)
  if (def.ride === 'ground') {
    if (input.jump && p.onGround) p.vel.y = def.jump;
    groundStep(p, dt, input.wx, input.wz, speed);
  } else if (def.ride === 'fly') {
    flyStep(p, dt, input.wx, input.wz, (input.jump ? 1 : 0) - (input.sneak ? 1 : 0), speed, def.vspeed);
  } else if (def.ride === 'rail') {
    railStep(p, dt, input.wx, input.wz, speed);
  } else if (def.ride === 'hover') {                 // hovercraft: over water and over land
    if (waterTop(p.pos.x + input.wx * speed * dt, p.pos.y, p.pos.z + input.wz * speed * dt) !== null) boatStep(p, dt, input.wx, input.wz, speed);
    else groundStep(p, dt, input.wx, input.wz, speed);
  } else {
    boatStep(p, dt, input.wx, input.wz, speed);
  }
  if (input.wx || input.wz) p.yaw = Math.atan2(input.wx, input.wz);
  if (def.heals && ctx.player.health < 20) ctx.heal(def.heals * dt);          // the unicorn heals its rider slowly
  if (def.trail && p.speedNow > 1) {
    p.trailT -= dt;
    if (p.trailT <= 0) { p.trailT = 0.05; puff({ x: p.pos.x, y: p.pos.y + 0.3, z: p.pos.z }, RAINBOW[Math.floor(rnd() * 6)], 1, 0.4, 0.3, 0.2, 0.9); }
  }
  // a wild mount bucks its rider off a few times, then it is tame
  if (!p.rec.tamed) {
    p.buckT -= dt;
    if (p.buckT <= 0) {
      const done = L.buckOff(p.rec);
      dismount(ctx, true);
      if (done) { syncLook(p); puff(p.pos, 0xff7be8, 10, 1, 1.5); ctx.toast(`💖 ${p.rec.name} is tame!`, `Now give it a Saddle (right-click) and ride away.`); }
      else ctx.toast('Whoa!', `The ${def.name} bucked you off! (${p.rec.bucks} of ${L.BUCKS_TO_TAME}) Climb back on.`);
    }
  }
}

// ---------- per frame ----------
// Call once a frame. input: { wx, wz, jump, sneak, sprint }. Returns true while the player is riding
// (main.js then lets the mount carry the player).
export function update(dt, input, ctx) {
  sceneRef = ctx.scene;
  updateParticles(dt);
  updateBalls(dt);
  K7.update(dt, ctx);
  updateEggs(dt, ctx);
  const dim = ctx.dim();
  const pl = ctx.player;
  const snk = !!input.sneak;
  if (riding && snk && !prevSneak) {                         // Shift gets you off (a flyer must be on the ground)
    if (riding.def.ride !== 'fly' || riding.onGround) dismount(ctx, false);
  }
  prevSneak = snk;
  for (let i = pets.length - 1; i >= 0; i--) {
    const p = pets[i];
    if (!p.rec.tamed && dim !== 'overworld' && p.def.group !== 'vehicle' && !p.def.lava) { removePet(p); continue; }
    if (!p.rec.tamed && p.def.group !== 'vehicle' && dist2(p.pos, pl.body.pos) > 90) { removePet(p); continue; }
    p.group.visible = p.def.group !== 'vehicle' || dim === 'overworld';     // boats and carpets stay in the Overworld
    updateOne(p, dt, input, ctx);
  }
  if (!ctx.peaceful) spawnTick(dt, pl.body.pos, ctx);
  if (riding) {
    const p = riding;
    pl.body.pos.set(p.pos.x, p.pos.y + p.def.seat * p.scale, p.pos.z);
    pl.body.vel.set(0, 0, 0);
    pl.body.onGround = true;
    pl.fallPeak = pl.body.pos.y;
    return true;
  }
  return false;
}

function updateOne(p, dt, input, ctx) {
  const def = p.def, rec = p.rec, player = ctx.player;
  p.animT += dt;
  if (p.hold > 0 && !p.ridden) {                        // told to wait (/pet come)
    p.hold -= dt;
    p.vel.set(0, 0, 0);                                 // (frozen in the air, at eye level)
  } else if (p.downT > 0) {                                   // a pet that was hurt too much rests, then gets up
    p.downT -= dt;
    groundStep(p, dt, 0, 0, 0);
    if (p.downT <= 0) { rec.hp = def.hp / 2; rec.sit = false; }
  } else if (p.ridden) {
    rideStep(p, dt, input, ctx);
  } else if (def.group === 'vehicle') {
    if (def.ride === 'boat') boatStep(p, dt, 0, 0, 0);   // (carpets just hover)
    else if (def.rest) groundStep(p, dt, 0, 0, 0);       // cars, planes...: settle on the ground when nobody drives
  } else if ((rec.tamed && def.follows) || rec.led) {
    if (rec.kind === 'pet_dragon') updateDragonAge(p, dt, ctx);
    if (def.growsInto && rec.tamed && L.growDragon(rec, dt)) growInto(p, ctx);
    if (def.hunts && rec.tamed && !rec.sit) lionHunt(p, dt, ctx);
    followAI(p, dt, player);
    if (def.scaresCreepers) catAura(p, dt);
    if (def.miner) robotAI(p, dt, player, ctx);
  } else {
    wildAI(p, dt, player);
  }
  if (def.k7) K7.tick(p, dt, input, ctx);                // sirens, ambulance heal, glider, UFO beam (k7fx.js)
  p.scuteT = Math.max(0, p.scuteT - dt);
  if (p.pos.y < -20) teleportNear(p, player.body.pos);   // fell out of the world
  animate(p, dt);
}

function updateDragonAge(p, dt, ctx) {
  if (L.growDragon(p.rec, dt)) grewUp(p, ctx);
  else if (Math.abs(p.scale - L.dragonScale(p.rec)) > 0.02) syncLook(p);
}
// A tamed cub becomes its grown-up kind (lion cub -> lion): same name, health topped up, new model.
function growInto(p, ctx) {
  const to = p.def.growsInto, nd = KINDS[to];
  if (!nd) return;
  const keepName = p.rec.name && p.rec.name !== p.def.name ? p.rec.name : nd.name;
  sceneRef.remove(p.group);
  p.rec.kind = to; p.rec.name = keepName; p.rec.hp = nd.hp;
  p.def = nd;
  p.group = buildModel(p.rec);
  sceneRef.add(p.group);
  syncLook(p);
  puff(p.pos, 0xffd24a, 14, 1.2, 2, 0.2, 1);
  ctx.toast(`🦁 ${keepName} grew up!`, 'Your lion now fights monsters for you, guards you and sometimes brings you meat. Right-click to make it sit or follow.');
}
// A grown lion now and then catches you a meal (raw meat into your bag), every 4 minutes or so.
function lionHunt(p, dt, ctx) {
  p.huntT = (p.huntT ?? 240) - dt;
  if (p.huntT > 0) return;
  p.huntT = 200 + rnd() * 80;
  const meatId = MEAT[0];
  if (meatId && ctx.addItem(meatId)) said(ctx, `🦁 ${p.rec.name || 'Your lion'} brought you food!`, 'It caught you some raw meat.');
}
function grewUp(p, ctx) {
  syncLook(p);
  puff(p.pos, 0xffd24a, 14, 1.2, 2, 0.2, 1);
  ctx.toast('🐉 Your dragon grew up!', 'Right-click it to ride. Space = up, Shift = down, left-click = fireball.');
}

// Legs, wings, tails and little bobs.
function animate(p, dt) {
  const u = p.group.userData, t = p.animT;
  const moving = Math.min(1, p.speedNow / 3);
  for (const l of u.legs) l.g.rotation.x = Math.sin(t * 9 + l.phase * Math.PI) * 0.7 * moving;
  const air = p.def.ride === 'fly' || p.def.flies || (p.def.wild && p.def.wild.fly);
  for (const w of u.wings) w.g.rotation.z = w.s * Math.sin(t * (air ? 7 : 2)) * (air ? 0.7 : 0.15);
  for (const tl of u.tails) tl.rotation.x = Math.sin(t * 5) * 0.15;
  let bob = 0;
  if (p.rec.kind === 'magic_carpet') bob = 0.05 + Math.sin(t * 2.5) * 0.04;
  if (p.rec.kind === 'boat') bob = Math.sin(t * 2) * 0.03;
  if (p.def.flies) bob = Math.sin(t * 2) * 0.08;
  p.group.position.set(p.pos.x, p.pos.y + bob, p.pos.z);
  // face where it is going (a ridden one faces where you steer)
  if (p.speedNow > 0.3 && !p.ridden) p.yaw = Math.atan2(p.vel.x, p.vel.z);
  let diff = p.yaw - p.group.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  p.group.rotation.y += diff * Math.min(1, dt * 8);
  const sit = p.rec.sit && p.rec.tamed && p.def.follows && !p.def.flies && p.def.group === 'pet';
  const sy = p.def.hop ? 1 + Math.max(-0.2, Math.min(0.3, p.vel.y * 0.02)) : sit ? 0.78 : 1;
  p.group.scale.set(p.scale, p.scale * sy, p.scale);
  const hurt = p.downT > 0;
  for (const mats of Object.values(u.tagged)) for (const m of mats) if (m.mat.emissive) m.mat.emissive.setHex(hurt ? 0x550000 : 0);
}

// ---------- wild spawns ----------
function spawnTick(dt, ppos, ctx) {
  spawnT -= dt;
  if (spawnT > 0) return;
  spawnT = 2;
  if (ctx.dim() === 'nether') { spawnStrider(ctx, ppos); return; }
  if (ctx.dim() !== 'overworld') return;
  if (pets.filter(p => !p.rec.tamed && p.def.group !== 'vehicle').length >= WILD_CAP) return;
  const a = rnd() * 6.28, d = 24 + rnd() * 14;
  const x = Math.floor(ppos.x + Math.cos(a) * d), z = Math.floor(ppos.z + Math.sin(a) * d);
  const sy = surfaceY(x, z);
  if (sy < 1 || getBlock(x, sy + 1, z) !== B.AIR) return;                 // not under water or trees
  const kind = L.pickWild(biomeAt(x, z), sy <= SEA + 2, ctx.night(), rnd);
  if (!kind) return;
  const def = KINDS[kind];
  if (pets.filter(p => p.rec.kind === kind && !p.rec.tamed).length >= def.wild.cap) return;
  const y = def.wild.fly ? sy + 9 + rnd() * 3 : sy + 1;
  const p = spawnPet(ctx.scene, kind, { x: x + 0.5, y, z: z + 0.5 });
  if (kind === 'horse' || kind === 'unicorn') p.rec.coat = kind === 'horse' ? Math.floor(rnd() * L.COATS.length) : 0;
  syncLook(rebuild(p));
}
// Striders live on the Nether's lava: find a lava top a little way off and put one there (never more than 3).
function spawnStrider(ctx, ppos) {
  if (pets.filter(p => p.rec.kind === 'strider' && !p.rec.tamed).length >= 3 || rnd() > 0.4) return;
  const a = rnd() * 6.28, d = 14 + rnd() * 16;
  const x = Math.floor(ppos.x + Math.cos(a) * d), z = Math.floor(ppos.z + Math.sin(a) * d);
  for (let y = 40; y >= 4; y--) {
    if (getBlock(x, y, z) === B.LAVA && getBlock(x, y + 1, z) === B.AIR) { syncLook(spawnPet(ctx.scene, 'strider', { x: x + 0.5, y: y + 1, z: z + 0.5 })); return; }
  }
}
// Rebuild the model after the coat changed.
function rebuild(p) {
  sceneRef.remove(p.group);
  p.group = buildModel(p.rec);
  sceneRef.add(p.group);
  p.tag = null;
  return p;
}

// ---------- the Dragon Egg ----------
function startHatch(x, y, z, ctx) {
  if (eggs.some(e => e.x === x && e.y === y && e.z === z)) return;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.06, 1.06), new THREE.MeshBasicMaterial({ color: 0xb040ff, transparent: true, opacity: 0.35 }));
  mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
  ctx.scene.add(mesh);
  eggs.push({ x, y, z, t: 0, mesh });
}
function updateEggs(dt, ctx) {
  for (let i = eggs.length - 1; i >= 0; i--) {
    const e = eggs[i];
    if (getBlock(e.x, e.y, e.z) !== B.DRAGON_EGG) { ctx.scene.remove(e.mesh); eggs.splice(i, 1); continue; }   // you picked it up
    e.t += dt;
    const wob = Math.sin(e.t * (5 + e.t * 0.15)) * (0.08 + e.t * 0.004);
    e.mesh.rotation.set(0, 0, wob);
    e.mesh.scale.setScalar(1 + Math.sin(e.t * 3) * 0.03);
    if (e.t >= L.HATCH_TIME) {
      ctx.scene.remove(e.mesh);
      eggs.splice(i, 1);
      ctx.setBlock(e.x, e.y, e.z, 0);
      const p = spawnPet(ctx.scene, 'pet_dragon', { x: e.x + 0.5, y: e.y, z: e.z + 0.5 }, { tamed: true });
      puff({ x: e.x + 0.5, y: e.y + 0.5, z: e.z + 0.5 }, 0xb040ff, 16, 1.4, 2, 0.2, 1.2);
      ctx.toast('🐉 It hatched!', `${p.rec.name} the baby dragon will follow you. Feed it meat or wait 10 minutes and it grows up!`);
    }
  }
}

// ---------- phoenix feathers ----------
// If you have a Phoenix Feather you come back with 4 hearts. Returns true when that happened.
export function phoenixSave(ctx) {
  if (!ctx.takeItem(I.PHOENIX_FEATHER)) return false;
  const pl = ctx.player;
  pl.health = 8;
  pl.invuln = 3;
  pl.burnT = 0;
  for (const c of [0xff7a1a, 0xffd24a, 0xff3b2f]) puff({ x: pl.body.pos.x, y: pl.body.pos.y + 1, z: pl.body.pos.z }, c, 10, 1.6, 3, 0.22, 1.2);
  ctx.toast('🔥 The Phoenix Feather burns!', 'You came back to life with 4 hearts.');
  return true;
}

// ---------- clicking ----------
function rayBox(o, d, min, max, maxD) {
  let t0 = 0, t1 = maxD;
  const oa = [o.x, o.y, o.z], da = [d.x, d.y, d.z];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(da[k]) < 1e-9) { if (oa[k] < min[k] || oa[k] > max[k]) return null; continue; }
    let a = (min[k] - oa[k]) / da[k], b = (max[k] - oa[k]) / da[k];
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return null;
  }
  return t0;
}
function raycastPets(o, d, maxD) {
  let best = null;
  for (const p of pets) {
    if (p.ridden || !p.group.visible) continue;
    const w = Math.max(p.half, 0.3), top = Math.max(p.height * 1.3 + 0.2, 0.6);      // (heads and necks stick up past the body)
    const t = rayBox(o, d, [p.pos.x - w, p.pos.y, p.pos.z - w], [p.pos.x + w, p.pos.y + top, p.pos.z + w], maxD);
    if (t !== null && (!best || t < best.t)) best = { pet: p, t };
  }
  return best;
}

// The first water along a ray (for placing a boat), or null.
function waterAlong(o, d, maxD) {
  for (let t = 0.3; t < maxD; t += 0.1) {
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
    if (isSolid(Math.floor(x), Math.floor(y), Math.floor(z))) return null;
    const top = waterTop(x, y, z);
    if (top !== null && Math.abs(top - y) < 1.5) return { x, y: top, z };
  }
  return null;
}

const said = (ctx, title, text) => ctx.toast(title, text);
const likes = def => Object.keys(def.tameItems).filter(id => def.tameItems[id] > 0).map(id => itemName(Number(id))).join(' or ');

// Right-click on a pet.
function interact(p, ctx) {
  const rec = p.rec, def = p.def, held = ctx.held(), id = held ? held.id : 0;
  if (p.downT > 0) { said(ctx, `${rec.name} is resting`, 'It got hurt and needs a moment.'); return true; }
  if (rec.kind === 'armadillo') {
    if (p.scuteT > 0) { said(ctx, 'Armadillo', 'No scutes right now. Try again in a bit.'); }
    else { p.scuteT = 45; p.rollT = 4; syncLook(p); if (ctx.addItem(I.SCUTE)) said(ctx, '🛡️ You got a Scute!', '4 Scutes make Wolf Armor.'); }
    return true;
  }
  if (id === I.WOLF_ARMOR && rec.kind === 'wolf' && rec.tamed && !rec.armor) {
    rec.armor = true; ctx.consume(); syncLook(p); puff(p.pos, 0xc4ccd2, 8);
    said(ctx, '🐺 Wolf Armor on!', `${rec.name} takes half damage now.`);
    return true;
  }
  if (id === I.SADDLE && def.saddle && !rec.saddled) {
    rec.saddled = true; ctx.consume(); syncLook(p);
    said(ctx, 'Saddled!', `Right-click ${rec.name} again to ride.`);
    return true;
  }
  if (id === STORE_I.PET_TREAT && modOn(PACK.PET_PACK) && def.group !== 'vehicle' && def.tame !== 'none') {   // Pet Pack: a treat
    ctx.consume();
    const wasTame = rec.tamed;
    if (!rec.tamed) { rec.tameP = Math.min(1, rec.tameP + 0.5); if (rec.tameP >= 1) rec.tamed = true; }
    rec.hp = def.hp;
    syncLook(p);
    puff({ x: p.pos.x, y: p.pos.y + p.height, z: p.pos.z }, 0xff7be8, 6, 0.8, 1.5);
    said(ctx, wasTame ? `🦴 ${rec.name} feels great!` : rec.tamed ? `💖 ${rec.name} is tame!` : `🦴 ${def.name} likes the treat`, wasTame ? 'Full health.' : rec.tamed ? 'A treat does it!' : 'One more treat and it is yours.');
    return true;
  }
  if (id && def.tameItems[id] !== undefined) {
    if (!rec.tamed) {
      const r = L.feedTame(rec, id);
      if (r.used) {
        ctx.consume();
        puff({ x: p.pos.x, y: p.pos.y + p.height, z: p.pos.z }, r.tamed ? 0xff7be8 : 0xffffff, r.tamed ? 10 : 4, 0.8, 1.5);
        if (r.tamed) syncLook(p);
        said(ctx, r.tamed ? `💖 ${rec.name} is tame!` : def.name, r.msg);
        return true;
      }
    } else if (def.growsInto && rec.tamed && MEAT.includes(id)) {         // feed a tamed cub to help it grow up
      ctx.consume();
      puff({ x: p.pos.x, y: p.pos.y + p.height, z: p.pos.z }, 0xff7be8, 4, 0.8, 1.5);
      if (L.feedDragon(rec)) growInto(p, ctx); else said(ctx, `🦁 ${rec.name || def.name} loved that!`, `Meat eaten: ${rec.meat} of ${L.MEAT_TO_GROW}. It grows up after 10 minutes with you, or 20 meat.`);
      return true;
    } else if (rec.kind === 'pet_dragon' && MEAT.includes(id)) {
      ctx.consume();
      const grew = L.feedDragon(rec);
      puff({ x: p.pos.x, y: p.pos.y + p.height, z: p.pos.z }, 0xff7be8, 4, 0.8, 1.5);
      if (grew) grewUp(p, ctx); else { syncLook(p); said(ctx, '🐉 Yum!', `Meat eaten: ${rec.meat} of ${L.MEAT_TO_GROW}.`); }
      return true;
    } else if (def.follows && rec.hp < def.hp) {
      ctx.consume(); rec.hp = Math.min(def.hp, rec.hp + 6); puff({ x: p.pos.x, y: p.pos.y + p.height, z: p.pos.z }, 0xff7be8, 3, 0.6, 1.5);
      return true;
    }
  }
  if (def.miner) {                                  // right-click again: Mine! / stop
    rec.mine = !rec.mine; p.mineT = 1; p.noOre = false; syncLook(p);
    said(ctx, '🤖 Robot Miner', rec.mine ? 'Mine! It mines ore within 6 blocks every 10 seconds.' : 'Stopped mining.');
    return true;
  }
  const ride = L.canRide(rec);
  if (ride.ok) { mount(p, ctx); return true; }
  if (rec.tamed && def.follows) {                    // sit or stand
    rec.sit = !rec.sit;
    said(ctx, rec.name, rec.sit ? 'Sitting. Right-click to make it follow you again.' : 'Following you!');
    return true;
  }
  if (ride.why) { said(ctx, def.name, ride.why); return true; }
  if (!rec.tamed) { said(ctx, def.name, likes(def) ? `It likes ${likes(def)}.` : 'It is shy.'); return true; }
  return false;
}

// Right-click: returns true when a pet, an egg or a ride item used the click.
// info: { eye, dir, blockT (distance to the block you look at, or Infinity), hit (that block or null) }.
export function use(info, ctx) {
  sceneRef = ctx.scene;
  if (riding) return riding.def.k7 ? K7.rideUse(riding, info, ctx) : false;     // fire hose, UFO beam, ice cream (k7fx.js)
  const hit = raycastPets(info.eye, info.dir, REACH);
  if (hit && hit.t <= info.blockT && interact(hit.pet, ctx)) return true;
  const held = ctx.held(), id = held ? held.id : 0;
  if (info.hit && getBlock(info.hit.x, info.hit.y, info.hit.z) === B.DRAGON_EGG) {
    if (!ctx.canHatch()) { ctx.toast('🥚 The egg is quiet', 'Beat the Ender Dragon first, then it will wake up.'); return true; }
    if (eggs.some(e => e.x === info.hit.x && e.y === info.hit.y && e.z === info.hit.z)) { ctx.toast('🥚 Wobble wobble...', 'It is hatching. Be patient!'); return true; }
    startHatch(info.hit.x, info.hit.y, info.hit.z, ctx);
    ctx.toast('🥚 The egg wobbles!', `Stay close. It hatches in ${L.HATCH_TIME} seconds.`);
    return true;
  }
  if (K7.useItem(id, ctx)) return true;                 // Space Shuttle blasts off
  if (id === I.BOAT || K7_BOAT_OF_ITEM[id]) {            // sailing ship, speedboat and jet ski go on water too
    const w = waterAlong(info.eye, info.dir, 6);
    if (!w) { ctx.toast('Boat', 'Aim at water to place the boat.'); return true; }
    ctx.consume(); spawnPet(ctx.scene, K7_BOAT_OF_ITEM[id] || 'boat', w, { tamed: true });
    return true;
  }
  if (VEHICLE_OF_ITEM[id] && info.hit) {                // cars, bus, truck, tractor, motorbike, train, plane, helicopter
    const kind = VEHICLE_OF_ITEM[id];
    const hx = info.hit.x, hy = info.hit.y, hz = info.hit.z;
    if (KINDS[kind].ride === 'rail' && !isRailId(getBlock(hx, hy, hz)) && !isRailId(getBlock(hx + info.hit.nx, hy + info.hit.ny, hz + info.hit.nz))) {
      ctx.toast('🚂 Train', 'Put the train on a rail. Lay rails first (see Redstone machines).');
      return true;
    }
    const onRail = isRailId(getBlock(hx, hy, hz));
    ctx.consume();
    spawnPet(ctx.scene, kind, { x: hx + (onRail ? 0 : info.hit.nx) + 0.5, y: hy + (onRail ? 0.1 : info.hit.ny + (info.hit.ny > 0 ? 0 : 0.01)), z: hz + (onRail ? 0 : info.hit.nz) + 0.5 }, { tamed: true });
    ctx.toast(`🚗 ${KINDS[kind].name}`, KINDS[kind].ride === 'fly' ? 'Right-click it to get in. Space = up, Shift = down.' : KINDS[kind].ride === 'rail' ? 'Right-click to get in. WASD drives along the rails.' : 'Right-click it to get in. WASD drives, Shift gets out.');
    return true;
  }
  if ((id === I.MAGIC_CARPET || id === I.ROBOT_MINER || id === I.ROBOT_DOG) && info.hit) {
    const kind = id === I.MAGIC_CARPET ? 'magic_carpet' : id === I.ROBOT_DOG ? 'robot_dog' : 'robot_miner';
    ctx.consume();
    const p = spawnPet(ctx.scene, kind, { x: info.hit.x + info.hit.nx + 0.5, y: info.hit.y + info.hit.ny + (info.hit.ny > 0 ? 0 : 0.01), z: info.hit.z + info.hit.nz + 0.5 }, { tamed: true });
    if (kind === 'robot_miner') ctx.toast('🤖 Robot Miner ready', 'Right-click it to say Mine! It follows you.');
    else if (kind === 'robot_dog') ctx.toast('🐕 Robot Dog ready', 'It follows you and fights monsters. Right-click to sit.');
    else ctx.toast('✨ Magic Carpet', 'Right-click it to hop on. It flies slowly.');
    return true;
  }
  return false;
}

// Right-click with a Name Tag (`text` is the new name) or a Lead on the animal you look at. Returns true when it did.
// A tagged animal keeps its name and shows it; an animal on a Lead follows you (right-click again to let go).
export function useTool(info, kind, text, ctx) {
  sceneRef = ctx.scene;
  const hit = raycastPets(info.eye, info.dir, REACH);
  if (!hit || hit.t > info.blockT || hit.pet.def.group === 'vehicle') return false;
  const p = hit.pet, rec = p.rec;
  if (kind === 'nametag') {
    rec.name = String(text || '').slice(0, 16) || rec.name;
    rec.named = true;
    if (p.tag) { p.group.remove(p.tag); p.tag = null; }
    syncLook(p);
    ctx.consume();
    said(ctx, '🏷️ Named!', `It is called ${rec.name} now.`);
    return true;
  }
  if (kind === 'lead') {
    rec.led = !rec.led;
    if (rec.led) rec.sit = false;
    said(ctx, rec.led ? '🪢 On a lead' : '🪢 Let go', rec.led ? `${rec.name} follows you now. Right-click again to let go.` : `${rec.name} can wander again.`);
    return true;
  }
  return false;
}

// Left-click on a boat, carpet or robot picks it up again. Returns true when it did.
export function leftClick(info, ctx) {
  if (riding) return false;
  const hit = raycastPets(info.eye, info.dir, REACH);
  if (hit && hit.t <= info.blockT && hit.pet.def.spray) {            // an elephant sprays water from its trunk when you hit it
    const q = hit.pet;
    animalSpray({ x: q.pos.x, y: q.pos.y + 1.2, z: q.pos.z }, { x: Math.sin(q.yaw || 0), z: Math.cos(q.yaw || 0) });
    return true;
  }
  if (!hit || hit.t > info.blockT || !hit.pet.def.item) return false;
  ctx.addItem(hit.pet.def.item);
  removePet(hit.pet);
  return true;
}

// The player attacked a monster: tamed wolves join in. And when the player is hurt, they fight too.
export function playerAttacked(mob) {
  for (const p of pets) if (p.def.attacks && p.rec.tamed && !p.rec.sit && p.downT <= 0) p.target = mob;
}
export function playerHurt(pos) {
  const m = nearestHostile(pos, 12);
  if (m) playerAttacked(m);
}

// The ridden dragon shoots a fireball on the attack key. Returns true when it did.
export function fire(eye, dir) {
  if (riding && riding.def.shoots) return K7.fire(riding, eye, dir);     // tank snowballs (k7fx.js)
  if (!riding || !riding.def.fireball) return false;
  if (riding.atkCd > 0) return true;
  riding.atkCd = 0.6;
  shootFireball(eye.clone().addScaledVector(dir, 1.5), dir);
  return true;
}
// The player died or left: nobody rides any more.
export function dropRider() { if (riding) { riding.ridden = false; riding = null; } }

// ---------- saving ----------
export function exportPets() {
  const saved = pets.filter(p => L.saveWorthy(p.rec));
  return {
    list: saved.map(p => L.packPet(p.rec, p.pos, p.yaw)),
    eggs: eggs.map(e => [e.x, e.y, e.z, Math.round(e.t)]),
    ride: riding ? saved.indexOf(riding) : -1,
  };
}

export function clearPets(scene) {
  for (const p of pets) scene.remove(p.group);
  pets.length = 0;
  riding = null;
  for (const e of eggs) scene.remove(e.mesh);
  eggs.length = 0;
  for (const q of particles) scene.remove(q.mesh);
  particles.length = 0;
  for (const f of balls) scene.remove(f.mesh);
  balls.length = 0;
  sceneRef = scene;
}

export function importPets(scene, data, ctx) {
  clearPets(scene);
  if (!data || !Array.isArray(data.list)) return;
  const made = [];
  for (const o of data.list.slice(0, 60)) {
    const u = L.unpackPet(o);
    made.push(u ? addPet(u.rec, u.pos.x, u.pos.y, u.pos.z, u.yaw) : null);
  }
  for (const e of Array.isArray(data.eggs) ? data.eggs : []) {
    if (getBlock(e[0], e[1], e[2]) === B.DRAGON_EGG) { startHatch(e[0], e[1], e[2], ctx); eggs[eggs.length - 1].t = Number(e[3]) || 0; }
  }
  const r = made[data.ride];
  if (r && ctx) { mount(r, ctx); ctx.player.body.pos.set(r.pos.x, r.pos.y + r.def.seat * r.scale, r.pos.z); }
}

// ---------- commands ----------
// /summon <kind>: wild ones appear untamed; boats, carpets, robots and dragons are yours.
export function summon(scene, kind, pos) {
  const p = spawnPet(scene, kind, pos);
  if (kind === 'horse') { p.rec.coat = Math.floor(rnd() * L.COATS.length); rebuild(p); syncLook(p); }
  if (kind === 'unicorn') p.rec.coat = 0;
  return p;
}

// /pet grow | tame | saddle | come | hatch | list   (cheats, to try things out)
export function petCommand(sub, ctx) {
  const pos = ctx.player.body.pos;
  let near = null;                                   // the newest one within 15 blocks (so it is the one you just summoned)
  for (const p of pets) if (Math.hypot(p.pos.x - pos.x, p.pos.y - pos.y, p.pos.z - pos.z) < 15) near = p;
  if (sub === 'hatch') { for (const e of eggs) e.t = L.HATCH_TIME - 0.5; return [`${eggs.length} eggs about to hatch`]; }
  if (sub === 'list') return [`${pets.length} rides and pets in this world: ` + pets.map(p => `${p.rec.name} (${p.def.name}${p.rec.tamed ? '' : ', wild'})`).join(', ')];
  if (!near) return ['No pet or ride within 15 blocks.'];
  if (sub === 'come') {                                // the nearest one hops over to stand in front of you
    const yaw = ctx.player.yaw;
    near.pos.set(pos.x - Math.sin(yaw) * 2.5, pos.y + 0.7, pos.z - Math.cos(yaw) * 2.5);
    near.vel.set(0, 0, 0);
    near.hold = 4;                                      // and floats there a few seconds so you can click it
    return [`${near.rec.name} came over`];
  }
  if (sub === 'tame') { near.rec.tamed = true; near.rec.tameP = 1; syncLook(near); return [`${near.rec.name} the ${near.def.name} is tame`]; }
  if (sub === 'saddle') { near.rec.saddled = true; syncLook(near); return [`${near.rec.name} has a saddle`]; }
  if (sub === 'grow' && near.rec.kind === 'pet_dragon') { near.rec.age = L.ADULT_AGE; grewUp(near, ctx); return [`${near.rec.name} grew up`]; }
  return ['Usage: /pet grow | tame | saddle | come | hatch | list'];
}

// The pets of one kind (for the Wandering Trader's llamas): their records and positions, and a way to remove one.
// The Pet Whistle: every tamed pet (not vehicles) hops to a spot near `pos`. Returns how many came.
export function callTamed(pos) {
  let n = 0;
  for (const p of pets) {
    if (!p.rec.tamed || p.def.group === 'vehicle' || p.ridden) continue;
    const a = n * 2.4;
    p.pos.set(pos.x + Math.cos(a) * 2, pos.y + 0.2, pos.z + Math.sin(a) * 2);
    p.vel.set(0, 0, 0);
    p.group.position.copy(p.pos);
    n++;
  }
  return n;
}
export const allPets = () => pets;
export const petsOfKind = kind => pets.filter(p => p.rec.kind === kind);
export const removePetNow = p => removePet(p);
export const isRiding = () => !!riding;
export const ridingKind = () => (riding ? riding.rec.kind : null);
export const petCount = () => pets.length;
export { dropsFor } from './petlogic.js';
