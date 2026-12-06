// K4 Creatures tests (Node only): spawn tables, no copies of existing animals, baby growth and breeding, Animal Book entries, small pets,
// the Fish Bowl, the panda's games and the baby save. The rules need no Three.js; the id and block checks do, so point THREE_MODULE at a
// local three.module.js (version 0.160.0):   THREE_MODULE=/path/to/three.module.js node test/k4.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const K = await import('../k4logic.js');
const L = await import('../animallogic.js');
const AM = await import('../animalmodels.js');
const KM = await import('../k4models.js');
const AP = await import('../animalpets.js');
const PL = await import('../petlogic.js');
const CL = await import('../creaturelogic.js');
const ML = await import('../mythlogic.js');
const KB = await import('../k4blocks.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const { BIO } = K;
const base = { dim: 'overworld', biome: BIO.PLAINS, day: true, inWater: false, depth: 0, surface: false, cave: false, outdoors: true, nearWater: false, beach: false, trees: false, peaceful: false };
const kinds = c => L.spawnCandidates({ ...base, ...c }).map(([k]) => k);
const has = (c, ...ks) => ks.every(k => kinds(c).includes(k));

// ---- spawn tables ----
check('15 new wild kinds, all in the animal list and the Animal Book', K.K4_KEYS.length === 15 && K.K4_KEYS.every(k => L.ANIMAL_KEYS.includes(k) && L.BOOK_KEYS.includes(k)));
check('butterflies and ladybirds by day in meadows; fireflies only at night in forests', has({ biome: BIO.MEADOW }, 'butterfly', 'ladybird') && !kinds({ biome: BIO.MEADOW, day: false }).includes('butterfly')
  && has({ biome: BIO.FOREST, day: false }, 'firefly') && !kinds({ biome: BIO.FOREST }).includes('firefly'));
check('snails in damp woods, hummingbirds by day in the jungle', has({ biome: BIO.FOREST }, 'snail') && has({ biome: BIO.JUNGLE }, 'hummingbird') && !kinds({ biome: BIO.JUNGLE, day: false }).includes('hummingbird'));
check('peacocks in the jungle', has({ biome: BIO.JUNGLE }, 'peacock'));
check('flamingos and platypuses only by water', has({ biome: BIO.SAVANNA, nearWater: true }, 'flamingo') && !kinds({ biome: BIO.SAVANNA }).includes('flamingo')
  && has({ biome: BIO.FOREST, nearWater: true }, 'platypus') && !kinds({ biome: BIO.FOREST }).includes('platypus'));
check('red pandas in the bamboo jungle', has({ biome: BIO.BAMBOO }, 'red_panda'));
check('narwhals under frozen ocean, manta rays in warm ocean, blue whales only in deep ocean', has({ biome: BIO.ICEBERGS, inWater: true, depth: 6 }, 'narwhal') && !kinds({ biome: BIO.OCEAN, inWater: true, depth: 6 }).includes('narwhal')
  && has({ biome: BIO.CORAL, inWater: true, depth: 4 }, 'manta_ray') && has({ biome: BIO.OCEAN, inWater: true, depth: 10 }, 'blue_whale') && !kinds({ biome: BIO.OCEAN, inWater: true, depth: 5 }).includes('blue_whale')
  && !kinds({ biome: BIO.CORAL, inWater: true, depth: 10 }).includes('blue_whale'));
const chance = (c, k) => (L.spawnCandidates({ ...base, ...c }).find(([x]) => x === k) || [0, 0])[1];
check('the blue whale is rarer and bigger than the whale', chance({ biome: BIO.OCEAN, inWater: true, depth: 10 }, 'blue_whale') < chance({ biome: BIO.OCEAN, inWater: true, depth: 10 }, 'whale')
  && L.KINDS.blue_whale.w > L.KINDS.whale.w && L.KINDS.blue_whale.hp > L.KINDS.whale.hp && L.KINDS.blue_whale.cap === 1);
check('Ice Age: mammoths in snow, sabre-tooth tigers in taiga and snow, rare', has({ biome: BIO.SNOW }, 'mammoth', 'sabre_tooth') && has({ biome: BIO.TAIGA }, 'sabre_tooth') && !kinds({ biome: BIO.PLAINS }).includes('mammoth')
  && K.PREHISTORIC.every(k => L.KINDS[k].cap <= 2) && chance({ biome: BIO.SNOW }, 'mammoth') <= 0.05);
check('pterodactyls fly high over mountains (and the jungle), only by day', has({ biome: BIO.MOUNTAINS }, 'pterodactyl') && !kinds({ biome: BIO.MOUNTAINS, day: false }).includes('pterodactyl') && L.KINDS.pterodactyl.fly && L.KINDS.pterodactyl.high);
check('nothing in caves, other dimensions or in water when it is a land animal', K.k4Candidates({ ...base, cave: true, biome: BIO.SNOW }).length === 0 && K.k4Candidates({ ...base, dim: 'nether', biome: BIO.SNOW }).length === 0
  && kinds({ biome: BIO.OCEAN, inWater: true, depth: 10 }).every(k => L.KINDS[k].water));
check('every new kind is in some spawn table', K.K4_KEYS.every(k => {
  for (const biome of Object.values(BIO)) for (const f of [{}, { day: false }, { nearWater: true }, { trees: true }, { inWater: true, depth: 10 }, { inWater: true, depth: 10, day: false }]) if (kinds({ biome, ...f }).includes(k)) return true;
  return false;
}));
check('no spawn candidate lists a kind twice', Object.values(BIO).every(biome => { const l = kinds({ biome, nearWater: true, trees: true }); return new Set(l).size === l.length; }));

// ---- no duplicates ----
const existing = [...Object.keys(PL.KINDS).filter(k => !AP.ANIMAL_PET_KEYS.includes(k)), ...CL.CREATURE_KEYS, ...ML.MYTH_KEYS];
const mineAll = [...K.K4_KEYS, ...K.K4_PET_KEYS];
check('no new key is used by another list (the older animals, pets, creatures, myths)', mineAll.every(k => !existing.includes(k)) && new Set(mineAll).size === mineAll.length
  && K.K4_KEYS.filter(k => Object.keys(L.KINDS).filter(x => !K.K4_KEYS.includes(x)).includes(k)).length === 0);
check('nothing copies an animal that exists: no cow, pig, sheep, chicken, panda, whale, narwhal copies', !K.K4_KEYS.some(k => ['cow', 'pig', 'sheep', 'chicken', 'panda', 'whale', 'elephant', 'tiger'].includes(k)));
check('the old animals are unchanged (lion, whale, deer still there)', ['lion', 'whale', 'deer', 'shark'].every(k => L.KINDS[k]) && L.ANIMAL_KEYS.length === 32 + 15);

// ---- caps ----
check('every new cap and herd size is sane, damage small', K.K4_KEYS.every(k => { const d = L.KINDS[k]; return d.cap >= 1 && d.cap <= 12 && d.group[0] >= 1 && d.group[1] >= d.group[0] && d.group[1] <= d.cap && (d.dmg || 0) <= L.MAX_DMG; }));
check('a new kind at its cap is never picked', (() => {
  const counts = {};
  for (const k of L.ANIMAL_KEYS) counts[k] = L.KINDS[k].cap;
  for (const biome of Object.values(BIO)) for (const f of [{}, { nearWater: true, trees: true }, { inWater: true, depth: 10 }]) if (L.pickAnimal({ ...base, biome, ...f }, counts, () => 0)) return false;
  return true;
})());
check('tiny ambient animals do not use up the wild cap', L.pickAnimal({ ...base, biome: BIO.SAVANNA }, { butterfly: 8, firefly: 12, ladybird: 5 }, () => 0) !== null
  && L.pickAnimal({ ...base, biome: BIO.SAVANNA }, { lion: 18, deer: 18 }, () => 0) === null);
check('only tiny things are ambient: butterflies, fireflies, ladybirds, snails, hummingbirds', Object.entries(L.KINDS).filter(([, d]) => d.ambient).map(([k]) => k).sort().join() === 'butterfly,firefly,hummingbird,ladybird,snail');
check('only fireflies glow', Object.entries(L.KINDS).filter(([, d]) => d.glow).map(([k]) => k).join() === 'firefly');

// ---- babies ----
check('land animals can be babies; water and tiny ones and scorpions cannot', ['lion', 'deer', 'elephant_x', 'mammoth', 'peacock', 'kangaroo'].filter(k => L.KINDS[k]).every(k => K.canBeBaby(L.KINDS[k]))
  && ['shark', 'whale', 'narwhal', 'butterfly', 'snail', 'scorpion'].every(k => !K.canBeBaby(L.KINDS[k])));
check('every real land animal can be a baby, apart from the tiny, water and hostile ones', Object.entries(L.KINDS).every(([, d]) => K.canBeBaby(d) === (!d.water && !d.ambient && d.temper !== 'hostile')));
check('a baby is half size and quick, and grows up after 10 minutes', K.BABY.scale === 0.5 && K.BABY.speedMul > 1 && K.BABY.grow === 600 && K.babySize(L.KINDS.lion).w === L.KINDS.lion.w * 0.5);
const rec = L.newAnimal('deer', { baby: true });
check('newAnimal makes a baby', rec.baby === true && rec.age === 0 && !L.newAnimal('deer').baby);
check('a baby does not grow up early, and grows up at 600 seconds', !K.growUp(rec, 599) && rec.baby && K.growUp(rec, 2) && !rec.baby && rec.age === 0);
check('an adult never "grows up"', K.growUp({ baby: false, age: 0 }, 1000) === false);
check('some spawns are babies, never in a group of one, never water animals', K.spawnsBaby(L.KINDS.deer, 1, () => 0) && !K.spawnsBaby(L.KINDS.deer, 1, () => 0.99) && !K.spawnsBaby(L.KINDS.deer, 0, () => 0) && !K.spawnsBaby(L.KINDS.shark, 1, () => 0));
const a1 = { kind: 'deer', baby: false, x: 0, z: 0 }, a2 = { kind: 'deer', baby: false, x: 10, z: 0 }, kid = { kind: 'deer', baby: true, x: 5, z: 5 }, other = { kind: 'moose', baby: false, x: 5, z: 6 };
check('a baby follows the nearest adult of its own kind', K.nearestParent(kid, [a1, a2, other, kid]) === a1 && K.nearestParent(kid, [other, kid]) === null && K.nearestParent({ ...kid, x: 500 }, [a1]) === null);
check('babies are not parents', K.nearestParent(kid, [{ kind: 'deer', baby: true, x: 5, z: 5.5 }]) === null);

// ---- breeding ----
const d1 = { kind: 'deer', baby: false, love: 0, cd: 0, x: 0, z: 0 }, d2 = { kind: 'deer', baby: false, love: 0, cd: 0, x: 3, z: 0 };
check('feeding puts an adult in love for 30 seconds', K.feed(d1) && d1.love === 30 && !K.feed(d1));
check('one in love is not enough', !K.canBreed(d1, d2));
check('two adults in love, close together, can breed', K.feed(d2) && K.canBreed(d1, d2));
check('too far apart, a baby, a different kind, or itself cannot breed', !K.canBreed(d1, { ...d2, x: 30 }) && !K.canBreed(d1, { ...d2, baby: true }) && !K.canBreed(d1, { ...d2, kind: 'moose' }) && !K.canBreed(d1, d1));
check('a baby cannot be fed', !K.feed({ kind: 'deer', baby: true, love: 0, cd: 0 }));
K.bred(d1, d2);
check('after a baby both rest for 5 minutes and cannot be fed or breed', d1.love === 0 && d1.cd === 300 && !K.feed(d1) && !K.canBreed({ ...d1, love: 30 }, { ...d2, love: 30 }));
K.tickLove(d1, 301);
check('then they can again', d1.cd === 0 && K.feed(d1));
const lv = { love: 2, cd: 0 }; K.tickLove(lv, 5);
check('love fades if no mate comes', lv.love === 0);

// ---- food ----
check('farm animals: cows and sheep wheat, pigs carrots, chickens seeds, pandas bamboo', K.eats('cow', K.ID.WHEAT) && K.eats('sheep', K.ID.WHEAT) && K.eats('pig', K.ID.CARROT) && K.eats('chicken', K.ID.WHEAT_SEEDS)
  && K.eats('panda', K.ID.BAMBOO_BLOCK) && !K.eats('cow', K.ID.CARROT) && !K.eats('panda', K.ID.WHEAT));
check('wild animals by diet: deer like carrots, lions meat, penguins fish, toucans seeds', K.eats('deer', K.ID.CARROT) && K.eats('lion', K.ID.RAW_BEEF) && !K.eats('lion', K.ID.CARROT) && K.eats('emperor_penguin', K.ID.RAW_FISH) && K.eats('toucan', K.ID.WHEAT_SEEDS));
check('every animal that can be a baby has some food', Object.entries(L.KINDS).filter(([, d]) => K.canBeBaby(d)).every(([k]) => K.foodFor(k).length > 0));
check('farm animal keys are the four farm animals and the panda', K.FARM_KEYS.join() === 'cow,sheep,pig,chicken,panda');

// ---- Animal Book ----
check('Animal Book: an entry with a habitat and a fact for each new animal and pet', K.K4_BOOK_KEYS.length === 17 && K.K4_BOOK_KEYS.every(k => L.BOOK[k] && L.BOOK[k].habitat.length > 3 && L.BOOK[k].fact.length > 30));
check('Animal Book: 53 animals, none twice', L.BOOK_KEYS.length === 53 && new Set(L.BOOK_KEYS).size === 53 && L.BOOK_KEYS.every(k => L.BOOK[k]));
check('Animal Book: a real fact each (the key words)', /feet/.test(L.BOOK.butterfly.fact) && /light/.test(L.BOOK.firefly.fact) && /tooth/.test(L.BOOK.narwhal.fact) && /eggs/.test(L.BOOK.platypus.fact) && /Ice Age/.test(L.BOOK.mammoth.fact)
  && /Ice Age/.test(L.BOOK.sabre_tooth.fact) && /not dinosaurs/.test(L.BOOK.pterodactyl.fact) && /biggest animal/.test(L.BOOK.blue_whale.fact) && /backwards/.test(L.BOOK.hummingbird.fact));

// ---- models ----
check('every new animal and pet has a model with sane parts and a head', [...K.K4_KEYS, ...K.K4_PET_KEYS].every(k => { const p = AM.animalParts(k); return p && p.length >= 4 && p.every(a => a.length >= 7 && a.slice(0, 6).every(Number.isFinite) && a[0] > 0 && a[1] > 0 && a[2] > 0) && p.some(a => a[7] === 'head'); }));
check('the peacock has a fan, the firefly a glow, pterodactyls and butterflies wings', AM.animalParts('peacock').some(a => a[7] === 'fan') && AM.animalParts('firefly').some(a => a[7] === 'glow')
  && ['pterodactyl', 'butterfly', 'hummingbird'].every(k => AM.animalParts(k).some(a => a[7] === 'wl') && AM.animalParts(k).some(a => a[7] === 'wr')));
check('the blue whale model is bigger than the whale', (() => { const w = k => Math.max(...AM.animalParts(k).map(a => Math.abs(a[3]) + a[0] / 2)); return w('blue_whale') > w('whale'); })());
check('the goldfish is a few small parts', KM.goldfishParts().length >= 4 && KM.goldfishParts().every(a => a[0] < 0.3));

// ---- pets ----
check('hamster and guinea pig are small pets, tamed with seeds or a carrot, and follow you', K.K4_PET_KEYS.every(k => { const d = PL.KINDS[k]; return d && d.group === 'pet' && d.follows && d.tame === 'item' && d.tameItems[K.ID.WHEAT_SEEDS] > 0 && d.tameItems[K.ID.CARROT] > 0 && d.h < 0.5; }));
check('two seeds or carrots tame one', K.K4_PET_KEYS.every(k => { const t = PL.KINDS[k].tameItems; return t[K.ID.WHEAT_SEEDS] * 2 >= 1 && t[K.ID.CARROT] * 2 >= 1; }));

// ---- the Fish Bowl ----
check('the goldfish swims round inside the bowl and stays inside the block', (() => { for (let t = 0; t < 30; t += 0.25) { const p = K.fishPos(t, 3); if (Math.abs(p.x) > 0.3 || Math.abs(p.z) > 0.3 || Math.abs(p.y) > 0.3) return false; } return true; })());
check('the fish moves', K.fishPos(0).x !== K.fishPos(1).x);
check('the Fish Bowl block is see-through glass with a tile', KB.K4_BLOCKS[0].name === 'Fish Bowl' && KB.K4_BLOCKS[0].clear === true && KB.K4_TILE_NAMES.includes('fish_bowl') && KB.K4_B.FISH_BOWL < 1000);

// ---- the panda's games ----
const acts = new Set();
for (let i = 0; i < 400; i++) acts.add(K.pickPandaAct(Math.random(), Math.random(), true));
check('pandas eat, roll, sneeze, play (and sometimes rest)', ['eat', 'roll', 'sneeze', 'play', ''].every(a => acts.has(a)));
check('without bamboo near a panda cannot eat', (() => { for (let i = 0; i < 300; i++) if (K.pickPandaAct(Math.random(), Math.random(), false) === 'eat') return false; return true; })());
check('the sneeze tips back then forward and ends at rest', K.sneezeTilt(0) === 0 && K.sneezeTilt(0.3) < -0.4 && Math.abs(K.sneezeTilt(K.PANDA.sneezeTime)) < 0.4 && K.sneezeTilt(0.6) > K.sneezeTilt(0.3));
check('the bamboo stick bounces and never goes under the paws', (() => { let top = 0; for (let t = 0; t < 4; t += 0.05) { const h = K.stickHeight(t); if (h < 0) return false; top = Math.max(top, h); } return top > 0.5 && top <= 1; })());

// ---- saves ----
const packed = L.packAnimal({ kind: 'deer', hp: 12, variant: 1, keep: true, baby: true, age: 123.4 }, { x: 1, y: 2, z: 3 }, 0);
const back = L.unpackAnimal(JSON.parse(JSON.stringify(packed)));
check('a baby is saved with its age and comes back a baby', packed.b === 123 && back.rec.baby === true && back.rec.age === 123);
check('a grown-up has no baby field and loads grown up', L.packAnimal({ kind: 'deer', hp: 12, variant: 0, keep: true }, { x: 1, y: 2, z: 3 }).b === undefined && !L.unpackAnimal({ k: 'deer', x: 1, y: 2, z: 3 }).rec.baby);
check('bad baby ages are ignored', ['x', -5, 99999, null, NaN].every(b => !L.unpackAnimal({ k: 'deer', x: 1, y: 2, z: 3, b }).rec.baby));
check('new kinds save and load too (a mammoth, a blue whale)', ['mammoth', 'blue_whale', 'peacock'].every(k => { const u = L.unpackAnimal(L.packAnimal(L.newAnimal(k, { keep: true }), { x: 1, y: 2, z: 3 })); return u && u.rec.kind === k; }));
check('seen list keeps the new book kinds and drops junk', (() => { const s = L.unpackSeen(['mammoth', 'hamster', 'dragon', 5]); return s.has('mammoth') && s.has('hamster') && s.size === 2 && L.packSeen(s).join() === 'hamster,mammoth'.split(',').sort((a, b) => L.BOOK_KEYS.indexOf(a) - L.BOOK_KEYS.indexOf(b)).join(); })());

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('k4 id and block checks skipped: set THREE_MODULE to a local three.module.js');
  process.exit(failed ? 1 : 0);
}
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));
const { BIOME } = await import('../world.js');
const { B, BLOCKS, ITEM_BASE } = await import('../blocks.js');
const { I, isValidId } = await import('../items.js');
const { MOBS } = await import('../mobs.js');
const { findRecipe } = await import('../recipes.js');
check('biome numbers match world.js', Object.entries(BIO).every(([k, v]) => BIOME[k] === v));
check('item and block ids match items.js and blocks.js', K.ID.WHEAT_SEEDS === I.WHEAT_SEEDS && K.ID.WHEAT === I.WHEAT && K.ID.CARROT === I.CARROT && K.ID.APPLE === I.APPLE && K.ID.RAW_FISH === I.RAW_FISH
  && K.ID.RAW_BEEF === I.RAW_BEEF && K.ID.RAW_PORK === I.RAW_PORK && K.ID.RAW_CHICKEN === I.RAW_CHICKEN && K.ID.RAW_MUTTON === I.RAW_MUTTON && K.ID.LEATHER === I.LEATHER && K.ID.FEATHER === I.FEATHER && K.ID.BAMBOO_BLOCK === B.BAMBOO);
check('every food id is a real item or block', Object.values(K.FOOD).flat().every(isValidId) && K.FARM_KEYS.flatMap(k => K.FARM_FOOD[k]).filter(f => f !== 'bamboo').every(isValidId) && isValidId(B.BAMBOO));
check('farm animal keys are real mobs (cows, sheep, pigs, chickens, pandas)', K.FARM_KEYS.every(k => MOBS[k] && (MOBS[k].animal || MOBS[k].passive)));
check('loot is real', Object.values(L.LOOT).flat().every(e => isValidId(e[0])));
check('Fish Bowl: block 465 is in the block list and is Glass-like', B.FISH_BOWL === 465 && BLOCKS[B.FISH_BOWL].name === 'Fish Bowl' && BLOCKS[B.FISH_BOWL].clear);
check('Fish Bowl recipe: 5 glass round a raw fish', (() => { const r = findRecipe([B.GLASS, 0, B.GLASS, B.GLASS, I.RAW_FISH, B.GLASS, 0, B.GLASS, 0], 3, 'crafting'); return r && r.out[0] === B.FISH_BOWL; })());
check('no new block id clashes with an older one', new Set(Object.values(B)).size >= Object.keys(B).length - 4 && Object.entries(B).filter(([k, v]) => v === B.FISH_BOWL).length === 1);
void ITEM_BASE;
process.exit(failed ? 1 : 0);
