// Mythic Companions tests (Node only). Skips itself unless THREE_MODULE is set:
//   THREE_MODULE=/path/to/three.module.js node test/companions.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('companions tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const L = await import('../companionlogic.js');
const { CP_I, CP_ITEMS } = await import('../companionitems.js');
const { COMPANION_RECIPES } = await import('../companionrecipes.js');
const { BIOME } = await import('../world.js');
const { I, isValidId, itemName } = await import('../items.js');
const { RECIPES } = await import('../recipes.js');
const { MEAT } = await import('../petitems.js');
const { POWER_CAPS } = await import('../balance.js');
const { PLACE_IDS } = await import('../places.js');
const { CHARACTERS } = await import('../progress.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- ids, items and recipes ----
check('biome numbers match world.js', Object.entries(L.BIO).every(([k, v]) => BIOME[k] === v));
check('three new items are valid and named', Object.values(CP_I).every(id => isValidId(id) && itemName(id) === CP_ITEMS[id].name) && new Set(Object.values(CP_I)).size === 3);
check('the recipes are in the recipe list', COMPANION_RECIPES.every(r => RECIPES.includes(r)));
check('every recipe makes a companion item', COMPANION_RECIPES.every(r => Object.values(CP_I).includes(r.out[0])));
check('god place ids are real places', Object.values(L.GOD_PLACES).flat().concat(['atlantis']).every(p => PLACE_IDS.includes(p)));

// ---- who can be a companion ----
check('all characters but the plain player are eligible (hunters too)', L.ELIGIBLE.length === CHARACTERS.length - 1 && L.isCompanionId('dragon') && L.isCompanionId('wolf') && L.isCompanionId('zeus') && !L.isCompanionId('player') && !L.isCompanionId('cc-abc123'));

// ---- spawn rules by civilisation and biome ----
const ids = env => new Set(L.candidates(env).map(c => c.id));
const land = biome => ids({ biome, sea: false, place: null, sky: false, dim: 'overworld' });
check('Greek creatures in the mountains and meadow', land(BIOME.MOUNTAINS).has('pegasus') && land(BIOME.MEADOW).has('cerberus') && !land(BIOME.DESERT).has('medusa'));
check('Norse in taiga and snow', land(BIOME.TAIGA).has('fenrir') && land(BIOME.SNOW).has('fenrir') && !land(BIOME.JUNGLE).has('fenrir'));
check('Egyptian in the desert (their gods only at the pyramid)', !land(BIOME.DESERT).has('anubis') && land(BIOME.DESERT).has('ammit') && !land(BIOME.SNOW).has('ammit'));
check('Japanese in cherry and bamboo', land(BIOME.CHERRY).has('kappa') && land(BIOME.BAMBOO).has('tengu') && !land(BIOME.DESERT).has('kappa'));
check('hunters live by their animal', land(BIOME.SAVANNA).has('lion') && !land(BIOME.SAVANNA).has('wolf') && land(BIOME.TAIGA).has('wolf'));
const sea = ids({ biome: BIOME.OCEAN, sea: true, place: null, sky: false, dim: 'overworld' });
check('sea myths only in the ocean', sea.has('siren') && sea.has('kraken') && sea.has('shark') && !sea.has('pegasus') && !sea.has('lion'));
check('land myths never on water, sea myths never on land', !sea.has('lion') && !land(BIOME.PLAINS).has('kraken') && !land(BIOME.MOUNTAINS).has('siren'));
const skyEnv = ids({ biome: BIOME.PLAINS, sea: false, place: null, sky: true, dim: 'overworld' });
check('sky kingdom: flyers (and a few sky gods), nothing that walks', skyEnv.has('pegasus') && skyEnv.has('thunderbird') && skyEnv.has('zeus') && skyEnv.has('veles') && !skyEnv.has('cerberus') && !skyEnv.has('athena'));
check('gods only appear near a matching place', !land(BIOME.MOUNTAINS).has('zeus') && ids({ biome: 5, sea: false, place: 'olympus', sky: false, dim: 'overworld' }).has('zeus')
  && !ids({ biome: 5, sea: false, place: 'asgard', sky: false, dim: 'overworld' }).has('zeus') && ids({ biome: 5, sea: false, place: 'asgard', sky: false, dim: 'overworld' }).has('thor'));
check('sea gods near Atlantis', ids({ biome: 6, sea: true, place: 'atlantis', sky: false, dim: 'overworld' }).has('poseidon') && !sea.has('poseidon'));
check('nothing spawns outside the Overworld', L.candidates({ biome: 1, sea: false, place: null, sky: false, dim: 'nether' }).length === 0);
check('every character can spawn somewhere', L.ELIGIBLE.every(c => {
  const envs = [];
  for (let bi = 0; bi <= 22; bi++) for (const sea2 of [false, true]) envs.push({ biome: bi, sea: sea2, place: null, sky: false, dim: 'overworld' });
  for (const pl of PLACE_IDS) envs.push({ biome: 5, sea: false, place: pl, sky: false, dim: 'overworld' }, { biome: 6, sea: true, place: pl, sky: false, dim: 'overworld' });
  envs.push({ biome: 1, sea: false, place: null, sky: true, dim: 'overworld' });
  return envs.some(e => L.weightFor(c, e) > 0);
}));

// ---- caps and determinism ----
const rnd = L.seededRnd(7);
const env1 = { biome: BIOME.MOUNTAINS, sea: false, place: null, sky: false, dim: 'overworld' };
check('never more than 4 wild myths', L.pickWild(env1, rnd, ['a', 'b', 'c', 'd']) === null && L.MAX_WILD === 4);
check('never picks one already loaded or already tamed', (() => { const have = ['pegasus'], owned = ['cyclops']; for (let i = 0; i < 200; i++) { const p = L.pickWild(env1, rnd, have, owned); if (p === 'pegasus' || p === 'cyclops') return false; } return true; })());
const run = seed => { const r = L.seededRnd(seed), out = []; for (let i = 0; i < 300; i++) out.push(L.tryWild(env1, r, [], [])); return out; };
check('same seed, same wild myths', JSON.stringify(run(5)) === JSON.stringify(run(5)) && JSON.stringify(run(5)) !== JSON.stringify(run(6)));
const rate = run(9).filter(Boolean).length / 300;
check('wild myths are rare (about 12% of tries)', rate > 0.04 && rate < 0.25, rate.toFixed(2));

// ---- offerings and taming ----
check('kinds: creature, beast, god, hero', L.tameKind('medusa') === 'creature' && L.tameKind('dragon') === 'beast' && L.tameKind('zeus') === 'god' && L.tameKind('hercules') === 'hero' && L.tameKind('wolf') === 'beast');
check('creatures take a Myth Treat, heroes a Banner, gods a Golden Offering, beasts raw meat',
  L.offeringFor('medusa').items.includes(CP_I.MYTH_TREAT) && L.offeringFor('hercules').items.includes(CP_I.HERO_BANNER) && L.offeringFor('zeus').items.includes(CP_I.GOLDEN_OFFERING) && L.offeringFor('dragon').items.every(i => MEAT.includes(i)));
check('beasts need 5 meat, gods are the hardest', L.OFFERINGS.beast.gifts === 5 && L.OFFERINGS.god.gifts > L.OFFERINGS.beast.gifts && L.OFFERINGS.god.gifts > L.OFFERINGS.creature.gifts && L.OFFERINGS.god.gifts > L.OFFERINGS.hero.gifts);
const w = { id: 'dragon', tame: 0 };
check('the wrong item is not used', !L.offer(w, CP_I.HERO_BANNER).used && w.tame === 0);
let res;
for (let i = 0; i < 4; i++) res = L.offer(w, MEAT[0]);
check('four meat is not enough', res.used && !res.tamed && Math.abs(w.tame - 0.8) < 1e-9);
res = L.offer(w, MEAT[3]);
check('the fifth meat tames the dragon', res.tamed && w.tame === 1);
const god = { id: 'zeus', tame: 0 }; let gifts = 0;
while (!L.offer(god, CP_I.GOLDEN_OFFERING).tamed) gifts++;
check('Zeus takes 6 offerings', gifts + 1 === 6);
const scared = { id: 'medusa', tame: 0.6 };
check('a hit empties the bar and 3 hits make it flee', (L.scare(scared), scared.tame === 0) && !(scared.hits === 1 && L.WILD_HITS_TO_FLEE === 1) && L.scare(scared) === false && L.scare(scared) === true);

// ---- companions: records, levels, the 3-active limit, commands ----
const book = [];
const names = ['dragon', 'pegasus', 'zeus', 'wolf', 'medusa'];
for (const id of names) L.addCompanion(book, id);
check('each character once in the book', book.length === 5 && L.addCompanion(book, 'dragon') === null && L.addCompanion(book, 'player') === null);
check('rename is cleaned and capped at 16', L.cleanName('  <b>Sparky</b> the Great Dragon ') === 'bSparkyb the Gre' && L.cleanName('') === 'Friend' && L.cleanName(5) === 'Friend');
check('three can be active, the fourth is told it is full', book.slice(0, 3).every(r => L.summon(book, r) === 'ok') && L.summon(book, book[3]) === 'full' && L.activeOf(book).length === 3 && L.summon(book, book[0]) === 'already');
L.sendHome(book[0]);
check('sending one home makes room', L.activeOf(book).length === 2 && L.summon(book, book[3]) === 'ok');
const rec = book[1];
check('command states: follow, stay, guard here, help mine, fight with me', L.STATES.join() === 'follow,stay,guard,mine,fight' && L.STATES.every(s => L.STATE_LABEL[s]) && rec.state === 'follow');
check('setState works, guard remembers the spot, bad states are refused', L.setState(rec, 'guard', { x: 1, y: 2, z: 3 }) && rec.gx === 1 && rec.gz === 3 && !L.setState(rec, 'attack') && rec.state === 'guard');
check('nextState cycles all five', (() => { let s = 'follow'; const seen = []; for (let i = 0; i < 5; i++) { seen.push(s); s = L.nextState(s); } return s === 'follow' && new Set(seen).size === 5; })());
check('guard and fight look further than stay', L.ATTACK_RANGE.fight > L.ATTACK_RANGE.guard && L.ATTACK_RANGE.guard > L.ATTACK_RANGE.follow && L.ATTACK_RANGE.follow > L.ATTACK_RANGE.stay);
const lv = L.newCompanion('wolf');
check('level 1 at the start, xp raises the level, health grows', L.levelOf(0) === 1 && L.levelOf(10) === 2 && L.levelOf(30) === 3 && L.levelOf(99999) === L.MAX_LEVEL && L.maxHp(5) > L.maxHp(1));
check('helping gives xp and a level up heals', (() => { lv.hp = 3; let up = false; for (let i = 0; i < 4; i++) up = L.addXp(lv, 3) || up; return up && lv.hp === L.maxHp(2) && L.levelOf(lv.xp) === 2; })());
const fainter = L.newCompanion('wolf'); L.summon([fainter], fainter);
check('a companion at 0 health faints and goes home, then rests half-healed', L.hurt(fainter, 99) && !fainter.active && fainter.hp === 0 && L.summon([fainter], fainter) === 'ok' && fainter.hp >= L.maxHp(1) / 2);

// ---- powers: one power, capped, cooldown of at least 4 s ----
check('every companion has a power with a cooldown of at least 4 seconds', L.ELIGIBLE.every(c => L.cooldownOf(L.pickPower(c.id)) >= 4));
check('every power obeys the caps at max level', L.ELIGIBLE.every(c => {
  const pw = L.pickPower(c.id);
  return L.powerDamage(pw.fx, L.MAX_LEVEL) <= POWER_CAPS.dmg && L.powerRadius(pw.fx) <= POWER_CAPS.radius && (!pw.fx.slow || pw.fx.slow[0] <= POWER_CAPS.freeze) && (!pw.fx.fear || pw.fx.fear <= POWER_CAPS.freeze);
}));
check('dragon breathes fire, Zeus uses lightning, a healer heals', L.pickPower('dragon').key === 'fireBreath' && L.pickPower('zeus').key === 'lightning' && L.pickPower('pixie').heal === true && L.pickPower('unicorn').heal === true);
check('a character with only movement powers just strikes', L.pickPower('pegasus').key === 'strike' && L.pickPower('pegasus').kind === 'area');
check('damage grows with level but stops at the cap', L.powerDamage({ dmg: 8 }, 10) > L.powerDamage({ dmg: 8 }, 1) && L.powerDamage({ dmg: 50 }, 10) === POWER_CAPS.dmg && L.powerDamage({}, 3) === 0);
check('a huge radius is capped', L.powerRadius({ r: 50 }) === POWER_CAPS.radius);
check('a player is hit for at most the player cap', L.playerDamage({ dmg: 40 }) === POWER_CAPS.pdmg && L.playerDamage({ pdmg: 99 }) === POWER_CAPS.pdmg && L.playerDamage({ dmg: 1 }) >= 1);
const people = [{ peer: 'a', tm: 'r' }, { peer: 'b', tm: 'b' }, { peer: 'me', tm: 'r' }, { peer: 'c', tm: '' }];
check('never hits teammates or the owner', L.targetablePlayers(people, 'r', 'me').map(o => o.peer).join() === 'b,c' && L.targetablePlayers(people, '', 'me').map(o => o.peer).join() === 'a,b,c' && L.targetablePlayers([], 'r').length === 0 && L.targetablePlayers(null).length === 0);

// ---- riding ----
check('flying myths can be ridden: dragon, griffin, Pegasus, Thunderbird', ['dragon', 'griffin', 'pegasus', 'thunderbird', 'phoenix'].every(L.canRide));
check('walkers, gods and heroes cannot', ['cerberus', 'zeus', 'icarus', 'wolf', 'troll'].every(id => !L.canRide(id)));

// ---- saving ----
const saved = JSON.parse(JSON.stringify(L.packAll(book)));
const back = L.unpackAll(saved);
check('save round trip keeps names, xp, health, active and command', back.length === 5 && back.every((r, i) => r.id === book[i].id && r.name === book[i].name && r.xp === book[i].xp && r.active === book[i].active && r.state === book[i].state));
check('save round trip keeps the guard spot', back[1].state === 'guard' && back[1].gx === 1 && back[1].gz === 3);
check('save keeps the book and nothing odd', Object.keys(saved).join() === 'list');
const messy = L.unpackAll({ list: [{ c: 'player' }, { c: 'dragon', n: 'D', xp: 'lots', hp: -5, a: 1 }, { c: 'dragon' }, null, { c: 'zeus', xp: 1e9, hp: 1e9, a: 1 }, { c: 'wolf', a: 1 }, { c: 'medusa', a: 1 }, { c: 'siren', a: 1 }] });
check('bad saves are cleaned: unknown, repeated, wild numbers, too many active', messy.map(r => r.id).join() === 'dragon,zeus,wolf,medusa,siren' && messy.filter(r => r.active).length === 3 && messy[1].xp <= 5000 && messy[1].hp <= L.maxHp(L.MAX_LEVEL) && messy[0].hp >= 1);
check('missing or broken saves give an empty book', L.unpackAll(undefined).length === 0 && L.unpackAll({ list: 5 }).length === 0 && L.unpackAll('x').length === 0);

// ---- presence ----
const pres = L.packPresence(book);
check('presence lists only the active ones, at most 3, with levels', pres.split(',').length === L.activeOf(book).length && pres.split(',').length <= 3 && /^[a-z]+:\d+/.test(pres));
check('presence reads back', L.unpackPresence('dragon:3,pegasus:1').map(o => `${o.id}${o.lvl}`).join() === 'dragon3,pegasus1');
check('presence rejects bad data', L.unpackPresence('hacker:3').length === 0 && L.unpackPresence('dragon:99').length === 0 && L.unpackPresence('dragon:1.5').length === 0 && L.unpackPresence(42).length === 0
  && L.unpackPresence('x'.repeat(200)).length === 0 && L.unpackPresence('dragon:1,dragon:2').length === 1 && L.unpackPresence('dragon:1,wolf:1,zeus:1,siren:1').length === 3 && L.unpackPresence('player:1').length === 0);

process.exit(failed ? 1 : 0);
