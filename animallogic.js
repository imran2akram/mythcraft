// Real animals (animals.js): kinds, spawn tables and caps, rules for predators, loot, the Animal Book facts and the save format.
// The four animals you can tame or ride (elephant, zebra, ostrich, lion cub) are pets: animalpets.js.
// No Three.js and no world access, so Node tests can load it.
import { K4_KINDS, K4_BOOK_KEYS, K4_PET_KEYS, BOOK as K4_BOOK, k4Candidates, spawnsBaby, packBaby, unpackBaby } from './k4logic.js';   // K4 creatures: more kinds, babies

// Biome numbers (the same as BIOME in world.js; test/animals.test.mjs checks them).
export const BIO = { PLAINS: 0, FOREST: 1, DESERT: 2, SNOW: 3, JUNGLE: 4, MOUNTAINS: 5, OCEAN: 6, ICE_SPIKES: 9, BADLANDS: 10, BAMBOO: 11,
  MEADOW: 14, MANGROVE: 15, DARK_FOREST: 16, BIRCH: 17, TAIGA: 18, SAVANNA: 19, ICEBERGS: 20, CORAL: 21 };
// Ids from the other lists (the test checks them against items.js).
export const ID = { RAW_BEEF: 1039, RAW_PORK: 1041, RAW_MUTTON: 1045, FEATHER: 1048, RAW_FISH: 1051, LEATHER: 1047 };

// w, h: body box. hp. speed in blocks a second. cap: most that live around you at once. group: [least, most] that spawn together.
// temper: how it treats you.
//   calm     never hurts you, runs away when hit
//   neutral  leaves you alone until you hit it, then fights back for a while
//   night    like neutral by day; at night it hunts you if you come close (lions, crocodiles)
//   grumpy   bites if you come too close (hippos, snakes)
//   water    hunts you when you swim nearby (sharks)
//   sting    stings if you touch it (jellyfish)
//   hostile  small and cross: bites you when you are close (scorpions)
// reach: how close it must be to hurt you. dmg: hearts*2 of damage (small, never more than 4). hunt: how far away it notices you.
// water: lives in water. fly: flies. hop: moves in hops. hurtable: left click hurts it.
export const KINDS = {
  lion:      { name: 'Lion', w: 1.0, h: 1.2, hp: 24, speed: 2.4, cap: 4, group: [2, 3], temper: 'night', dmg: 4, reach: 2.2, hunt: 18, hurtable: true },
  giraffe:   { name: 'Giraffe', w: 1.0, h: 3.6, hp: 30, speed: 2.2, cap: 4, group: [1, 3], temper: 'calm', hurtable: true },
  rhino:     { name: 'Rhino', w: 1.4, h: 1.7, hp: 40, speed: 1.6, cap: 2, group: [1, 1], temper: 'neutral', dmg: 4, reach: 2.4, hunt: 24, charge: true, hurtable: true },
  hippo:     { name: 'Hippo', w: 1.6, h: 1.4, hp: 40, speed: 1.4, cap: 2, group: [1, 2], temper: 'grumpy', dmg: 3, reach: 3.2, hunt: 3.6, hurtable: true, swims: true },
  cheetah:   { name: 'Cheetah', w: 0.8, h: 0.9, hp: 14, speed: 3, cap: 2, group: [1, 2], temper: 'calm', fast: 8, hurtable: true },
  meerkat:   { name: 'Meerkat', w: 0.35, h: 0.55, hp: 5, speed: 1.8, cap: 5, group: [2, 4], temper: 'calm', hurtable: true },
  tiger:     { name: 'Tiger', w: 1.0, h: 1.1, hp: 26, speed: 2.4, cap: 2, group: [1, 1], temper: 'neutral', dmg: 4, reach: 2.2, hunt: 20, hurtable: true },
  gorilla:   { name: 'Gorilla', w: 1.1, h: 1.7, hp: 36, speed: 1.6, cap: 3, group: [1, 3], temper: 'neutral', dmg: 4, reach: 2.2, hunt: 20, hurtable: true },
  monkey:    { name: 'Monkey', w: 0.45, h: 0.75, hp: 8, speed: 3.4, cap: 5, group: [1, 3], temper: 'calm', thief: true, hurtable: true },
  sloth:     { name: 'Sloth', w: 0.6, h: 0.7, hp: 12, speed: 0.35, cap: 2, group: [1, 1], temper: 'calm', hurtable: true },
  toucan:    { name: 'Toucan', w: 0.4, h: 0.5, hp: 5, speed: 2.6, cap: 4, group: [1, 2], temper: 'calm', fly: true, hurtable: true },
  snake:     { name: 'Python', w: 0.5, h: 0.4, hp: 8, speed: 1.4, cap: 3, group: [1, 1], temper: 'grumpy', dmg: 1, reach: 1.5, hunt: 1.6, hurtable: true },
  crocodile: { name: 'Crocodile', w: 1.0, h: 0.7, hp: 30, speed: 1.8, cap: 2, group: [1, 1], temper: 'night', dmg: 3, reach: 2.4, hunt: 10, hurtable: true, swims: true },
  brown_bear: { name: 'Brown Bear', w: 1.1, h: 1.4, hp: 30, speed: 1.8, cap: 2, group: [1, 1], temper: 'neutral', dmg: 3, reach: 2.2, hunt: 20, hurtable: true },
  deer:      { name: 'Deer', w: 0.7, h: 1.5, hp: 12, speed: 2.4, cap: 5, group: [2, 4], temper: 'calm', fast: 6, hurtable: true },
  moose:     { name: 'Moose', w: 1.1, h: 2.2, hp: 34, speed: 1.8, cap: 2, group: [1, 1], temper: 'neutral', dmg: 3, reach: 2.4, hunt: 20, hurtable: true },
  owl:       { name: 'Owl', w: 0.4, h: 0.6, hp: 5, speed: 2.4, cap: 2, group: [1, 1], temper: 'calm', fly: true, hurtable: true },
  hedgehog:  { name: 'Hedgehog', w: 0.4, h: 0.35, hp: 6, speed: 0.9, cap: 3, group: [1, 1], temper: 'calm', hurtable: true },
  beaver:    { name: 'Beaver', w: 0.6, h: 0.5, hp: 10, speed: 1.2, cap: 3, group: [1, 2], temper: 'calm', hurtable: true },
  emperor_penguin: { name: 'Emperor Penguin', w: 0.6, h: 1.2, hp: 10, speed: 1.4, cap: 6, group: [2, 4], temper: 'calm', hurtable: true },
  arctic_fox: { name: 'Arctic Fox', w: 0.5, h: 0.55, hp: 8, speed: 2.4, cap: 3, group: [1, 2], temper: 'calm', fast: 5, hurtable: true },
  walrus:    { name: 'Walrus', w: 1.4, h: 1.1, hp: 34, speed: 0.9, cap: 2, group: [1, 2], temper: 'neutral', dmg: 2, reach: 2.2, hunt: 16, hurtable: true },
  seal:      { name: 'Seal', w: 0.8, h: 0.5, hp: 14, speed: 1.0, cap: 3, group: [1, 2], temper: 'calm', hurtable: true },
  shark:     { name: 'Shark', w: 1.2, h: 0.9, hp: 26, speed: 3.4, cap: 2, group: [1, 1], temper: 'water', dmg: 3, reach: 2.2, hunt: 14, water: true, hurtable: true },
  whale:     { name: 'Whale', w: 3.4, h: 2.6, hp: 120, speed: 0.9, cap: 1, group: [1, 1], temper: 'calm', water: true },
  octopus:   { name: 'Octopus', w: 0.7, h: 0.8, hp: 10, speed: 1.2, cap: 3, group: [1, 1], temper: 'calm', water: true, hurtable: true },
  jellyfish: { name: 'Jellyfish', w: 0.6, h: 0.8, hp: 5, speed: 0.6, cap: 5, group: [1, 3], temper: 'sting', dmg: 1, reach: 1.4, hunt: 1.5, water: true, hurtable: true },
  seahorse:  { name: 'Seahorse', w: 0.25, h: 0.5, hp: 3, speed: 0.5, cap: 4, group: [1, 2], temper: 'calm', water: true, hurtable: true },
  crab:      { name: 'Crab', w: 0.5, h: 0.35, hp: 5, speed: 1.3, cap: 5, group: [1, 3], temper: 'calm', sideways: true, hurtable: true },
  scorpion:  { name: 'Scorpion', w: 0.45, h: 0.3, hp: 6, speed: 1.8, cap: 3, group: [1, 1], temper: 'hostile', dmg: 1, reach: 1.4, hunt: 7, hurtable: true },
  kangaroo:  { name: 'Kangaroo', w: 0.8, h: 1.7, hp: 22, speed: 3.2, cap: 4, group: [1, 3], temper: 'neutral', dmg: 2, reach: 2.0, hunt: 14, hop: true, hurtable: true },
  koala:     { name: 'Koala', w: 0.5, h: 0.7, hp: 10, speed: 0.6, cap: 2, group: [1, 1], temper: 'calm', hurtable: true },
};
Object.assign(KINDS, K4_KINDS);              // K4 creatures (k4logic.js): butterflies, peacocks, blue whales, mammoths...
export const ANIMAL_KEYS = Object.keys(KINDS);
export const isAnimalKind = k => Object.prototype.hasOwnProperty.call(KINDS, k);
export const WILD_CAP = 36;                  // all wild kinds together (the pets below have their own caps in the pet system)
export const MAX_DMG = 4;                    // no animal does more than this in one bite

// The four animals that are pets or rides (animalpets.js). They are real animals too, and they are in the Animal Book.
export const PET_ANIMALS = ['elephant', 'zebra', 'ostrich', 'lion_cub'];
export const BOOK_KEYS = ['elephant', 'lion', 'lion_cub', 'giraffe', 'zebra', 'rhino', 'hippo', 'cheetah', 'ostrich', 'meerkat',
  'tiger', 'gorilla', 'monkey', 'sloth', 'toucan', 'snake', 'crocodile',
  'brown_bear', 'deer', 'moose', 'owl', 'hedgehog', 'beaver', 'emperor_penguin', 'arctic_fox', 'walrus', 'seal',
  'shark', 'whale', 'octopus', 'jellyfish', 'seahorse', 'crab', 'scorpion', 'kangaroo', 'koala', ...K4_BOOK_KEYS];
export const isBookKind = k => BOOK_KEYS.includes(k);

export function newAnimal(kind, opts = {}) {
  if (!isAnimalKind(kind)) throw new Error('unknown animal ' + kind);
  const rec = { kind, hp: KINDS[kind].hp, variant: opts.variant || 0, keep: !!opts.keep };
  if (opts.baby) { rec.baby = true; rec.age = opts.age || 0; }       // a baby: half size, grows up after 10 minutes (k4logic.js)
  return rec;
}

// ---------- where they spawn ----------
// c: { dim, biome, day, inWater, depth (blocks of water), surface (top of a water column), cave, outdoors, nearWater, beach (dry,
//      next to the sea), trees (leaves close by), peaceful }. Returns [[kind, chance], ...] for that spot, in order.
export function spawnCandidates(c) {
  const add = (kind, p) => { if (!(c.peaceful && KINDS[kind].temper === 'hostile')) out.push([kind, p]); };
  const out = baseCandidates(c);
  for (const [k, p] of k4Candidates(c)) add(k, p);       // K4 creatures come after the older ones
  return out;
}
function baseCandidates(c) {
  const out = [];
  if (c.dim !== 'overworld' || c.cave) return out;
  const add = (kind, p) => { if (!(c.peaceful && KINDS[kind].temper === 'hostile')) out.push([kind, p]); };
  const b = c.biome, night = !c.day;
  const sea = b === BIO.OCEAN || b === BIO.CORAL || b === BIO.ICEBERGS;
  if (c.inWater) {
    if (sea && c.depth >= 7 && !c.surface) add('whale', 0.05);
    if ((b === BIO.OCEAN || b === BIO.CORAL) && c.depth >= 5) add('shark', night ? 0.2 : 0.12);
    if ((b === BIO.OCEAN || b === BIO.CORAL) && c.depth >= 3 && !c.surface) add('jellyfish', 0.25);
    if ((b === BIO.OCEAN || b === BIO.CORAL) && c.depth >= 2 && !c.surface) add('octopus', 0.2);
    if ((b === BIO.CORAL || b === BIO.MANGROVE) && c.depth >= 1 && c.depth <= 6) add('seahorse', 0.3);
    return out;
  }
  if (c.outdoors === false) return out;
  const shore = c.nearWater;
  if (c.beach && [BIO.PLAINS, BIO.DESERT, BIO.JUNGLE, BIO.MANGROVE, BIO.SAVANNA, BIO.CORAL, BIO.OCEAN, BIO.FOREST].includes(b)) add('crab', 0.4);
  if (c.beach && (b === BIO.SNOW || b === BIO.TAIGA || b === BIO.ICE_SPIKES)) { add('seal', 0.25); add('walrus', 0.2); }
  switch (b) {
    case BIO.SAVANNA:
      add('lion', night ? 0.4 : 0.15); add('giraffe', 0.35); add('rhino', 0.12); add('cheetah', 0.15);
      if (c.day) add('meerkat', 0.25);
      if (shore) { add('hippo', 0.3); add('crocodile', 0.2); }
      add('kangaroo', 0.04); add('snake', 0.05);
      break;
    case BIO.JUNGLE:
      add('tiger', 0.2); add('gorilla', 0.2); add('monkey', 0.35); add('sloth', 0.25); add('snake', 0.15);
      if (c.day) add('toucan', 0.3);
      if (shore) { add('crocodile', 0.25); add('hippo', 0.1); }
      break;
    case BIO.BAMBOO:
      add('tiger', 0.15); add('monkey', 0.2); add('sloth', 0.1);
      if (c.day) add('toucan', 0.15);
      break;
    case BIO.MANGROVE:
      if (shore) add('crocodile', 0.35);
      add('snake', 0.15); add('monkey', 0.1); add('sloth', 0.1);
      if (shore) add('hippo', 0.1);
      break;
    case BIO.FOREST: case BIO.BIRCH: case BIO.DARK_FOREST:
      add('deer', 0.3); add('hedgehog', 0.25); add('brown_bear', 0.1); add('moose', 0.04);
      if (night) add('owl', 0.3);
      if (shore) add('beaver', 0.3);
      if (c.trees && b !== BIO.DARK_FOREST) add('koala', 0.2);
      break;
    case BIO.MEADOW: case BIO.PLAINS:
      add('deer', b === BIO.MEADOW ? 0.25 : 0.12); add('hedgehog', 0.15);
      break;
    case BIO.TAIGA:
      add('brown_bear', 0.2); add('deer', 0.2); add('moose', 0.25); add('arctic_fox', 0.12); add('hedgehog', 0.08);
      if (night) add('owl', 0.3);
      if (shore) add('beaver', 0.3);
      break;
    case BIO.SNOW: case BIO.ICE_SPIKES:
      add('arctic_fox', 0.35); add('emperor_penguin', 0.3);
      break;
    case BIO.ICEBERGS:
      add('emperor_penguin', 0.5); add('seal', 0.35); add('walrus', 0.3);
      break;
    case BIO.DESERT:
      add('scorpion', night ? 0.45 : 0.3); add('kangaroo', 0.12); add('snake', 0.15);
      break;
    case BIO.BADLANDS:
      add('scorpion', night ? 0.45 : 0.3); add('kangaroo', 0.2); add('snake', 0.1);
      break;
    default: break;
  }
  return out;
}
// Pick one kind to spawn, or null. counts: { kind: how many exist }. A kind at its cap is never picked.
export function pickAnimal(c, counts, rnd = Math.random) {
  const total = Object.entries(counts).reduce((s, [k, n]) => s + (KINDS[k] && KINDS[k].ambient ? 0 : n), 0);      // tiny ambient ones do not count
  if (total >= WILD_CAP) return null;
  for (const [kind, p] of spawnCandidates(c)) {
    if ((counts[kind] || 0) >= KINDS[kind].cap) continue;
    if (rnd() < p) return kind;
  }
  return null;
}
// How many to spawn together (a pride, a herd, a troop), never past the cap.
export function groupSize(kind, have, rnd = Math.random) {
  const [lo, hi] = KINDS[kind].group;
  const want = lo + Math.floor(rnd() * (hi - lo + 1));
  return Math.max(0, Math.min(want, KINDS[kind].cap - have));
}

// ---------- predators ----------
// Does this animal go for the player right now? s: { hd (distance), night, peaceful, angry (it was hit), playerInWater }.
export function hunts(kind, s) {
  const d = KINDS[kind];
  if (!d || s.peaceful || !d.dmg) return false;
  if (s.angry > 0 && d.temper !== 'calm') return s.hd < 30;
  switch (d.temper) {
    case 'night': return !!s.night && s.hd < d.hunt;
    case 'grumpy': case 'hostile': return s.hd < d.hunt;
    case 'sting': return s.hd < d.hunt;
    case 'water': return !!s.playerInWater && s.hd < d.hunt;
    default: return false;                       // calm and neutral: only after being hit
  }
}
// Animals that never attack, whatever you do.
export const harmless = kind => !KINDS[kind].dmg;

// ---------- loot ----------
// [item id, least, most, chance]. Real animals drop what the farm animals drop (no gore): deer meat, a bird's feather.
export const LOOT = {
  deer: [[ID.RAW_BEEF, 1, 2, 1], [ID.LEATHER, 1, 1, 0.4]],
  moose: [[ID.RAW_BEEF, 2, 3, 1], [ID.LEATHER, 1, 2, 0.5]],
  kangaroo: [[ID.RAW_MUTTON, 1, 2, 1], [ID.LEATHER, 1, 1, 0.4]],
  emperor_penguin: [[ID.FEATHER, 1, 2, 0.7], [ID.RAW_FISH, 1, 1, 0.3]],
  owl: [[ID.FEATHER, 1, 2, 0.8]],
  toucan: [[ID.FEATHER, 1, 2, 0.8]],
  crab: [[ID.RAW_FISH, 1, 1, 0.8]],
  shark: [[ID.RAW_FISH, 1, 2, 1]],
  seal: [[ID.RAW_FISH, 1, 2, 0.7]],
  peacock: [[ID.FEATHER, 1, 2, 0.9]],
  flamingo: [[ID.FEATHER, 1, 2, 0.8]],
  mammoth: [[ID.LEATHER, 1, 3, 1]],
  pterodactyl: [[ID.LEATHER, 1, 1, 0.6]],
};
// What an animal drops: a list of { id, n }. The elephant, whales and the like drop nothing. `rnd` returns 0..1.
export function lootFor(kind, rnd = Math.random) {
  const out = [];
  for (const [id, lo, hi, p] of LOOT[kind] || []) {
    if (rnd() >= p) continue;
    out.push({ id, n: lo + Math.floor(rnd() * (hi - lo + 1)) });
  }
  return out;
}

// ---------- the monkey's trick ----------
export const MONKEY = { steal: 2, keepMin: 12, keepMax: 30, cooldown: 40 };
// Which slot a monkey takes from: a random slot with a plain item in it (nothing enchanted, damaged or named, so it comes back exactly
// the same). inv: array of slots (null or { id, count, ... }).
export const plainSlot = s => !!(s && s.id && Object.keys(s).every(k => k === 'id' || k === 'count'));
export function stealSlot(inv, rnd = Math.random) {
  const full = [];
  inv.forEach((s, i) => { if (plainSlot(s)) full.push(i); });
  return full.length ? full[Math.floor(rnd() * full.length)] : -1;
}

// ---------- the beaver's dam ----------
export const DAM = { every: 45, maxLogs: 6 };

// ---------- the Animal Book ----------
// habitat and one true fact for each animal you can meet (kid-friendly).
export const BOOK = {
  elephant: { habitat: 'Savanna', fact: 'Elephants are the biggest animals that live on land. They use their trunks to drink, smell and give hugs.' },
  lion: { habitat: 'Savanna', fact: 'Lions are the only big cats that live in groups. A group of lions is called a pride.' },
  lion_cub: { habitat: 'Savanna', fact: 'Lion cubs are born with spots. The spots fade as they grow up.' },
  giraffe: { habitat: 'Savanna', fact: 'A giraffe has a very long neck, but only seven neck bones, the same number as you!' },
  zebra: { habitat: 'Savanna', fact: 'Every zebra has its own pattern of stripes, a bit like a fingerprint.' },
  rhino: { habitat: 'Savanna', fact: 'A rhino horn is made of keratin, the same stuff as your fingernails and hair.' },
  hippo: { habitat: 'Savanna rivers and lakes', fact: 'Hippos spend the day in the water to keep cool. They cannot really swim: they walk along the bottom.' },
  cheetah: { habitat: 'Savanna', fact: 'The cheetah is the fastest land animal. It can run faster than a car in a town, but only for a short time.' },
  ostrich: { habitat: 'Savanna', fact: 'The ostrich is the biggest bird in the world. It cannot fly, but it can run very fast.' },
  meerkat: { habitat: 'Savanna', fact: 'Meerkats take turns standing guard on their back legs, watching for danger.' },
  tiger: { habitat: 'Jungle and bamboo forest', fact: 'Every tiger has its own stripes. Tigers are big cats that like to swim.' },
  gorilla: { habitat: 'Jungle', fact: 'Gorillas thump their chests to send messages. They are gentle animals that mostly eat plants.' },
  monkey: { habitat: 'Jungle', fact: 'Monkeys are clever and curious. Many use their tails to help them balance in the trees.' },
  sloth: { habitat: 'Jungle and mangrove', fact: 'Sloths move so slowly that tiny plants called algae can grow on their fur.' },
  toucan: { habitat: 'Jungle', fact: 'A toucan\'s big beak is very light because it is mostly hollow inside.' },
  snake: { habitat: 'Jungle, savanna, desert', fact: 'Pythons are not poisonous. They hold on to their food and squeeze.' },
  crocodile: { habitat: 'Rivers, mangroves and swamps', fact: 'A crocodile\'s eyes and nose sit on top of its head, so it can hide in the water and still see and breathe.' },
  brown_bear: { habitat: 'Forest and taiga', fact: 'Brown bears catch fish in rivers. They eat lots in summer so they can sleep through the winter.' },
  deer: { habitat: 'Forest and meadow', fact: 'Male deer grow a new pair of antlers every year.' },
  moose: { habitat: 'Taiga', fact: 'The moose is the biggest kind of deer, and a very good swimmer.' },
  owl: { habitat: 'Forest and taiga, at night', fact: 'Owls can turn their heads almost all the way round, and they fly almost without a sound.' },
  hedgehog: { habitat: 'Forest and meadow', fact: 'When a hedgehog is scared it rolls into a spiky ball.' },
  beaver: { habitat: 'Forest rivers and lakes', fact: 'Beavers build dams out of logs and mud to make ponds. Their front teeth never stop growing.' },
  emperor_penguin: { habitat: 'Snow and frozen ocean', fact: 'Emperor penguins are the biggest penguins. Dads keep the egg warm on their feet through the winter.' },
  arctic_fox: { habitat: 'Snow and taiga', fact: 'The arctic fox has thick fur that turns white in winter, so it hides in the snow.' },
  walrus: { habitat: 'Frozen ocean and snowy coasts', fact: 'Walruses use their long tusks to help pull themselves out of the water onto the ice.' },
  seal: { habitat: 'Frozen ocean and snowy coasts', fact: 'Seals use their whiskers to feel the tiny waves a fish makes in the water.' },
  shark: { habitat: 'Deep ocean and coral reefs', fact: 'A shark\'s skeleton is made of bendy cartilage, like your ears and nose, not hard bone.' },
  whale: { habitat: 'Deep ocean', fact: 'The blue whale is the biggest animal that has ever lived. Some whales sing songs that travel far under the water.' },
  octopus: { habitat: 'Coral reefs and ocean', fact: 'An octopus has three hearts, and it can change colour to hide.' },
  jellyfish: { habitat: 'Ocean and coral reefs', fact: 'Jellyfish have no brain, no heart and no bones. Most of them are nearly all water.' },
  seahorse: { habitat: 'Coral reefs and mangroves', fact: 'Seahorse dads carry the babies in a pouch until they are ready to be born.' },
  crab: { habitat: 'Beaches', fact: 'Crabs walk sideways. When a crab grows too big for its hard shell, it swaps it for a new one.' },
  scorpion: { habitat: 'Desert and badlands', fact: 'Scorpions glow blue-green under a special ultraviolet light.' },
  kangaroo: { habitat: 'Desert, badlands, savanna', fact: 'Kangaroos hop on their strong back legs and cannot walk backwards. Babies, called joeys, ride in a pouch.' },
  koala: { habitat: 'Forest trees', fact: 'Koalas sleep for most of the day, and eat leaves from eucalyptus trees.' },
};

Object.assign(BOOK, K4_BOOK);                // facts for the K4 creatures
export { spawnsBaby, K4_PET_KEYS };

// ---------- saving ----------
// Summoned animals ("kept") are saved; wild ones come and go. The Animal Book's seen list is saved too.
export const saveWorthy = rec => !!rec.keep;
const r2 = n => Math.round(n * 100) / 100;
export const packAnimal = (rec, pos, yaw = 0) => ({ k: rec.kind, x: r2(pos.x), y: r2(pos.y), z: r2(pos.z), yw: r2(yaw), v: rec.variant, h: Math.round(rec.hp), b: packBaby(rec) });
export function unpackAnimal(o) {
  if (!o || !isAnimalKind(o.k) || ![o.x, o.y, o.z].every(Number.isFinite)) return null;
  const rec = newAnimal(o.k, { variant: Number.isInteger(o.v) && o.v >= 0 && o.v < 4 ? o.v : 0, keep: true });
  if (Number.isFinite(o.h) && o.h > 0) rec.hp = Math.min(o.h, KINDS[o.k].hp);
  const age = unpackBaby(o.b);
  if (age >= 0) { rec.baby = true; rec.age = age; }
  return { rec, pos: { x: o.x, y: o.y, z: o.z }, yaw: Number(o.yw) || 0 };
}
// The seen list as saved (only real book kinds, no repeats) and read back (bad data is ignored).
export const packSeen = seen => BOOK_KEYS.filter(k => seen.has(k));
export function unpackSeen(list) {
  const s = new Set();
  if (Array.isArray(list)) for (const k of list.slice(0, 100)) if (typeof k === 'string' && isBookKind(k)) s.add(k);
  return s;
}
