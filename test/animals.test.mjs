// Real animals tests (Node only): spawn tables per biome, caps, no copies of animals that already exist, predator rules, taming items,
// the Animal Book and its seen-list save. The rules need no Three.js; the id and biome checks do, so point THREE_MODULE at a local
// three.module.js (version 0.160.0):   THREE_MODULE=/path/to/three.module.js node test/animals.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const L = await import('../animallogic.js');
const AP = await import('../animalpets.js');
const AM = await import('../animalmodels.js');
const PL = await import('../petlogic.js');
const CL = await import('../creaturelogic.js');
const ML = await import('../mythlogic.js');
const { PET_I, MEAT } = await import('../petitems.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const { BIO } = L;
const base = { dim: 'overworld', biome: BIO.PLAINS, day: true, inWater: false, depth: 0, surface: false, cave: false, outdoors: true, nearWater: false, beach: false, trees: false, peaceful: false };
const kinds = c => L.spawnCandidates({ ...base, ...c }).map(([k]) => k);
const has = (c, ...ks) => ks.every(k => kinds(c).includes(k));

// ---- spawn tables per biome ----
check('savanna: lions, giraffes, rhinos, cheetahs and meerkats (by day)', has({ biome: BIO.SAVANNA }, 'lion', 'giraffe', 'rhino', 'cheetah', 'meerkat'));
check('savanna waterside: hippos and crocodiles, and not on dry savanna', has({ biome: BIO.SAVANNA, nearWater: true }, 'hippo', 'crocodile') && !kinds({ biome: BIO.SAVANNA }).includes('hippo'));
check('meerkats are out by day only', !kinds({ biome: BIO.SAVANNA, day: false }).includes('meerkat'));
check('jungle: tigers, gorillas, monkeys, sloths, toucans, snakes', has({ biome: BIO.JUNGLE }, 'tiger', 'gorilla', 'monkey', 'sloth', 'toucan', 'snake') && !kinds({ biome: BIO.JUNGLE, day: false }).includes('toucan'));
check('bamboo: tigers, monkeys, sloths', has({ biome: BIO.BAMBOO }, 'tiger', 'monkey', 'sloth'));
check('mangrove shore: crocodiles; mangrove water: seahorses', has({ biome: BIO.MANGROVE, nearWater: true }, 'crocodile') && has({ biome: BIO.MANGROVE, inWater: true, depth: 2 }, 'seahorse') && !kinds({ biome: BIO.MANGROVE }).includes('crocodile'));
check('forest: deer, hedgehogs, bears; owls only at night; koalas only near trees; beavers at the shore', has({ biome: BIO.FOREST }, 'deer', 'hedgehog', 'brown_bear')
  && !kinds({ biome: BIO.FOREST }).includes('owl') && has({ biome: BIO.FOREST, day: false }, 'owl') && !kinds({ biome: BIO.FOREST }).includes('koala') && has({ biome: BIO.FOREST, trees: true }, 'koala') && has({ biome: BIO.FOREST, nearWater: true }, 'beaver'));
check('taiga: moose, bears, arctic foxes, beavers at water', has({ biome: BIO.TAIGA }, 'moose', 'brown_bear', 'arctic_fox') && has({ biome: BIO.TAIGA, nearWater: true }, 'beaver'));
check('snow: arctic foxes and emperor penguins; frozen ocean: penguins, seals, walruses', has({ biome: BIO.SNOW }, 'arctic_fox', 'emperor_penguin') && has({ biome: BIO.ICEBERGS }, 'emperor_penguin', 'seal', 'walrus'));
check('snowy beaches: seals and walruses', has({ biome: BIO.SNOW, beach: true }, 'seal', 'walrus') && !kinds({ biome: BIO.SNOW }).includes('seal'));
check('desert and badlands: scorpions and kangaroos', has({ biome: BIO.DESERT }, 'scorpion', 'kangaroo') && has({ biome: BIO.BADLANDS }, 'scorpion', 'kangaroo'));
check('crabs live on beaches only', has({ biome: BIO.PLAINS, beach: true }, 'crab') && !kinds({ biome: BIO.PLAINS }).includes('crab') && !kinds({ biome: BIO.SNOW, beach: true }).includes('crab'));
check('ocean: sharks, whales, octopuses, jellyfish in deep water; reef: seahorses', has({ biome: BIO.OCEAN, inWater: true, depth: 9 }, 'shark', 'whale', 'octopus', 'jellyfish') && has({ biome: BIO.CORAL, inWater: true, depth: 3 }, 'seahorse', 'octopus')
  && !kinds({ biome: BIO.OCEAN, inWater: true, depth: 2 }).includes('shark') && !kinds({ biome: BIO.OCEAN, inWater: true, depth: 4 }).includes('whale'));
check('water animals are never on dry land and land animals never in water', kinds({ inWater: true, biome: BIO.OCEAN, depth: 9 }).every(k => L.KINDS[k].water) && ['lion', 'deer', 'crab'].every(k => !kinds({ inWater: true, biome: BIO.SAVANNA, depth: 3 }).includes(k)));
check('nothing in caves or other dimensions', L.spawnCandidates({ ...base, biome: BIO.SAVANNA, cave: true }).length === 0 && L.spawnCandidates({ ...base, biome: BIO.SAVANNA, dim: 'nether' }).length === 0 && L.spawnCandidates({ ...base, biome: BIO.SAVANNA, dim: 'moon' }).length === 0);
check('no scorpions in Peaceful (they are the only hostile kind)', !kinds({ biome: BIO.DESERT, peaceful: true }).includes('scorpion') && Object.entries(L.KINDS).filter(([, d]) => d.temper === 'hostile').map(([k]) => k).join() === 'scorpion');
check('every wild animal has a place in some spawn table', L.ANIMAL_KEYS.every(k => {
  for (const biome of Object.values(BIO)) for (const f of [{}, { day: false }, { nearWater: true }, { beach: true }, { trees: true }, { inWater: true, depth: 9 }, { inWater: true, depth: 3 }]) if (kinds({ biome, ...f }).includes(k)) return true;
  return false;
}));

// ---- caps ----
const some = k => ({ ...base, biome: BIO.SAVANNA });
let overCap = false, picked = new Set();
for (let i = 0; i < 4000; i++) {
  const counts = {};
  for (const k of L.ANIMAL_KEYS) counts[k] = L.KINDS[k].cap;             // everything at its cap
  const p = L.pickAnimal(some(), counts, () => 0);
  if (p) overCap = true;
}
check('a kind at its cap is never picked', !overCap);
check('one kind below its cap can still be picked', L.pickAnimal(some(), { lion: 3, giraffe: 4 }, () => 0) === 'lion');
const full = {}; full.lion = 1;
check('the total wild cap stops all spawning', L.pickAnimal(some(), { lion: 18, deer: 18 }, () => 0) === null && L.pickAnimal(some(), { lion: 1 }, () => 0) !== null);
check('every cap and herd size is sane', L.ANIMAL_KEYS.every(k => { const d = L.KINDS[k]; return d.cap >= 1 && d.cap <= 12 && d.group[0] >= 1 && d.group[1] >= d.group[0] && d.group[1] <= d.cap; }));
check('a herd never goes past the cap', L.groupSize('lion', 3, () => 0.99) === 1 && L.groupSize('lion', 4, () => 0.5) === 0 && L.groupSize('deer', 0, () => 0.99) === 4 && L.groupSize('whale', 0) === 1);
check('wild animals in all: cap sum stays reasonable', L.WILD_CAP <= 40);
check('about 30 new animals: 32 wild kinds and 4 pets/rides (+ the grown-up tamed lion), 36 in the book; K4 adds 15 wild kinds, 2 small pets and 17 book entries', L.ANIMAL_KEYS.length === 32 + 15 && AP.ANIMAL_PET_KEYS.filter(k => k !== 'lion_pet').length === 4 + 2 && L.BOOK_KEYS.length === 36 + 17);
check('a tamed lion cub grows into a lion that fights', AP.ANIMAL_PET_KINDS.lion_cub.growsInto === 'lion_pet' && AP.ANIMAL_PET_KINDS.lion_pet.attacks && !AP.ANIMAL_PET_KINDS.lion_pet.wild);

// ---- nothing copied from what already exists ----
const existingPet = Object.keys(PL.KINDS).filter(k => !AP.ANIMAL_PET_KEYS.includes(k) && !PL.KINDS[k].vehicle);
const existing = [...existingPet, ...CL.CREATURE_KEYS, ...ML.MYTH_KEYS];
const mine = [...L.ANIMAL_KEYS, ...AP.ANIMAL_PET_KEYS.filter(k => k !== 'lion_pet')];      // the grown tamed lion is the same animal as the wild lion
check('no new animal key is already used by another list', mine.every(k => !existing.includes(k)) && new Set(mine).size === mine.length);
const already = ['cow', 'pig', 'sheep', 'chicken', 'horse', 'wolf', 'cat', 'fox', 'ocelot', 'polar_bear', 'panda', 'bee', 'rabbit', 'goat', 'dolphin', 'turtle', 'parrot', 'frog', 'axolotl', 'cod', 'salmon', 'tropical', 'squid', 'glow_squid', 'armadillo', 'camel', 'llama', 'bat', 'mooshroom', 'sniffer'];
check('none of the animals that already exist was added again', mine.every(k => !already.includes(k)) && already.some(k => existing.includes(k)));
const names = mine.map(k => (L.KINDS[k] || AP.ANIMAL_PET_KINDS[k]).name.toLowerCase());
check('no new animal has the name of an old one', new Set(names).size === names.length && names.every(n => !['cow', 'pig', 'sheep', 'chicken', 'horse', 'wolf', 'cat', 'fox', 'polar bear', 'panda', 'goat', 'dolphin', 'turtle', 'parrot', 'frog', 'camel', 'llama', 'ice penguin'].includes(n)));
check('the Ice Penguin stays and the new one is the Emperor Penguin', ML.KINDS.ice_penguin && L.KINDS.emperor_penguin.name === 'Emperor Penguin' && !L.KINDS.penguin);

// ---- predators and tempers ----
const hunt = (k, s) => L.hunts(k, { hd: 5, night: false, peaceful: false, angry: 0, playerInWater: false, ...s });
check('lions: neutral by day, hunt at night when you are close (not far away)', !hunt('lion', {}) && hunt('lion', { night: true }) && !hunt('lion', { night: true, hd: 25 }) && L.KINDS.lion.group[1] >= 2);
check('a lion you hit fights back by day, for a while only', hunt('lion', { angry: 5 }) && !hunt('lion', { angry: 5, hd: 40 }));
check('crocodiles hunt at night near you, not by day', hunt('crocodile', { night: true }) && !hunt('crocodile', {}));
check('sharks hunt only when you are in the water', hunt('shark', { playerInWater: true }) && !hunt('shark', {}) && !hunt('shark', { playerInWater: true, hd: 30 }));
check('hippos and snakes only bite when you get too close', hunt('hippo', { hd: 2 }) && !hunt('hippo', { hd: 8 }) && hunt('snake', { hd: 1 }) && !hunt('snake', { hd: 4 }));
check('rhinos, tigers, gorillas, bears, moose, walruses and kangaroos are neutral until hit', ['rhino', 'tiger', 'gorilla', 'brown_bear', 'moose', 'walrus', 'kangaroo'].every(k => !hunt(k, { night: true, hd: 3 }) && hunt(k, { angry: 3 })) && L.KINDS.rhino.charge);
check('jellyfish sting only if touched', hunt('jellyfish', { hd: 1 }) && !hunt('jellyfish', { hd: 5 }));
check('scorpions bite if you come close', hunt('scorpion', { hd: 4 }) && !hunt('scorpion', { hd: 12 }));
check('nothing attacks in Peaceful', L.ANIMAL_KEYS.every(k => !hunt(k, { peaceful: true, night: true, angry: 9, hd: 1, playerInWater: true })));
check('calm animals never attack, hit or not', ['giraffe', 'deer', 'cheetah', 'monkey', 'sloth', 'koala', 'whale', 'octopus', 'seahorse', 'crab', 'owl', 'toucan', 'hedgehog', 'beaver', 'seal', 'meerkat', 'arctic_fox', 'emperor_penguin'].every(k => L.harmless(k) && !hunt(k, { angry: 9, hd: 1, night: true })));
check('no bite is bigger than 2 hearts, and every attacker has a reach and a range', L.ANIMAL_KEYS.every(k => { const d = L.KINDS[k]; return !d.dmg || (d.dmg <= L.MAX_DMG && d.reach >= 1 && d.hunt >= 1); }) && L.MAX_DMG === 4);
check('predators are not marked as plain animals: only lions, crocodiles, sharks, hippos, snakes, jellyfish and scorpions hunt by themselves', L.ANIMAL_KEYS.filter(k => hunt(k, { night: true, hd: 1.2, playerInWater: true })).sort().join() === 'crocodile,hippo,jellyfish,lion,scorpion,shark,snake');

// ---- loot ----
const zero = () => 0;
check('the elephant, whales and big gentle animals drop nothing', ['elephant', 'whale', 'giraffe', 'lion', 'gorilla', 'hippo', 'octopus', 'jellyfish'].every(k => L.lootFor(k, zero).length === 0));
check('deer, moose and kangaroos drop raw meat like the farm animals', ['deer', 'moose', 'kangaroo'].every(k => L.lootFor(k, zero).some(d => MEAT.includes(d.id))));
check('birds drop feathers', ['owl', 'toucan', 'emperor_penguin'].every(k => L.lootFor(k, zero).some(d => d.id === L.ID.FEATHER)));
check('loot counts stay in range', Object.entries(L.LOOT).every(([k, list]) => list.every(([, lo, hi, p]) => lo >= 1 && hi >= lo && hi <= 3 && p > 0 && p <= 1)));

// ---- taming and riding ----
const K = PL.KINDS;
check('the four animal pets and rides are in the pet system', AP.ANIMAL_PET_KEYS.every(k => K[k] && K[k].name && PL.PET_KEYS.includes(k)));
const el = PL.newPet('elephant');
check('elephant: 3 apples tame it, no saddle needed, then you can ride it', !PL.canRide(el).ok && (PL.feedTame(el, PET_I.APPLE), PL.feedTame(el, PET_I.APPLE), !el.tamed) && PL.feedTame(el, PET_I.APPLE).tamed && PL.canRide(el).ok && K.elephant.ride === 'ground' && K.elephant.saddle === false);
check('elephant ignores meat and sprays water', !PL.feedTame(PL.newPet('elephant'), MEAT[0]).used && K.elephant.spray === true && K.elephant.hp >= 50);
const cub = PL.newPet('lion_cub');
check('lion cub: raw meat tames it (3 pieces), apples do not, and it follows you', K.lion_cub.group === 'pet' && K.lion_cub.follows && !PL.feedTame(cub, PET_I.APPLE).used && (PL.feedTame(cub, MEAT[0]), PL.feedTame(cub, MEAT[0]), PL.feedTame(cub, MEAT[0]).tamed));
check('zebra is ridden like a horse: it needs a saddle once tame', K.zebra.tame === 'mount' && K.zebra.saddle && K.zebra.ride === 'ground' && K.zebra.speed >= K.horse.speed - 1 && !PL.canRide(PL.newPet('zebra', { tamed: true })).ok && PL.canRide({ ...PL.newPet('zebra', { tamed: true }), saddled: true }).ok);
check('ostrich is rideable and fast', K.ostrich.ride === 'ground' && K.ostrich.speed > K.horse.speed && PL.canRide(Object.assign(PL.newPet('ostrich', { tamed: true }), { saddled: true })).ok);
check('savanna spawns elephants, zebras, ostriches and lion cubs; other biomes do not', ['elephant', 'zebra', 'ostrich', 'lion_cub'].every(k => { let hit = false; for (let i = 0; i < 400; i++) if (PL.pickWild(19, false, false, Math.random) === k) hit = true; return hit; })
  && (() => { for (let i = 0; i < 400; i++) { const k = PL.pickWild(BIO.DESERT, false, false); if (['elephant', 'ostrich', 'lion_cub'].includes(k)) return false; } return true; })());
check('pet caps are small', AP.ANIMAL_PET_KEYS.filter(k => K[k].wild).every(k => K[k].wild.cap >= 1 && K[k].wild.cap <= 4));
const saved = PL.unpackPet(JSON.parse(JSON.stringify(PL.packPet(Object.assign(PL.newPet('elephant', { tamed: true }), { name: 'Dumbo' }), { x: 1, y: 22, z: 3 }, 1)))).rec;
check('a tamed elephant is saved with its name; wild ones are not', saved.kind === 'elephant' && saved.tamed && saved.name === 'Dumbo' && PL.saveWorthy(saved) && !PL.saveWorthy(PL.newPet('elephant')));

// ---- the Animal Book ----
check('every animal is in the book with a habitat and a fact', L.BOOK_KEYS.every(k => L.BOOK[k] && L.BOOK[k].habitat.length > 3 && L.BOOK[k].fact.length > 30 && L.BOOK[k].fact.length < 200));
check('the book lists each new animal once, wild and pets', new Set(L.BOOK_KEYS).size === 36 + 17 && mine.every(k => L.BOOK_KEYS.includes(k)) && L.BOOK_KEYS.every(k => mine.includes(k)));
check('every animal has a model with sane parts, and a head', mine.every(k => { const p = AM.animalParts(k); return p && p.length >= 4 && p.every(a => a.length >= 7 && a.slice(0, 6).every(Number.isFinite) && a[0] > 0 && a[1] > 0 && a[2] > 0) && p.some(a => a[7] === 'head' || a[7] === 'tent' || a[7] === 'seg' || a[7] === 'skin'); }) && AM.animalParts('dragon') === null);
check('models are not taller than their animal is said to be (within a block)', L.ANIMAL_KEYS.every(k => { const p = AM.animalParts(k); const top = Math.max(...p.map(a => a[4] + a[1] / 2)); return top <= L.KINDS[k].h + 1.1 && top >= L.KINDS[k].h * 0.4; }));
const seen = new Set(['lion', 'elephant', 'koala']);
const sv = JSON.parse(JSON.stringify(L.packSeen(seen)));
check('the seen list is saved in book order and comes back', sv.join() === 'elephant,lion,koala' && [...L.unpackSeen(sv)].sort().join() === 'elephant,koala,lion');
check('bad seen data is ignored (unknown kinds, wrong types, repeats, huge lists)', L.unpackSeen(null).size === 0 && L.unpackSeen('lion').size === 0 && L.unpackSeen(['lion', 'dragon', 5, null, 'lion']).size === 1 && L.unpackSeen(new Array(500).fill('lion')).size === 1);
const rec = L.newAnimal('shark', { keep: true });
const back = L.unpackAnimal(JSON.parse(JSON.stringify(L.packAnimal(rec, { x: 1.234, y: 10, z: -3 }, 0.5))));
check('a summoned animal is saved and comes back; wild ones are not saved', back.rec.kind === 'shark' && back.rec.keep && back.pos.x === 1.23 && L.saveWorthy(rec) && !L.saveWorthy(L.newAnimal('shark')));
check('bad animal save data is ignored', L.unpackAnimal({ k: 'dragon', x: 1, y: 1, z: 1 }) === null && L.unpackAnimal(null) === null && L.unpackAnimal({ k: 'lion', x: NaN, y: 1, z: 1 }) === null);

// ---- the monkey ----
const inv = [null, { id: 1048, count: 3 }, { id: 5, count: 1, ench: [1] }, { id: 7, count: 4 }, { id: 9, count: 1, dur: 20 }];
const pickedSlots = new Set();
for (let i = 0; i < 100; i++) pickedSlots.add(L.stealSlot(inv, Math.random));
check('a monkey takes a random plain item, never an enchanted, damaged or empty slot', [...pickedSlots].every(i => i === 1 || i === 3) && pickedSlots.size === 2 && L.stealSlot([null, null]) === -1 && L.stealSlot([]) === -1);
check('the monkey keeps it for a while, then drops it', L.MONKEY.keepMin >= 10 && L.MONKEY.keepMax > L.MONKEY.keepMin && L.KINDS.monkey.thief);
check('beavers build only a small dam', L.DAM.maxLogs <= 8 && L.DAM.every >= 20);

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('animals id and biome checks skipped: set THREE_MODULE to a local three.module.js');
  process.exit(failed ? 1 : 0);
}
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));
const { BIOME, BIOME_NAMES } = await import('../world.js');
const { I, isValidId } = await import('../items.js');
const { MOBS } = await import('../mobs.js');
const MOB2 = await import('../mobs2.js');
check('biome numbers match world.js', Object.entries(BIO).every(([k, v]) => BIOME[k] === v) && BIOME_NAMES[19] === 'Savanna');
check('item ids match items.js and loot is real', L.ID.RAW_BEEF === I.RAW_BEEF && L.ID.RAW_PORK === I.RAW_PORK && L.ID.RAW_MUTTON === I.RAW_MUTTON && L.ID.FEATHER === I.FEATHER && L.ID.RAW_FISH === I.RAW_FISH && L.ID.LEATHER === I.LEATHER
  && Object.values(L.LOOT).flat().every(e => isValidId(e[0])) && MEAT.every(isValidId) && isValidId(PET_I.APPLE) && isValidId(PET_I.GOLDEN_APPLE));
const mobKeys = [...Object.keys(MOBS), ...Object.keys(MOB2.MOBS2 || {})];
check('no animal key is a monster or farm animal key', mine.every(k => !mobKeys.includes(k)) && mobKeys.includes('cow'));
const CMD = await import('../commands.js');
check('/summon and /animals know every new animal', mine.every(k => CMD.HELP.join('\n').includes(k)) && CMD.HELP.join('\n').includes('/animals'));
process.exit(failed ? 1 : 0);
