// Mythcraft creatures tests (Node only): spawn tables and caps, loot, trades, the worm's cycle, the goblin's flight,
// the shadow cat's fade, saves, pets and models. The rules need no Three.js; the id checks do, so point THREE_MODULE at a
// local three.module.js (version 0.160.0):   THREE_MODULE=/path/to/three.module.js node test/mythcreatures.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const L = await import('../mythlogic.js');
const MP = await import('../mythpets.js');
const MM = await import('../mythmodels.js');
const { MYTH_I, MYTH_ITEMS } = await import('../mythitems.js');
const { BIO } = await import('../creaturelogic.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const base = { dim: 'overworld', biome: BIO.PLAINS, day: true, inWater: false, depth: 0, surface: false, cave: false, outdoors: true, flowers: false, sky: false, nearLava: false, peaceful: false };
const kinds = c => L.spawnCandidates({ ...base, ...c }).map(([k]) => k);

// ---- spawn tables per biome and dimension ----
check('rainbow fish and turtles live in deep ocean water', kinds({ inWater: true, biome: BIO.OCEAN, depth: 6, surface: true }).includes('rainbow_fish') && kinds({ inWater: true, biome: BIO.OCEAN, depth: 6, surface: true }).includes('giant_turtle') && !kinds({ inWater: true, biome: BIO.OCEAN, depth: 6, surface: false }).includes('giant_turtle') && !kinds({ inWater: true, biome: BIO.OCEAN, depth: 1 }).includes('rainbow_fish'));
check('sand worms are in deserts and badlands only', kinds({ biome: BIO.DESERT }).includes('sand_worm') && kinds({ biome: BIO.BADLANDS }).includes('sand_worm') && !kinds({ biome: BIO.PLAINS }).includes('sand_worm'));
check('no hostile kinds in Peaceful', !kinds({ biome: BIO.DESERT, peaceful: true }).includes('sand_worm') && !L.spawnCandidates({ ...base, dim: 'nether', nearLava: true, peaceful: true }).length);
check('lava snakes only in the Nether near lava', L.spawnCandidates({ ...base, dim: 'nether', nearLava: true }).map(([k]) => k).join() === 'lava_snake' && L.spawnCandidates({ ...base, dim: 'nether' }).length === 0 && !kinds({ nearLava: true }).includes('lava_snake'));
check('moon dolphins only on the Moon', L.spawnCandidates({ ...base, dim: 'moon' }).map(([k]) => k).join() === 'moon_dolphin' && !kinds({}).includes('moon_dolphin') && L.spawnCandidates({ ...base, dim: 'end' }).length === 0);
check('shadow cats come only at night', kinds({ day: false }).includes('shadow_cat') && !kinds({ day: true }).includes('shadow_cat'));
check('treasure goblins come by day, mushroom people on mushroom islands only', kinds({}).includes('treasure_goblin') && !kinds({ day: false }).includes('treasure_goblin') && kinds({ biome: BIO.MUSHROOM }).includes('mushroom_person') && !kinds({ biome: BIO.PLAINS }).includes('mushroom_person'));
check('no monsters or goblins on mushroom islands', !kinds({ biome: BIO.MUSHROOM }).includes('mimic') && !kinds({ biome: BIO.MUSHROOM }).includes('treasure_goblin'));
check('sky jellyfish near a Sky Kingdom', kinds({ sky: true }).includes('sky_jellyfish') && !kinds({ sky: false }).includes('sky_jellyfish'));
check('penguins in snow, fairies in forests by day, honey bears in forests by day', kinds({ biome: BIO.SNOW }).includes('ice_penguin') && kinds({ biome: BIO.FOREST }).includes('flower_fairy') && !kinds({ biome: BIO.FOREST, day: false }).includes('flower_fairy') && kinds({ biome: BIO.FOREST }).includes('honey_bear') && !kinds({ biome: BIO.DESERT }).includes('honey_bear'));
check('crystal golems and mimics in caves', kinds({ cave: true, outdoors: false }).includes('crystal_golem') && kinds({ cave: true, outdoors: false }).includes('mimic') && !kinds({ cave: false }).includes('crystal_golem'));
check('every kind has a place to spawn', L.MYTH_KEYS.every(k => [{ ...base, inWater: true, biome: BIO.OCEAN, depth: 6, surface: true }, { ...base, biome: BIO.DESERT }, { ...base, biome: BIO.MUSHROOM }, { ...base, biome: BIO.SNOW }, { ...base, biome: BIO.FOREST }, { ...base, day: false }, { ...base, cave: true, outdoors: false }, { ...base, sky: true }, { ...base, dim: 'nether', nearLava: true }, { ...base, dim: 'moon' }].some(c => L.spawnCandidates(c).some(([kk]) => kk === k))));
{                                         // caps: keep spawning into a world and never go over any cap or the total
  const counts = {};
  let r = 0.321;
  const rnd = () => { r = (r * 9301 + 49297) % 233280 / 233280; return r; };
  const spots = [{ inWater: true, biome: BIO.OCEAN, depth: 6, surface: true }, { biome: BIO.DESERT }, { biome: BIO.MUSHROOM }, { biome: BIO.SNOW }, { biome: BIO.FOREST }, { day: false }, { cave: true, outdoors: false }, { sky: true }, { dim: 'nether', nearLava: true }, { dim: 'moon' }];
  for (let i = 0; i < 20000; i++) {
    const k = L.pickMyth({ ...base, ...spots[i % spots.length] }, counts, rnd);
    if (k) counts[k] = (counts[k] || 0) + 1;
  }
  const over = Object.entries(counts).filter(([k, n]) => n > L.KINDS[k].cap);
  const total = Object.values(counts).reduce((s, n) => s + n, 0);
  check('spawn caps are respected', over.length === 0 && total <= L.WILD_CAP && Object.keys(counts).length >= 8, JSON.stringify(counts));
  check('a kind at its cap is never picked', L.pickMyth({ ...base, biome: BIO.MUSHROOM }, { mushroom_person: L.KINDS.mushroom_person.cap, mimic: L.KINDS.mimic.cap }, () => 0) === null);
  check('nothing spawns past the total cap', L.pickMyth({ ...base, biome: BIO.MUSHROOM }, { honey_bear: L.WILD_CAP }, () => 0) === null);
}

// ---- loot ----
check('treasure goblin and mimic always drop gold', L.lootFor('treasure_goblin', () => 0).some(d => d.id === L.ID.GOLD) && L.lootFor('mimic', () => 0).some(d => d.id === L.ID.GOLD));
check('loot amounts stay within their range', (() => { for (let i = 0; i < 200; i++) for (const d of L.lootFor('treasure_goblin', Math.random)) { const e = L.LOOT.treasure_goblin.find(x => x[0] === d.id); if (d.n < e[1] || d.n > e[2]) return false; } return true; })());
check('rolling high gives nothing chancy', !L.lootFor('treasure_goblin', () => 0.999).some(d => d.id === L.ID.DIAMOND) && L.lootFor('unknown_thing', () => 0).length === 0);

// ---- mushroom people trade ----
check('mushroom people trade mushrooms for food', L.mushTradeFor(L.ID.APPLE).get.some(g => g.id === L.ID.MUSH_RED) && L.mushTradeFor(L.ID.WHEAT).get[0].id === L.ID.MUSH_BROWN && L.mushTradeFor(L.ID.DIAMOND) === null && L.MUSH_TRADES.every(t => t.get.length && t.get.every(g => g.n > 0)));
check('gifts: honey bear takes an apple, penguin a fish, golem amethyst', L.giftFor('honey_bear', L.ID.APPLE).get === L.ID.HONEYCOMB && L.giftFor('ice_penguin', L.ID.RAW_FISH).get === L.ID.FEATHER && L.giftFor('crystal_golem', L.ID.AMETHYST).get === L.ID.CRYSTAL && L.giftFor('honey_bear', L.ID.RAW_FISH) === null);

// ---- the treasure goblin runs away ----
{
  const away = L.fleeDir({ x: 10, z: 0 }, { x: 0, z: 0 }, 0);
  check('the goblin runs away from the player', away.x > 0.99 && Math.abs(away.z) < 0.01);
  const bent = L.fleeDir({ x: 10, z: 0 }, { x: 0, z: 0 }, 0.7);
  check('a zig-zag still runs mostly away', bent.x > 0 && Math.abs(Math.hypot(bent.x, bent.z) - 1) < 1e-9);
  check('the goblin on top of you still picks a direction', Number.isFinite(L.fleeDir({ x: 0, z: 0 }, { x: 0, z: 0 }).x));
}

// ---- the sand worm burrows and pops up ----
{
  const w = L.newWorm();
  let t = 0, bites = 0, popped = false;
  w.t = 0;
  for (let i = 0; i < 100; i++) { L.wormTick(w, 0.1, 30); }
  check('a worm stays buried when you are far away', w.mode === 'hidden' && L.wormRise(w) === 0);
  for (let i = 0; i < 400; i++) {
    if (L.wormTick(w, 0.1, 2) === 'bite') bites++;
    if (w.mode === 'up') popped = true;
    t += 0.1;
  }
  check('it pops up when you are close, and bites', popped && bites >= 2);
  check('it sinks again and rests', (() => { const v = L.newWorm(); v.t = 0; let sunk = false, was = false; for (let i = 0; i < 300; i++) { L.wormTick(v, 0.1, 2); if (v.mode === 'up') was = true; if (was && v.mode === 'hidden') sunk = true; } return sunk; })());
  const peace = L.newWorm(); peace.t = 0;
  for (let i = 0; i < 100; i++) L.wormTick(peace, 0.1, 1, true);
  check('in Peaceful it never pops up', peace.mode === 'hidden');
  check('the rise goes from 0 to 1 and back', (() => { const v = { mode: 'rising', t: L.WORM.rise, biteCd: 0 }; const a = L.wormRise(v); v.t = 0; const b = L.wormRise(v); return a === 0 && b === 1 && L.wormRise({ mode: 'up', t: 1 }) === 1 && L.wormRise({ mode: 'hidden', t: 1 }) === 0; })());
}

// ---- the shadow cat ----
check('the shadow cat is nearly invisible at night and gone by day', L.shadowAlpha(true, 50) < 0.2 && L.shadowAlpha(true, 50) > 0 && L.shadowAlpha(true, 1) > L.shadowAlpha(true, 50) && L.shadowAlpha(false, 1) === 0);

// ---- the turtle's island is part of its model, not blocks ----
check('the turtle carries an island of 3 x 3 sand and grass with a palm', L.ISLAND.length > 20 && L.ISLAND.filter(b => b[1] === 0).length === 9 && L.ISLAND.some(b => b[1] >= 4));

// ---- saves ----
{
  const rec = L.newMyth('mushroom_person', { keep: true, variant: 1 });
  rec.hp = 9;
  const back = L.unpackMyth(JSON.parse(JSON.stringify(L.packMyth(rec, { x: 5.123, y: 30, z: -2 }, 1.2))));
  check('save round trip keeps kind, colour, health, spot and dimension', back.rec.kind === 'mushroom_person' && back.rec.variant === 1 && back.rec.hp === 9 && back.pos.x === 5.12 && back.rec.keep && back.rec.dim === 'overworld');
  check('a moon dolphin keeps its dimension', L.unpackMyth(L.packMyth(L.newMyth('moon_dolphin', { keep: true }), { x: 1, y: 1, z: 1 })).rec.dim === 'moon');
  check('bad save data is ignored', L.unpackMyth({ k: 'nothing', x: 1, y: 1, z: 1 }) === null && L.unpackMyth(null) === null && L.unpackMyth({ k: 'mimic', x: NaN, y: 1, z: 1 }) === null);
  check('only summoned creatures are saved', !L.saveWorthy(L.newMyth('mimic')) && L.saveWorthy(L.newMyth('mimic', { keep: true })));
}

// ---- models ----
check('every creature has a model of valid parts', L.MYTH_KEYS.every(k => [0, 1, 2, 3].every(v => { const p = MM.modelParts(k, v); return p.length > 5 && p.every(q => q.length >= 7 && q.slice(0, 6).every(Number.isFinite) && q[3 + 3] !== undefined && q[2] > 0 && q[0] > 0 && q[1] > 0); })));
check('the mimic has a lid and teeth, the worm and snake have segments', ['lid', 'lidt', 'teeth'].every(t => MM.modelParts('mimic').some(p => p[7] === t)) && MM.modelParts('sand_worm').some(p => p[7] === 'seg') && MM.modelParts('lava_snake').some(p => p[7] === 'seg'));
check('every kind has a name, size and cap', L.MYTH_KEYS.every(k => L.KINDS[k].name && L.KINDS[k].w > 0 && L.KINDS[k].h > 0 && L.KINDS[k].cap >= 1 && L.KINDS[k].dims.length));

// ---- pets and rides of section F ----
const PL = await import('../petlogic.js');
check('the six myth pets are in the pet list', MP.MYTH_PET_KEYS.length === 6 && MP.MYTH_PET_KEYS.every(k => PL.PET_KEYS.includes(k)) && !!PL.KINDS.cloud_whale);
check('cloud whale and star deer can be ridden once tame; whale flies', PL.KINDS.cloud_whale.ride === 'fly' && PL.KINDS.star_deer.ride === 'ground' && !PL.canRide(PL.newPet('cloud_whale')).ok && PL.canRide(PL.newPet('cloud_whale', { tamed: true })).ok && PL.canRide(PL.newPet('star_deer', { tamed: true })).ok);
check('mini dragons, fire fox and baby yeti follow when tame; robot dog comes as an item', ['mini_dragon', 'fire_fox', 'baby_yeti', 'robot_dog'].every(k => PL.KINDS[k].follows) && PL.KINDS.robot_dog.tame === 'auto' && PL.KINDS.robot_dog.item === MYTH_I.ROBOT_DOG && PL.newPet('robot_dog').tamed);
check('meat tames a fire fox, apples a cloud whale, fish a baby yeti', (() => { const f = PL.newPet('fire_fox'); PL.feedTame(f, 1039); PL.feedTame(f, 1039); const ok1 = PL.feedTame(f, 1039).tamed; const w = PL.newPet('cloud_whale'); PL.feedTame(w, 1072); PL.feedTame(w, 1072); const ok2 = PL.feedTame(w, 1072).tamed; return ok1 && ok2 && PL.feedTame(PL.newPet('baby_yeti'), 1051).used; })());
check('myth pets save and load', (() => { const r = PL.newPet('mini_dragon', { tamed: true, name: 'Ember' }); r.coat = 3; const b = PL.unpackPet(JSON.parse(JSON.stringify(PL.packPet(r, { x: 1, y: 2, z: 3 })))); return b.rec.kind === 'mini_dragon' && b.rec.coat === 3 && b.rec.name === 'Ember'; })());
check('myth pets have models and mini dragons come in colours', MP.MYTH_PET_KEYS.every(k => { const p = MP.mythPetParts(PL.newPet(k)); return p && p.length > 6 && p.every(q => q.slice(0, 6).every(Number.isFinite)); }) && new Set([0, 1, 2, 3, 4].map(MP.miniColor)).size === 5);
{                                         // wild spawns: the star deer comes out at night only; yetis in snow; foxes in deserts
  const seen = (biome, night) => { const s = new Set(); for (let i = 0; i < 3000; i++) { const k = PL.pickWild(biome, false, night, Math.random); if (k) s.add(k); } return s; };
  check('star deer only at night, in forests', seen(1, true).has('star_deer') && !seen(1, false).has('star_deer') && !seen(2, true).has('star_deer'));
  check('baby yetis live in snow and fire foxes in the desert', seen(3, false).has('baby_yeti') && seen(2, false).has('fire_fox') && !seen(0, false).has('baby_yeti'));
  check('wild pet caps exist for the myth pets', MP.MYTH_PET_KEYS.filter(k => PL.KINDS[k].wild).every(k => PL.KINDS[k].wild.cap >= 1));
}
check('the Robot Dog item', MYTH_I.ROBOT_DOG === 1198 && MYTH_ITEMS[MYTH_I.ROBOT_DOG].name === 'Robot Dog');

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('mythcreatures id checks skipped: set THREE_MODULE to a local three.module.js');
  process.exit(failed ? 1 : 0);
}
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));
const { B } = await import('../blocks.js');
const { I, isValidId, itemName } = await import('../items.js');
const { PET_RECIPES } = await import('../petrecipes.js');
const ID = L.ID;
check('ids used by mythlogic match the real blocks and items', ID.SAND === B.SAND && ID.MUSH_STEM === B.MUSH_STEM && ID.MUSH_RED === B.MUSH_RED && ID.MUSH_BROWN === B.MUSH_BROWN && ID.FLOWER_PINK === B.FLOWER_PINK && ID.FLOWER_YELLOW === B.FLOWER_YELLOW && ID.LAVA === B.LAVA
  && ID.CRYSTAL === I.CRYSTAL && ID.AMETHYST === I.AMETHYST_SHARD && ID.DIAMOND === I.DIAMOND && ID.EMERALD === I.EMERALD && ID.GOLD === I.GOLD_INGOT && ID.BLAZE_POWDER === I.BLAZE_POWDER && ID.FEATHER === I.FEATHER
  && ID.HONEYCOMB === I.HONEYCOMB && ID.SCUTE === I.SCUTE && ID.APPLE === I.APPLE && ID.GOLDEN_APPLE === I.GOLDEN_APPLE && ID.RAW_FISH === I.RAW_FISH && ID.WHEAT === I.WHEAT && ID.CARROT === I.CARROT && ID.BREAD === I.BREAD && ID.COAL === I.COAL);
check('every loot and trade id is a real block or item', [...Object.values(L.LOOT).flat().map(e => e[0]), ...L.MUSH_TRADES.flatMap(t => [t.give, ...t.get.map(g => g.id)]), ...Object.values(L.GIFTS).flatMap(g => [g.give, g.get])].every(id => isValidId(id)));
check('the Robot Dog is item 1198 and has a recipe', I.ROBOT_DOG === 1198 && isValidId(I.ROBOT_DOG) && itemName(I.ROBOT_DOG) === 'Robot Dog' && PET_RECIPES.some(r => r.out[0] === I.ROBOT_DOG && r.key.B === I.BONE));
check('pet food ids are real', MP.MYTH_PET_KEYS.every(k => Object.keys(PL.KINDS[k].tameItems).every(id => isValidId(Number(id)))) && isValidId(1051) && isValidId(1052));
const CMD = await import('../commands.js');
check('/summon knows every Mythcraft creature and pet', [...L.MYTH_KEYS, ...MP.MYTH_PET_KEYS].every(k => CMD.HELP.join('\n').includes(k)));
process.exit(failed ? 1 : 0);
