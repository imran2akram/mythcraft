// Coin Store tests (Node only): exactly 100 mods and their prices, unlock saving, purchases, Gold, the daily rare item,
// surprise chests, content-pack rules, furniture and vehicle stats. blocks.js imports Three.js, so point THREE_MODULE at a
// local three.module.js (version 0.160.0):  THREE_MODULE=/path/to/three.module.js node test/store.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('store tests skipped: set THREE_MODULE to a local three.module.js');
  process.exit(0);
}
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };

const { MODS, TOTAL_MODS, DEFAULTS, CATEGORIES, combineMods } = await import('../mods.js');
const { PACKS, PACK } = await import('../modlist.js');
const L = await import('../storelogic.js');
const MP = await import('../modpacks.js');
const { B, BLOCKS } = await import('../blocks.js');
const { I, itemName, isValidId, toolOf } = await import('../items.js');
const { KINDS, newPet, packPet, unpackPet, saveWorthy } = await import('../petlogic.js');
const V = await import('../vehicles.js');
const SB = await import('../storeblocks.js');
const { RECIPES, findRecipe } = await import('../recipes.js');
const { setModGate } = await import('../modgate.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- exactly 100 mods ----
check('exactly 100 mods', MODS.length === 100 && TOTAL_MODS === 100, String(MODS.length));
check('mod ids are unique', new Set(MODS.map(m => m.id)).size === 100);
check('every mod has a known category, a description and known modifiers', MODS.every(m => CATEGORIES.includes(m.cat) && m.desc && m.name && Object.keys(m.mods).every(k => k in DEFAULTS)));
const free = MODS.filter(m => m.price === 0), paid = MODS.filter(m => m.price > 0);
check('the 34 first mods stay free, the other 66 have a price', free.length === 34 && paid.length === 66 && free.every(m => !m.pack));
check('every price is a whole number of coins from 10 to 400', paid.every(m => Number.isInteger(m.price) && m.price >= 10 && m.price <= 400));
check('11 content packs, all in the Packs category', PACKS.length === 11 && paid.filter(m => m.pack).length === 11 && paid.filter(m => m.cat === 'Packs').length === 11);
check('55 small rule mods', paid.filter(m => !m.pack).length === 55);
check('silly mods exist (Chicken Rain, Upside-Down Camera, Big Heads, Slow-Mo Monsters, Rainbow Trails, Floaty Items)',
  ['chicken_rain', 'upside_down_camera', 'big_heads', 'slow_mo_monsters', 'rainbow_trails', 'floaty_items'].every(id => L.modById(id)));
check('rule mods set modifiers', combineMods(new Set(['slow_mo_monsters'])).mobSpeed === 0.4 && combineMods(new Set(['upside_down_camera'])).upsideDown === true);

// ---- unlock persistence ----
check('nothing bought at the start', L.loadUnlocked().size === 0);
check('free mods are always unlocked, paid ones are not', L.isUnlocked('speedy_feet', new Set()) && !L.isUnlocked('mega_tools', new Set()));
check('Creative / cheats unlock everything', L.isUnlocked('mega_tools', new Set(), true));
let un = L.loadUnlocked();
let r = L.buyMod(10, un, 'mega_tools');
check('not enough coins: no purchase', !r.ok && r.coins === 10 && !un.has('mega_tools') && /more coins/.test(r.reason));
r = L.buyMod(300, un, 'mega_tools');
check('buying takes the price and unlocks the mod', r.ok && r.coins === 50 && un.has('mega_tools'));
check('saved under blockRealms.unlockedMods', JSON.parse(store['blockRealms.unlockedMods']).includes('mega_tools'));
check('unlock survives a reload', L.loadUnlocked().has('mega_tools'));
r = L.buyMod(300, un, 'mega_tools');
check('cannot buy twice', !r.ok && r.coins === 300);
r = L.buyMod(5, un, 'tiny_horde', true);
check('Creative / cheats: free', r.ok && r.coins === 5 && L.loadUnlocked().has('tiny_horde'));
check('an unknown mod cannot be bought', !L.buyMod(999, un, 'nope').ok);
store['blockRealms.unlockedMods'] = '{broken';
check('broken storage gives an empty set', L.loadUnlocked().size === 0);
store['blockRealms.unlockedMods'] = JSON.stringify(['pizza_mod', 'ore_flood', 5]);
check('unknown ids in the save are dropped', JSON.stringify([...L.loadUnlocked()]) === '["ore_flood"]');
const working = L.usableMods(new Set(['speedy_feet', 'mega_tools', 'ore_flood']), new Set(['ore_flood']), false);
check('switched-on mods only work when yours', working.has('speedy_feet') && working.has('ore_flood') && !working.has('mega_tools'));
store['blockRealms.unlockedMods'] = '[]';

// ---- Mythcraft Gold ----
check('gold starts at 0', L.loadGold() === 0);
check('a first boss trophy is worth 3 gold, later ones 1', L.goldForTrophy('boss', 1) === 3 && L.goldForTrophy('boss', 2) === 1);
check('mode wins give gold once', L.goldForTrophy('wins', 1) === 2 && L.goldForTrophy('wins', 2) === 0);
const S = await import('../shop.js');
S.awardTrophy('boss', 'wither');
check('a boss trophy earns gold (blockRealms.gold)', L.loadGold() === 3 && store['blockRealms.gold'] === '3' && S.lastGold() === 3);
check('spending gold', L.spendGold(2) && L.loadGold() === 1 && !L.spendGold(5) && L.loadGold() === 1);

// ---- daily rare item ----
const day = L.dayNumber(Date.UTC(2026, 11, 1));
check('the rare item is the same all day and has a gold price', L.dailyRare(day).id === L.dailyRare(day).id && L.dailyRare(day).gold >= 1 && isValidId(L.dailyRare(day).id));
check('rare items change over the days', new Set(Array.from({ length: 30 }, (_, i) => L.dailyRare(day + i).id)).size > 3);
L.addGold(10);
const d1 = L.buyDaily(day);
check('buying the daily item costs gold', d1.ok && L.loadGold() === 11 - L.dailyRare(day).gold);
store['blockRealms.dailyRare'] = String(day);
check('already bought today is refused', !L.buyDaily(day).ok);

// ---- surprise chests ----
let seq = 0;
const fixed = () => [0.0, 0.5, 0.99][seq++ % 3];
const loot = L.rollChest('wooden', fixed);
check('a wooden chest gives 3 things, all valid', loot.length === 3 && loot.every(([id, n]) => isValidId(id) && n >= 1));
check('a golden chest gives 4 things from the rare table, costs gold not coins', L.rollChest('golden').length === 4 && L.CHESTS.golden.gold > 0 && L.CHESTS.golden.coins === 0 && L.CHESTS.wooden.coins > 0 && L.CHESTS.wooden.gold === 0);
check('chest loot items all exist', ['wooden', 'golden'].every(k => L.CHESTS[k].loot.every(([id]) => isValidId(id))));
check('no real money anywhere (no payment words in the store code)', !/\b(credit card|paypal|stripe|usd|dollar|checkout)\b/i.test([...MODS.map(m => m.desc), JSON.stringify(PACKS)].join(' ')));

// ---- content pack rules ----
const ids = { stone: B.STONE, deep: B.DEEPSLATE };
check('stone drops gems rarely, deepslate more often', MP.gemDrops(ids.stone, () => 0.001).length === 1 && MP.gemDrops(ids.stone, () => 0.5).length === 0 && MP.gemDrops(ids.deep, () => 0.1).length === 1 && MP.gemDrops(B.DIRT, () => 0).length === 0);
check('gems are ruby, sapphire or topaz', [0.001, 0.2, 0.5, 0.9].every((r, i) => { let k = 0; const g = MP.gemDrops(ids.stone, () => [0.001, r][k++ % 2]); return g.length === 1 && [I.RUBY, I.SAPPHIRE, I.TOPAZ].includes(g[0]); }));
const get = (x, y, z) => (y === 5 && Math.abs(x - 5) <= 1 && Math.abs(z - 5) <= 1 ? B.STONE : y === 5 ? B.AIR : B.AIR);
const around = MP.extraBreaks(I.MEGA_HAMMER, { x: 5, y: 5, z: 5, nx: 0, ny: 1, nz: 0 }, get);
check('Mega Hammer: 8 more blocks in a 3 x 3 square', around.length === 8 && around.every(([x, y, z]) => y === 5 && Math.abs(x - 5) <= 1 && Math.abs(z - 5) <= 1));
check('Mega Hammer does not dig dirt, an ordinary pickaxe does nothing extra', MP.extraBreaks(I.MEGA_HAMMER, { x: 5, y: 5, z: 5, nx: 0, ny: 1, nz: 0 }, () => B.DIRT).length === 0 && MP.extraBreaks(I.DIAMOND_PICKAXE, { x: 5, y: 5, z: 5, nx: 0, ny: 1, nz: 0 }, get).length === 0);
check('Excavator digs dirt and sand', MP.extraBreaks(I.EXCAVATOR, { x: 0, y: 0, z: 0, nx: 1, ny: 0, nz: 0 }, () => B.SAND).length === 8);
check('gem tools and the hammer are tools', toolOf(I.RUBY_PICKAXE).kind === 'pickaxe' && toolOf(I.TOPAZ_SWORD).kind === 'sword' && toolOf(I.MEGA_HAMMER).tier === 4 && toolOf(I.EXCAVATOR).kind === 'shovel');
check('teleport stones go round and round', MP.nextStone(0, 3) === 1 && MP.nextStone(2, 3) === 0 && MP.nextStone(0, 1) === -1);
check('biome seeds make a patch of ground and plants', (() => {
  const ch = MP.biomePatch(I.CANDY_SEED, 10, 10, () => 4, (x, y) => (y === 4 ? B.GRASS : B.AIR), () => 0.5);
  return ch.length > 40 && ch.some(c => c[3] === B.FLOWER_PINK || c[3] === B.FLOWER_YELLOW) && ch.every(c => Math.abs(c[0] - 10) <= 4 && Math.abs(c[2] - 10) <= 4);
})());
check('no biome patch over water', MP.biomePatch(I.FROST_SEED, 0, 0, () => 4, () => B.WATER).length === 0);
check('animal variants: gold, pink, spotted, rainbow', MP.VARIANTS.length === 4 && MP.pickVariant(() => 0.01) === 0 && MP.pickVariant(() => 0.99) === -1);
check('an Electric Furnace needs a Solar Panel in daylight, or a charged Battery', (() => {
  const at = (x, y, z) => (x === 1 && y === 0 && z === 0 ? B.SOLAR_PANEL : x === 0 && y === 1 && z === 0 ? B.BATTERY : B.AIR);
  const bat = new Map();
  return !!MP.powerNear(0, 0, 0, at, true, bat) && MP.powerNear(0, 0, 0, at, false, bat) === null
    && (bat.set('0,1,0', 5), MP.powerNear(0, 0, 0, at, false, bat).source === 'battery') && MP.powerNear(10, 10, 10, at, true, bat) === null;
})());
check('Cooking Plus foods give food points', Object.keys(MP.storeFoods()).length === 3 && MP.storeFoods()[I.PIZZA] === 9);

// ---- recipes: furniture and vehicles are normal game, packs need their mod ----
setModGate(() => false);
// find a recipe by its output
const byOut = out => RECIPES.find(rc => rc.out[0] === out);
const furnitureOut = [B.CHAIR, B.TABLE, B.SOFA, B.SOFA_BLUE, B.LAMP, B.SHELF, B.WARDROBE, B.TV, B.LOG_CHAIR, B.STONE_TABLE, B.MUSHROOM_STOOL, B.SHELL_LAMP, B.BAMBOO_CHAIR, B.BAMBOO_TABLE, B.FLOWER_VASE, B.LEAF_BUSH];
const vehicleOut = [I.CAR_RED, I.CAR_BLUE, I.CAR_GREEN, I.CAR_YELLOW, I.BUS, I.TRUCK, I.TRACTOR, I.MOTORBIKE, I.TRAIN, I.PLANE, I.HELICOPTER];
check('every furniture block and vehicle has a recipe with no mod', [...furnitureOut, ...vehicleOut].every(o => byOut(o) && !byOut(o).mod));
check('every pack recipe needs its mod', RECIPES.filter(rc => rc.mod).every(rc => PACKS.some(p => p.id === rc.mod)) && RECIPES.filter(rc => rc.mod).length >= 20);
const sig = rc => JSON.stringify(rc.shapeless ? ['s', rc.shapeless.slice().sort()] : [rc.pattern, Object.entries(rc.key).filter(([k]) => rc.pattern.join('').includes(k)).map(([k, v]) => `${k}${v}`).sort()]) + rc.station;
const mine = RECIPES.filter(rc => furnitureOut.includes(rc.out[0]) || vehicleOut.includes(rc.out[0]) || rc.mod);
check('no recipe of this update is a copy of another', mine.every(rc => RECIPES.filter(o => sig(o) === sig(rc)).length === 1));
const pizza = byOut(I.PIZZA);
const pizzaCells = ['CPC', 'BBB'].join('').split('').map(ch => ({ C: I.CARROT, P: I.COOKED_PORK, B: I.BREAD })[ch]);
check('a pack recipe is off while its mod is off, on while it is on', !findRecipe([...pizzaCells, 0, 0, 0], 3, 'crafting') && (setModGate(id => id === PACK.COOKING_PLUS), findRecipe([...pizzaCells, 0, 0, 0], 3, 'crafting') === pizza));
check('the Chair recipe works with no mod (2 planks over a stick shape)', (setModGate(() => false), findRecipe([B.PLANKS, 0, 0, B.PLANKS, B.PLANKS, 0, I.STICK, 0, 0], 3, 'crafting') === byOut(B.CHAIR)));
setModGate(() => false);

// ---- furniture blocks ----
check('16 furniture blocks (a table, chair, sofa, lamp, shelf, TV and natural pieces)', SB.FURNITURE.length === 16 && SB.FURNITURE_IDS.length === 16 && SB.FURNITURE_IDS.every(id => BLOCKS[id].deco && BLOCKS[id].fur));
check('furniture can be sat on', ['CHAIR', 'SOFA', 'LOG_CHAIR', 'MUSHROOM_STOOL', 'BAMBOO_CHAIR'].every(k => BLOCKS[B[k]].sit > 0) && !BLOCKS[B.TABLE].sit);
check('tables and sofas are solid but never hide the blocks next to them', BLOCKS[B.TABLE].solid && BLOCKS[B.TABLE].clear && !BLOCKS[B.CHAIR].solid);
check('the TV has several channels', SB.TV_CHANNELS.length >= 5);
check('the Wardrobe is a 27 slot container', (await import('../redstone.js')).containerSize(B.WARDROBE) === 27);
check('new ids follow on: blocks from 444, items from 1236, no clashes', SB.FIRST_ID === 444 && SB.FIRST_ITEM_ID === 1236 && BLOCKS[SB.LAST_ID].name && BLOCKS.length === SB.LAST_ID + 1 && Object.values(SB.STORE_I).every(id => isValidId(id) && itemName(id) !== 'Unknown'));

// ---- vehicles ----
const need = { car_red: 'ground', car_blue: 'ground', car_green: 'ground', car_yellow: 'ground', bus: 'ground', truck: 'ground', tractor: 'ground', motorbike: 'ground', train: 'rail', plane: 'fly', helicopter: 'fly' };
check('11 vehicles: cars in 4 colours, bus, truck, tractor, motorbike, train, plane, helicopter', V.VEHICLE_KEYS.length === 11 && Object.entries(need).every(([k, ride]) => KINDS[k] && KINDS[k].ride === ride && KINDS[k].group === 'vehicle'));
check('vehicle stats: speed, fliers have vspeed, a motorbike is faster than a tractor, a plane is the fastest', V.VEHICLE_KEYS.every(k => KINDS[k].speed > 0 && (KINDS[k].ride !== 'fly' || KINDS[k].vspeed > 0)) && KINDS.motorbike.speed > KINDS.tractor.speed && KINDS.plane.speed >= Math.max(...V.VEHICLE_KEYS.map(k => KINDS[k].speed)));
check('cars are faster than a horse', KINDS.car_red.speed > KINDS.horse.speed);
check('each vehicle has an item that is valid and maps back to it', V.VEHICLE_KEYS.every(k => isValidId(KINDS[k].item) && V.VEHICLE_OF_ITEM[KINDS[k].item] === k));
check('each vehicle has a model', V.VEHICLE_KEYS.every(k => V.VEHICLE_PARTS[k]().length >= 4));
const bus = newPet('bus');
const back = unpackPet(JSON.parse(JSON.stringify(packPet(bus, { x: 1, y: 2, z: 3 }, 1))));
check('vehicles are tamed from the start and saved with the world', bus.tamed && saveWorthy(bus) && back.rec.kind === 'bus' && back.pos.y === 2);
check('boats and go-karts are not duplicated here (no kart, submarine or balloon kinds)', !Object.keys(KINDS).some(k => /kart|submarine|balloon/.test(k)));

console.log(failed ? `\n${failed} store test(s) FAILED` : '\nall store tests passed');
process.exit(failed ? 1 : 0);
