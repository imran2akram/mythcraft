// K7 Vehicles tests (Node only): stats, ids, recipes, and the special rules (tank harmless, UFO beam returns animals,
// ambulance heal cap, monster truck step height, ship wind, paths). Recipe checks need Three.js through THREE_MODULE (skipped without).
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const D = await import('../k7data.js');
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- stats data ----
const kinds = Object.values(D.K7_KINDS);
check('20 K7 items, 19 ride kinds (the shuttle launches instead)', D.K7_KEYS.length === 20 && kinds.length === 19 && D.K7_I.SPACE_SHUTTLE === D.K7_FIRST_ITEM + 17);
check('every ride has a model, an icon and a name', kinds.every(d => d.item >= D.K7_FIRST_ITEM) && D.K7_KEYS.every(k => D.K7_ICON_DRAW[k] && D.K7_ITEMS[D.K7_I[k.toUpperCase()]].name) && Object.keys(D.K7_KINDS).every(k => D.K7_PARTS[k]().length > 3));
check('school bus has 6 seats', D.K7_KINDS.school_bus.seats === 6);
check('no fuel for any ride', kinds.every(d => d.fuel === false));
check('ride types: boats on water, hovercraft both, blimp and glider fly', ['sailing_ship', 'speedboat', 'jet_ski'].every(k => D.K7_KINDS[k].ride === 'boat') && D.K7_KINDS.hovercraft.ride === 'hover' && D.K7_KINDS.blimp.ride === 'fly' && D.K7_KINDS.glider.ride === 'fly' && D.K7_KINDS.ufo.ride === 'fly');
check('blimp is slower than the helicopter, hot rod faster than a car', D.K7_KINDS.blimp.speed < 5 && D.K7_KINDS.hot_rod.speed > 14);
check('small rides are slow off paths, fast on paths', ['skateboard', 'scooter', 'bicycle'].every(k => D.K7_KINDS[k].path && D.K7_KINDS[k].speed < 9) && D.PATH_MUL > 1.5);
check('boats can be put on water', Object.keys(D.K7_BOAT_OF_ITEM).length === 3);

// ---- monster truck steps ----
check('a normal vehicle hops about 1 block', D.stepHeight(D.hopSpeed({ jump: 0 })) < 1.5 && D.stepHeight(D.hopSpeed(D.K7_KINDS.hot_rod)) < 1.5);
check('monster truck drives over 2-block steps', D.stepHeight(D.hopSpeed(D.K7_KINDS.monster_truck)) >= 2.2, String(D.stepHeight(D.hopSpeed(D.K7_KINDS.monster_truck)).toFixed(2)));

// ---- ambulance ----
let hp = 6, t = 0;
while (hp < 20 && t < 600) { hp += D.ambulanceHeal(hp, 0.1); t += 0.1; }
check('ambulance heals slowly', D.ambulanceHeal(6, 1) === D.AMBULANCE.rate && D.AMBULANCE.rate < 0.5);
check('ambulance heal stops at the cap', Math.abs(hp - D.AMBULANCE.cap) < 1e-6 && D.ambulanceHeal(D.AMBULANCE.cap, 1) === 0 && D.ambulanceHeal(19, 1) === 0 && D.ambulanceHeal(13.9, 1) < 0.11);

// ---- fire engine ----
const burning = { burnT: 5 };
check('fire engine puts out a burning mob (and ignores others)', D.douse(burning) && burning.burnT === 0 && !D.douse({ burnT: 0 }) && !D.douse(null));

// ---- tank: knockback only ----
const mob = { hp: 20, pos: { x: 3, y: 0, z: 0 }, def: {} };
const dmg = D.tankHit(mob, { x: 0, y: 0, z: 0 });
check('tank snowball: no damage', dmg === 0 && mob.hp === 20 && D.TANK_SHOT.damage === 0);
check('tank snowball: knocks the mob away', mob.kx > 0 && mob.kz === 0 && mob.knockT > 0);
check('tank snowball: no block damage', D.TANK_SHOT.blockDamage === 0);

// ---- UFO beam ----
const sheep = { hp: 8, def: { animal: true }, pos: { x: 1, y: 10, z: 1 }, vel: { x: 1, y: -3, z: 1 } };
const zombie = { hp: 20, def: {}, pos: { x: 0, y: 10, z: 0 }, vel: { x: 0, y: 0, z: 0 } };
const boss = { hp: 90, def: { animal: true, boss: true }, pos: { x: 0, y: 10, z: 0 }, vel: { x: 0, y: 0, z: 0 } };
const beam = D.makeBeam(), ufo = { x: 0, y: 14, z: 0 };
check('beam only picks animals below the UFO (not monsters or bosses)', D.beamPick(beam, [zombie, boss], ufo) === null && D.beamPick(beam, [{ ...sheep, pos: { x: 0, y: 20, z: 0 } }], ufo) === null);
check('beam picks the animal', D.beamPick(beam, [zombie, sheep], ufo) === sheep && beam.held === sheep);
let done = D.beamTick(beam, 1, ufo);
check('animal is lifted under the UFO and held still', !done && sheep.pos.x === 0 && sheep.pos.z === 0 && sheep.pos.y >= ufo.y - D.BEAM.lift && sheep.vel.y === 0);
check('beam holds one animal at a time', D.beamPick(beam, [zombie], ufo) === null);
done = D.beamTick(beam, D.BEAM.hold, ufo);
const back = D.beamRelease(beam, 9);
check('time up: animal is set down on the ground, unhurt', done && back === sheep && sheep.pos.y === 9 && sheep.hp === 8 && sheep.vel.y === 0 && beam.held === null);
check('releasing with nothing held is safe', D.beamRelease(beam, 9) === null && !D.beamTick(beam, 1, ufo));

// ---- sailing ship wind ----
const t0 = 5, a = D.windAngle(t0), wx = Math.sin(a), wz = Math.cos(a);
check('ship is faster with the wind than against it', D.windMul(wx, wz, t0) > 1.4 && D.windMul(-wx, -wz, t0) < 0.6 && D.windMul(0, 0, t0) === 1);
check('wind turns slowly', Math.abs(D.windAngle(1) - D.windAngle(0)) < 0.2);

// ---- recipes and items (need Three.js) ----
const three = process.env.THREE_MODULE;
if (!three) { console.log('k7 recipe checks skipped: set THREE_MODULE to a local three.module.js'); process.exit(failed ? 1 : 0); }
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`));
const { I, itemName, isValidId } = await import('../items.js');
const { RECIPES, findRecipe } = await import('../recipes.js');
const { K7_RECIPES } = await import('../k7recipes.js');
const { collectRecipes } = await import('../recipebook.js');
const { KINDS } = await import('../petlogic.js');
check('item ids are contiguous from 1311 and have names', I.FIRE_ENGINE === 1311 && I.TANK === 1330 && itemName(I.UFO) === 'UFO' && itemName(I.HOT_ROD) === 'Hot-rod Car' && D.K7_KEYS.every(k => isValidId(I[k.toUpperCase()])));
check('every K7 ride is a vehicle ride the pet system knows', Object.keys(D.K7_KINDS).every(k => KINDS[k] && KINDS[k].group === 'vehicle' && KINDS[k].item === I[k.toUpperCase()]));
check('20 recipes, one per item, all in the main list', K7_RECIPES.length === 20 && D.K7_KEYS.every(k => K7_RECIPES.some(r => r.out[0] === I[k.toUpperCase()])) && K7_RECIPES.every(r => RECIPES.includes(r)));
const bookOuts = new Set(collectRecipes().map(r => r.out && r.out[0]));
check('all 20 are in the Recipe Book', D.K7_KEYS.every(k => bookOuts.has(I[k.toUpperCase()])));
// each recipe, laid on the grid, crafts its own vehicle
function laid(r) {
  if (r.shapeless) return [r.shapeless.concat([0, 0, 0, 0]).slice(0, 4), 2, 'hand'];
  const rows = r.pattern, cells = Array(9).fill(0);
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') cells[y * 3 + x] = r.key[ch]; }));
  return [cells, 3, 'crafting'];
}
const wrong = K7_RECIPES.filter(r => { const [cells, size, screen] = laid(r); const f = findRecipe(cells, size, screen); return !f || f.out[0] !== r.out[0]; });
check('each recipe crafts its own vehicle on the grid', wrong.length === 0, wrong.map(r => itemName(r.out[0])).join(','));
process.exit(failed ? 1 : 0);
