// Rides and pets tests (Node only). Rules live in petlogic.js and petitems.js, which need no Three.js.
// The recipe checks need it: THREE_MODULE=/path/to/three.module.js node test/pets.test.mjs  (skipped without it)
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const L = await import('../petlogic.js');
const { PET_I, MEAT } = await import('../petitems.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- save round trip ----
const rec = L.newPet('wolf', { tamed: true, name: 'Rex' });
rec.armor = true; rec.sit = true;
const packed = JSON.parse(JSON.stringify(L.packPet(rec, { x: 10.123, y: 30, z: -4.5 }, 1.5)));
const back = L.unpackPet(packed);
check('pet save round trip keeps kind, name, tamed, armour, sit', back.rec.kind === 'wolf' && back.rec.name === 'Rex' && back.rec.tamed && back.rec.armor && back.rec.sit);
check('pet save round trip keeps position', back.pos.x === 10.12 && back.pos.y === 30 && back.pos.z === -4.5 && back.yaw === 1.5);
const horse = L.newPet('horse', { tamed: true }); horse.saddled = true; horse.coat = 3;
const h2 = L.unpackPet(JSON.parse(JSON.stringify(L.packPet(horse, { x: 1, y: 2, z: 3 })))).rec;
check('horse keeps saddle and coat', h2.saddled && h2.coat === 3);
check('bad save data is ignored', L.unpackPet({ k: 'nothing', x: 1, y: 1, z: 1 }) === null && L.unpackPet(null) === null && L.unpackPet({ k: 'wolf', x: NaN, y: 1, z: 1 }) === null);
check('wild animals are not saved, tamed ones and boats are', !L.saveWorthy(L.newPet('wolf')) && L.saveWorthy(L.newPet('wolf', { tamed: true })) && L.saveWorthy(L.newPet('boat')));

// ---- taming ----
const wolf = L.newPet('wolf');
check('a wolf ignores meat', !L.feedTame(wolf, MEAT[0]).used);
let r = L.feedTame(wolf, PET_I.BONE);
check('one bone is not enough', r.used && !r.tamed && !wolf.tamed);
L.feedTame(wolf, PET_I.BONE);
r = L.feedTame(wolf, PET_I.BONE);
check('three bones tame a wolf', r.tamed && wolf.tamed);
check('cats are tamed with raw meat', (() => { const c = L.newPet('cat'); L.feedTame(c, MEAT[0]); L.feedTame(c, MEAT[0]); return L.feedTame(c, MEAT[0]).tamed; })());
check('a slimeball tames a pet slime at once', L.feedTame(L.newPet('pet_slime'), PET_I.SLIMEBALL).tamed);
check('a golden apple tames a unicorn', L.feedTame(L.newPet('unicorn'), PET_I.GOLDEN_APPLE).tamed);
const mare = L.newPet('horse');
check('a wild horse can be ridden bareback', L.canRide(mare).ok);
check('it bucks twice, then the third time it is tame', !L.buckOff(mare) && !L.buckOff(mare) && L.buckOff(mare) && mare.tamed);
check('a tame horse needs a saddle', !L.canRide(mare).ok);
mare.saddled = true;
check('a saddled tame horse can be ridden', L.canRide(mare).ok);
check('a wild wolf cannot be ridden', !L.canRide(L.newPet('trex')).ok);

// ---- wolf armour ----
const w2 = L.newPet('wolf', { tamed: true });
check('wolf armour halves damage', L.wolfDamage(w2, 6) === 6 && (w2.armor = true) && L.wolfDamage(w2, 6) === 3);

// ---- dragon growth ----
const dr = L.newPet('pet_dragon');
check('a hatched dragon is a tame baby', dr.tamed && !L.isAdult(dr) && L.dragonScale(dr) < 0.6);
check('baby dragons cannot be ridden', !L.canRide(dr).ok);
let grew = false;
for (let i = 0; i < 590; i++) grew = L.growDragon(dr, 1) || grew;
check('not grown after 590 seconds', !grew && !L.isAdult(dr));
for (let i = 0; i < 10; i++) grew = L.growDragon(dr, 1) || grew;
check('grows up after 10 minutes', grew && L.isAdult(dr));
check('a grown dragon can be ridden (no saddle needed)', L.canRide(dr).ok && L.dragonScale(dr) === 1);
const d2 = L.newPet('pet_dragon');
let g2 = false;
for (let i = 0; i < 20; i++) g2 = L.feedDragon(d2) || g2;
check('20 meat make it grow up', g2 && L.isAdult(d2));
const d3 = L.newPet('pet_dragon');
for (let i = 0; i < 19; i++) L.feedDragon(d3);
check('19 meat are not enough', !L.isAdult(d3));
const d4 = L.unpackPet(JSON.parse(JSON.stringify(L.packPet(dr, { x: 0, y: 0, z: 0 })))).rec;
check('dragon age survives saving', L.isAdult(d4) && d4.age === dr.age);

// ---- drops and spawns ----
check('skeletons drop bones', L.dropsFor('skeleton', () => 0).includes(PET_I.BONE));
check('slimes drop slimeballs', L.dropsFor('slime', () => 0).includes(PET_I.SLIMEBALL));
check('flying monsters can drop a feather', L.dropsFor('phoenix', () => 0).includes(PET_I.PHOENIX_FEATHER) && L.dropsFor('zombie', () => 0.99).length === 0);
check('desert has camels and armadillos', (() => { const seen = new Set(); for (let i = 0; i < 400; i++) { const k = L.pickWild(2, false, false, Math.random); if (k) seen.add(k); } return seen.has('camel') && seen.has('armadillo') && [...seen].every(k => ['camel', 'armadillo', 'fire_fox'].includes(k)); })());   // (the Mythcraft Fire Fox lives there too)
check('forests have wolves, not horses', (() => { const seen = new Set(); for (let i = 0; i < 400; i++) { const k = L.pickWild(1, false, false); if (k) seen.add(k); } return seen.has('wolf') && !seen.has('horse'); })());
check('pet slimes only on low ground', (() => { for (let i = 0; i < 300; i++) if (L.pickWild(0, false, false) === 'pet_slime') return false; return true; })());
check('pet item ids are unique and above ITEM_BASE', new Set(Object.values(PET_I)).size === Object.values(PET_I).length && Object.values(PET_I).every(id => id >= 1000));

// ---- recipes (need Three.js through blocks.js) ----
const three = process.env.THREE_MODULE;
if (three) {
  const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
  register('data:text/javascript,' + encodeURIComponent(hook));
  const { B } = await import('../blocks.js');
  const { findRecipe } = await import('../recipes.js');
  const P = B.PLANKS;
  const out = (cells, size, screen) => { const r = findRecipe(cells, size, screen); return r && r.out[0]; };
  check('recipe: boat is 5 planks in a U', out([P, 0, P, P, P, P, 0, 0, 0], 3, 'crafting') === PET_I.BOAT);
  check('recipe: scutes x4 make wolf armor', out([PET_I.SCUTE, PET_I.SCUTE, PET_I.SCUTE, PET_I.SCUTE], 2, 'hand') === PET_I.WOLF_ARMOR);
  const { I } = await import('../items.js');
  check('recipe: saddle from 3 leather and 2 iron', out([I.LEATHER, I.LEATHER, I.LEATHER, I.IRON_INGOT, 0, I.IRON_INGOT, 0, 0, 0], 3, 'crafting') === PET_I.SADDLE);
  check('Apple is the one Apple of the game modes', I.APPLE === PET_I.APPLE && I.GOLDEN_APPLE === PET_I.GOLDEN_APPLE);
  check('meat ids are the survival meats', MEAT.join() === [I.RAW_BEEF, I.COOKED_BEEF, I.RAW_PORK, I.COOKED_PORK, I.RAW_CHICKEN, I.COOKED_CHICKEN, I.RAW_MUTTON, I.COOKED_MUTTON].join());
} else console.log('recipe checks skipped: set THREE_MODULE to a local three.module.js');

console.log(failed ? `${failed} FAILED` : 'all pets tests passed');
process.exit(failed ? 1 : 0);
