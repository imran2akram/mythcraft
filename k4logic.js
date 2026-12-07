// K4 Creatures: the rules, with no Three.js (the game side is k4.js; animals.js and animallogic.js merge these in).
// - the new wild kinds (tiny ambient ones, birds, sea animals and the Ice Age / Prehistoric ones) and where they spawn
// - the baby system (every land animal can be a baby: half size, quick, follows a parent, grows up after 10 minutes, breeding with food)
// - the two small pets (hamster, guinea pig), the Animal Book facts, the Fish Bowl's fish, and the panda's games
// No imports, so tests can load it alone.

// Biome numbers (the same as BIO in animallogic.js and BIOME in world.js).
export const BIO = { PLAINS: 0, FOREST: 1, DESERT: 2, SNOW: 3, JUNGLE: 4, MOUNTAINS: 5, OCEAN: 6, ICE_SPIKES: 9, BADLANDS: 10, BAMBOO: 11,
  MEADOW: 14, MANGROVE: 15, DARK_FOREST: 16, BIRCH: 17, TAIGA: 18, SAVANNA: 19, ICEBERGS: 20, CORAL: 21 };
// Item ids and the block id that foods are (the test checks them against items.js and blocks.js).
export const ID = { WHEAT_SEEDS: 1033, WHEAT: 1034, CARROT: 1035, APPLE: 1072, RAW_FISH: 1051, LEATHER: 1047, FEATHER: 1048, BAMBOO_BLOCK: 143, RAW_BEEF: 1039, RAW_PORK: 1041, RAW_CHICKEN: 1043, RAW_MUTTON: 1045 };
export const MEATS = [ID.RAW_BEEF, ID.RAW_PORK, ID.RAW_CHICKEN, ID.RAW_MUTTON];     // the raw meats

// Same fields as KINDS in animallogic.js, plus: ambient (tiny: does not count in the wild cap), glow (shines at night), high (flies high up),
// fan (peacock shows its tail), play (the panda's games are in pandaplay.js).
export const K4_KINDS = {
  butterfly:  { name: 'Butterfly', w: 0.3, h: 0.2, hp: 2, speed: 1.4, cap: 8, group: [2, 4], temper: 'calm', fly: true, ambient: true, hurtable: true },
  firefly:    { name: 'Firefly', w: 0.12, h: 0.12, hp: 1, speed: 0.6, cap: 12, group: [3, 6], temper: 'calm', fly: true, ambient: true, glow: true, hurtable: true },
  ladybird:   { name: 'Ladybird', w: 0.15, h: 0.1, hp: 1, speed: 0.5, cap: 5, group: [1, 3], temper: 'calm', ambient: true, hurtable: true },
  snail:      { name: 'Snail', w: 0.25, h: 0.22, hp: 3, speed: 0.12, cap: 4, group: [1, 2], temper: 'calm', ambient: true, hurtable: true },
  peacock:    { name: 'Peacock', w: 0.6, h: 1.0, hp: 8, speed: 1.6, cap: 3, group: [1, 2], temper: 'calm', fan: true, hurtable: true },
  flamingo:   { name: 'Flamingo', w: 0.5, h: 1.4, hp: 8, speed: 1.3, cap: 5, group: [2, 5], temper: 'calm', hurtable: true },
  red_panda:  { name: 'Red Panda', w: 0.5, h: 0.5, hp: 10, speed: 1.6, cap: 2, group: [1, 2], temper: 'calm', hurtable: true },
  hummingbird: { name: 'Hummingbird', w: 0.15, h: 0.15, hp: 2, speed: 3, cap: 3, group: [1, 2], temper: 'calm', fly: true, ambient: true, hurtable: true },
  platypus:   { name: 'Platypus', w: 0.5, h: 0.3, hp: 8, speed: 1.2, cap: 2, group: [1, 1], temper: 'calm', hurtable: true },
  narwhal:    { name: 'Narwhal', w: 1.2, h: 0.8, hp: 30, speed: 1.6, cap: 3, group: [1, 3], temper: 'calm', water: true, hurtable: true },
  manta_ray:  { name: 'Manta Ray', w: 2.2, h: 0.4, hp: 20, speed: 2.0, cap: 2, group: [1, 2], temper: 'calm', water: true, hurtable: true },
  blue_whale: { name: 'Blue Whale', w: 5, h: 3.6, hp: 200, speed: 0.7, cap: 1, group: [1, 1], temper: 'calm', water: true },
  mammoth:    { name: 'Woolly Mammoth', w: 1.8, h: 2.8, hp: 70, speed: 1.4, cap: 2, group: [1, 2], temper: 'neutral', dmg: 4, reach: 3.0, hunt: 20, charge: true, hurtable: true },
  sabre_tooth: { name: 'Sabre-tooth Tiger', w: 1.1, h: 1.2, hp: 30, speed: 2.6, cap: 1, group: [1, 1], temper: 'neutral', dmg: 4, reach: 2.4, hunt: 20, hurtable: true },
  pterodactyl: { name: 'Pterodactyl', w: 2.4, h: 0.7, hp: 20, speed: 3.5, cap: 2, group: [1, 2], temper: 'calm', fly: true, high: true, hurtable: true },
};
export const K4_KEYS = Object.keys(K4_KINDS);
// The ones that are Ice Age / Prehistoric (rare).
export const PREHISTORIC = ['mammoth', 'sabre_tooth', 'pterodactyl'];

// Pets (petlogic.js adds these): tame with seeds or a carrot, then they follow you.
const seedsAndCarrot = { [ID.WHEAT_SEEDS]: 0.5, [ID.CARROT]: 0.5 };
export const K4_PET_KINDS = {
  hamster: { name: 'Hamster', w: 0.3, h: 0.25, group: 'pet', speed: 3.5, jump: 6, follows: true, tame: 'item', tameItems: { ...seedsAndCarrot }, hp: 6,
    wild: { biomes: [0, 14], weight: 0.2, cap: 2 } },
  guinea_pig: { name: 'Guinea Pig', w: 0.4, h: 0.3, group: 'pet', speed: 3, jump: 6, follows: true, tame: 'item', tameItems: { ...seedsAndCarrot }, hp: 8,
    wild: { biomes: [0, 14], weight: 0.2, cap: 2 } },
};
export const K4_PET_KEYS = Object.keys(K4_PET_KINDS);

// ---------- where the new wild kinds spawn ----------
// c is the same spot description as animallogic.js spawnCandidates. Returns [[kind, chance], ...].
export function k4Candidates(c) {
  const out = [];
  if (c.dim !== 'overworld' || c.cave) return out;
  const b = c.biome, day = !!c.day, night = !c.day;
  const sea = b === BIO.OCEAN || b === BIO.CORAL || b === BIO.ICEBERGS;
  if (c.inWater) {
    if (b === BIO.OCEAN && c.depth >= 9 && !c.surface) out.push(['blue_whale', 0.02]);        // rarer and bigger than the whale
    if (b === BIO.ICEBERGS && c.depth >= 4 && !c.surface) out.push(['narwhal', 0.3]);
    if ((b === BIO.OCEAN || b === BIO.CORAL) && c.depth >= 3) out.push(['manta_ray', 0.18]);
    return out;
  }
  if (c.outdoors === false) return out;
  void sea;
  const woods = [BIO.FOREST, BIO.BIRCH, BIO.DARK_FOREST, BIO.MEADOW, BIO.PLAINS, BIO.JUNGLE, BIO.BAMBOO, BIO.MANGROVE].includes(b);
  if (day && [BIO.PLAINS, BIO.MEADOW, BIO.FOREST, BIO.BIRCH, BIO.JUNGLE, BIO.SAVANNA].includes(b)) out.push(['butterfly', 0.5]);
  if (day && [BIO.PLAINS, BIO.MEADOW, BIO.FOREST, BIO.BIRCH, BIO.JUNGLE].includes(b)) out.push(['ladybird', 0.35]);
  if (night && [BIO.FOREST, BIO.DARK_FOREST, BIO.BIRCH, BIO.JUNGLE, BIO.MANGROVE, BIO.MEADOW, BIO.PLAINS].includes(b)) out.push(['firefly', 0.6]);
  if (woods && b !== BIO.BAMBOO) out.push(['snail', 0.2]);
  if (day && [BIO.JUNGLE, BIO.MEADOW, BIO.PLAINS, BIO.SAVANNA].includes(b)) out.push(['hummingbird', 0.2]);
  switch (b) {
    case BIO.JUNGLE: out.push(['peacock', 0.12]); out.push(['pterodactyl', day ? 0.03 : 0]); break;
    case BIO.SAVANNA: out.push(['peacock', 0.06]); break;
    case BIO.MOUNTAINS: out.push(['pterodactyl', day ? 0.07 : 0]); break;
    case BIO.BAMBOO: out.push(['red_panda', 0.3]); break;
    case BIO.FOREST: case BIO.BIRCH: case BIO.DARK_FOREST: if (c.trees) out.push(['red_panda', 0.08]); break;
    case BIO.TAIGA: out.push(['red_panda', 0.04]); out.push(['sabre_tooth', 0.05]); break;
    case BIO.SNOW: case BIO.ICE_SPIKES: out.push(['mammoth', 0.04]); out.push(['sabre_tooth', 0.04]); break;
    default: break;
  }
  if (c.nearWater || c.beach) {
    if ([BIO.SAVANNA, BIO.MANGROVE, BIO.JUNGLE, BIO.DESERT, BIO.BADLANDS, BIO.PLAINS, BIO.CORAL].includes(b)) out.push(['flamingo', 0.3]);
    if ([BIO.FOREST, BIO.BIRCH, BIO.MANGROVE, BIO.PLAINS, BIO.MEADOW, BIO.JUNGLE].includes(b)) out.push(['platypus', 0.25]);
  }
  return out.filter(([, p]) => p > 0);
}

// ---------- baby animals ----------
// Every land animal (not water, not tiny ambient ones, not the hostile scorpion) can spawn as a baby.
export const BABY = { grow: 600, scale: 0.5, speedMul: 1.4, chance: 0.18, love: 30, cooldown: 300, pairRange: 8, followRange: 24, stayNear: 3 };
export const canBeBaby = def => !!def && !def.water && !def.ambient && def.temper !== 'hostile';
// Does a new wild animal spawn as a baby? Only when it has company (a herd of 2 or more).
export const spawnsBaby = (def, groupIdx, rnd = Math.random) => canBeBaby(def) && groupIdx > 0 && rnd() < BABY.chance;
// Baby: { baby: true, age: seconds }. Advances the age. Returns true the moment it grows up.
export function growUp(rec, dt) {
  if (!rec.baby) return false;
  rec.age = (rec.age || 0) + dt;
  if (rec.age < BABY.grow) return false;
  rec.baby = false; rec.age = 0;
  return true;
}
// Body size for a baby: the box shrinks with it.
export const babySize = def => ({ w: def.w * BABY.scale, h: def.h * BABY.scale });

// What an animal likes to eat (to breed). A few kinds eat something special; the rest by diet.
export const FOOD = {
  herb: [ID.WHEAT, ID.CARROT, ID.APPLE],
  meat: MEATS,
  fish: [ID.RAW_FISH],
  seeds: [ID.WHEAT_SEEDS],
};
export const DIET = {
  lion: 'meat', cheetah: 'meat', tiger: 'meat', brown_bear: 'meat', crocodile: 'meat', snake: 'meat', arctic_fox: 'meat', owl: 'meat', meerkat: 'meat',
  sabre_tooth: 'meat', emperor_penguin: 'fish', seal: 'fish', walrus: 'fish', flamingo: 'fish', platypus: 'fish', pterodactyl: 'fish',
  toucan: 'seeds', peacock: 'seeds', chicken: 'seeds', hedgehog: 'seeds',
};
export const dietOf = kind => DIET[kind] || 'herb';
// Farm animals and the panda (they live in mobs.js): what each one eats. 'bamboo' is the Bamboo block.
export const FARM_FOOD = { cow: [ID.WHEAT], sheep: [ID.WHEAT], pig: [ID.CARROT], chicken: [ID.WHEAT_SEEDS], panda: ['bamboo'] };
export const FARM_KEYS = Object.keys(FARM_FOOD);
export function foodFor(kind) {
  if (FARM_FOOD[kind]) return FARM_FOOD[kind];
  return FOOD[dietOf(kind)];
}
export const eats = (kind, id, bambooId = ID.BAMBOO_BLOCK) => foodFor(kind).some(f => (f === 'bamboo' ? id === bambooId : f === id));
// Two animals can have a baby if both are adults of the same kind, both in love, close enough, and not on a cooldown.
export function canBreed(a, b, range = BABY.pairRange) {
  if (!a || !b || a === b || a.kind !== b.kind) return false;
  if (a.baby || b.baby || !(a.love > 0) || !(b.love > 0) || a.cd > 0 || b.cd > 0) return false;
  return Math.hypot(a.x - b.x, a.z - b.z) <= range;
}
// Feeding: puts an adult in love (returns true) unless it is a baby, already in love or resting.
export function feed(rec) {
  if (rec.baby || rec.love > 0 || rec.cd > 0) return false;
  rec.love = BABY.love;
  return true;
}
// Tick the love and cooldown timers.
export function tickLove(rec, dt) {
  if (rec.love > 0) rec.love = Math.max(0, rec.love - dt);
  if (rec.cd > 0) rec.cd = Math.max(0, rec.cd - dt);
}
// After the baby is born both parents rest.
export function bred(a, b) { a.love = b.love = 0; a.cd = b.cd = BABY.cooldown; }

// A baby of a farm mob or an animal looks for the nearest adult of its kind. items: [{ kind, baby, x, z }]. Returns it or null.
export function nearestParent(me, items, range = BABY.followRange) {
  let best = null, bd = range;
  for (const o of items) {
    if (o === me || o.baby || o.kind !== me.kind) continue;
    const d = Math.hypot(o.x - me.x, o.z - me.z);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

// ---------- the Animal Book ----------
export const BOOK = {
  butterfly: { habitat: 'Meadows, plains and jungle, by day', fact: 'Butterflies taste with their feet, and they start life as caterpillars.' },
  firefly: { habitat: 'Forests and meadows, at night', fact: 'Fireflies make their own light inside their bodies. It is called bioluminescence.' },
  ladybird: { habitat: 'Meadows and gardens', fact: 'A ladybird\'s bright red shell warns birds that it tastes bad. Ladybirds eat tiny pests called aphids.' },
  snail: { habitat: 'Damp forests and meadows', fact: 'A snail carries its shell like a house and glides along on a trail of slime. The shell grows as the snail grows.' },
  peacock: { habitat: 'Jungle and savanna', fact: 'Only male peacocks have the huge colourful tail, and they spread it out like a fan to impress the peahens.' },
  flamingo: { habitat: 'Shallow lakes and shores', fact: 'Flamingos are pink because of the tiny shrimp and algae they eat. They often stand on one leg.' },
  red_panda: { habitat: 'Bamboo and mountain forests', fact: 'Red pandas wrap their fluffy tails round themselves like a blanket. They are not close cousins of giant pandas.' },
  hummingbird: { habitat: 'Meadows and jungle, by day', fact: 'A hummingbird flaps its wings about 50 times every second, and it is the only bird that can fly backwards.' },
  platypus: { habitat: 'Rivers and lakes', fact: 'The platypus has a bill like a duck and lays eggs, yet it is a furry mammal that feeds its babies milk.' },
  narwhal: { habitat: 'Frozen ocean', fact: 'The narwhal\'s long spiral "horn" is really a tooth that grows through its lip. It can be two or three metres long.' },
  manta_ray: { habitat: 'Warm open ocean', fact: 'Manta rays are the biggest rays. They flap their wide fins like wings and eat tiny plankton.' },
  blue_whale: { habitat: 'Deep ocean', fact: 'The blue whale is the biggest animal that has ever lived, as long as two or three buses. Its call is one of the loudest sounds any animal makes.' },
  mammoth: { habitat: 'Snow, in the Ice Age', fact: 'Woolly mammoths lived in the Ice Age, thousands of years ago. They had shaggy fur and long curved tusks, and were about as big as elephants.' },
  sabre_tooth: { habitat: 'Taiga and snow, in the Ice Age', fact: 'Sabre-toothed cats lived in the Ice Age. Their top teeth could be longer than your hand. They were big cats, but not real tigers.' },
  pterodactyl: { habitat: 'Mountains and jungle, long ago', fact: 'Pterodactyls were flying reptiles that lived at the time of the dinosaurs. They were not dinosaurs, and their wings were made of skin.' },
  hamster: { habitat: 'Plains and desert', fact: 'Hamsters stuff food into their stretchy cheek pouches to carry it home. They are most awake at night.' },
  guinea_pig: { habitat: 'Meadows and plains', fact: 'Guinea pigs squeak and "wheek" to say hello, and they are happiest with a friend.' },
};
export const K4_BOOK_KEYS = [...K4_KEYS, ...K4_PET_KEYS];

// ---------- the Fish Bowl ----------
// A placeable block with a little goldfish swimming round inside. fishPos gives the fish's spot (in blocks from the block's centre)
// for a time t, going in a ring with a bob; yaw is the way it faces.
export function fishPos(t, seed = 0) {
  const a = t * 0.9 + seed, r = 0.2 + 0.04 * Math.sin(t * 0.7 + seed);
  return { x: Math.cos(a) * r, y: -0.12 + 0.08 * Math.sin(t * 1.3 + seed), z: Math.sin(a) * r, yaw: -a };
}

// ---------- the panda's games ----------
// Pandas already munch bamboo and roll (mobs.js). Now they also sneeze (a little jump back) and play with a bamboo stick (they toss it
// up and catch it). pickPandaAct(roll1, roll2, hasBamboo) -> 'eat' | 'roll' | 'sneeze' | 'play' | ''.
export const PANDA = { sneezeTime: 1.0, playTime: 3.5, rollTime: 1.6, eatTime: 2.5, restMin: 5, restRange: 7 };
export function pickPandaAct(r1, r2, hasBamboo) {
  if (hasBamboo && r1 < 0.45) return 'eat';
  if (r2 < 0.25) return 'roll';
  if (r2 < 0.5) return 'sneeze';
  if (r2 < 0.8) return 'play';
  return '';
}
// Height of the tossed bamboo stick above the panda's head for time t into the game (a bounce every 1.1 seconds).
export const stickHeight = t => Math.abs(Math.sin(t * Math.PI / 1.1)) * 0.9;
// How far the sneeze tips the panda back: up for 0.3 s, then forward and back to rest.
export function sneezeTilt(t) {
  if (t < 0.3) return -(t / 0.3) * 0.5;
  const u = Math.min(1, (t - 0.3) / 0.5);
  return -0.5 + u * 0.8 - Math.max(0, (u - 0.5)) * 0.6;
}

// ---------- saving ----------
// Animals in animals.js save a baby's age as `b` (seconds); farm babies are not saved (farm animals are not saved either).
export const packBaby = rec => (rec.baby ? Math.round(rec.age || 0) : undefined);
export const unpackBaby = b => (Number.isFinite(b) && b >= 0 && b < BABY.grow ? Math.floor(b) : -1);
