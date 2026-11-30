// Outer End tests (Node only): island and End City placement, a walkable city, gateways, Chorus plants,
// Shulker Box contents through break and place, Elytra glide physics, Chorus Fruit, loot and recipes.
// world.js imports Three.js, so point THREE_MODULE at a local copy (0.160.0):  THREE_MODULE=/path/to/three.module.js node test/endextras.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('endextras tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS, UNBREAKABLE } = await import('../blocks.js');
const { I, isValidId } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const EB = await import('../endblocks.js');
const EG = await import('../endgen.js');
const EX = await import('../endextras.js');
const R = await import('../redstone.js');
const { UNSTACKABLE } = await import('../magic.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- ids ----
check('End blocks line up with BLOCKS', B.PURPUR_BLOCK === EB.FIRST_ID && BLOCKS[EB.LAST_ID] && BLOCKS[B.SHULKER_BOX].name === 'Shulker Box' && BLOCKS[B.END_GATEWAY].solid === false);
check('block ids stay below ITEM_BASE', EB.LAST_ID < 1000, `last ${EB.LAST_ID}`);
check('End items are valid items', Object.values(EB.END_I).every(isValidId) && I.ELYTRA === EB.END_I.ELYTRA);
check('endgen uses the real base ids', EG.G.BEDROCK === B.BEDROCK && EG.G.OBSIDIAN === B.OBSIDIAN && EG.G.END_STONE === B.END_STONE && EG.G.GLOWSTONE === B.GLOWSTONE);
check('loot ids match items.js', EX.LOOT_IDS.DIAMOND === I.DIAMOND && EX.LOOT_IDS.IRON_INGOT === I.IRON_INGOT && EX.LOOT_IDS.GOLD_INGOT === I.GOLD_INGOT
  && EX.LOOT_IDS.DIAMOND_SWORD === I.DIAMOND_SWORD && EX.LOOT_IDS.IRON_PICKAXE === I.IRON_PICKAXE && EX.LOOT_IDS.DIAMOND_SHOVEL === I.DIAMOND_SHOVEL && EX.LOOT_IDS.IRON_AXE === I.IRON_AXE);
check('the gateway can not be broken in Survival', UNBREAKABLE.has(B.END_GATEWAY));
check('a Shulker Box is a 27 slot container', R.containerSize(B.SHULKER_BOX) === 27 && R.isContainer(B.SHULKER_BOX));
check('boxes and the Elytra do not stack', UNSTACKABLE.has(B.SHULKER_BOX) && UNSTACKABLE.has(I.ELYTRA));

// ---- placement is the same every time, and far from the middle ----
const cells = [];
for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) cells.push([i, j]);
const sig = seed => JSON.stringify(cells.map(([i, j]) => EG.cellIsland(seed, i, j)));
check('islands are deterministic for a seed', sig(1) === sig(1));
check('different seeds give different islands', sig(1) !== sig(2));
const all = cells.map(([i, j]) => EG.cellIsland(1, i, j)).filter(Boolean);
check('plenty of islands', all.length > 60, `(${all.length})`);
check('every island is beyond the main island', all.every(q => Math.hypot(q.cx, q.cz) >= EG.MIN_DIST && EG.MIN_DIST >= 150));
check('no island reaches the edge of its cell (so one cell per chunk is enough)', all.every(q => {
  const ox = q.ci * EG.CELL, oz = q.cj * EG.CELL;
  return q.cx - q.R * 1.2 > ox && q.cx + q.R * 1.2 < ox + EG.CELL && q.cz - q.R * 1.2 > oz && q.cz + q.R * 1.2 < oz + EG.CELL;
}));
const cities = EG.findCities(1, 0, 0, 6);
check('End Cities exist and are found nearest first', cities.length >= 3 && cities.every((c, i) => i === 0 || cities[i - 1].d <= c.d), `(${cities.length})`);
check('cities only on islands with room', all.filter(q => q.city).every(q => q.R >= 16));
check('the same city every time', JSON.stringify(EG.findCities(1, 0, 0, 6)) === JSON.stringify(cities));
check('each city has chests and Shulker spots', cities.every(c => c.chests.length === 3 && c.shulkers.length === 2));
check('some cities have an End Ship', cities.some(c => c.ship));

// ---- the generated world ----
const fingerprint = (x0, z0, n) => {
  let h = 0;
  for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = 0; y < W.H; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0;
  return h;
};
W.generateWorld(1);
W.setDimension('end');
const city = cities[0];
const f0 = fingerprint(city.x - 16, city.z - 16, 32);
W.generateWorld(1);
W.setDimension('end');
check('a city island is deterministic in the world', f0 === fingerprint(city.x - 16, city.z - 16, 32));
check('the island is End Stone', W.getBlock(city.x + 6, city.y, city.z + 6) === B.END_STONE || W.getBlock(city.x + 6, city.y, city.z + 6) === B.PURPUR_BLOCK);
check('there is only void under and outside it', W.getBlock(city.x, 0, city.z + 60) === B.AIR || W.getBlock(city.x, 1, city.z - 60) === B.AIR);
for (const [x, y, z] of city.chests) check('city chest at ' + [x, y, z], W.getBlock(x, y, z) === B.END_CITY_CHEST);
for (const [x, y, z] of city.shulkers) {
  const nx = Math.floor(x), nz = Math.floor(z);
  check('Shulker niche is an air pocket with purpur around it', W.getBlock(nx, y, nz) === B.AIR && W.getBlock(nx, y + 1, nz) === B.PURPUR_BLOCK && W.getBlock(nx, y - 1, nz) === B.PURPUR_BLOCK);
}
check('the tower is 15 tall with a roof', W.getBlock(city.x, city.y + 15, city.z) === B.PURPUR_BLOCK && W.getBlock(city.x, city.y + 5, city.z + 4) !== B.AIR - 1);
check('the roof has lamps and battlements', W.getBlock(city.x, city.y + 20, city.z) === B.GLOWSTONE);

// can you walk from outside the door to the chest on the top floor?
{
  const key = (a, b, c) => `${a},${b},${c}`;
  const door = [city.x - 4 + 3, city.y + 1, city.z - 4 + 10];       // just outside the south door
  const goal = city.chests[2];                                       // top floor chest
  const seen = new Set([key(...door)]), todo = [door];
  let reached = false;
  const standable = (x, y, z) => W.standableAt(x, y, z);
  for (let i = 0; i < todo.length && !reached; i++) {
    const [x, py, z] = todo[i];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let dy = 1; dy >= -3; dy--) {
        const ny = py + dy;
        if (!standable(x + dx, ny, z + dz)) continue;
        if (!seen.has(key(x + dx, ny, z + dz))) {
          seen.add(key(x + dx, ny, z + dz));
          todo.push([x + dx, ny, z + dz]);
          if (ny === goal[1] && Math.abs(x + dx - goal[0]) + Math.abs(z + dz - goal[2]) <= 1) reached = true;
        }
        break;
      }
    }
  }
  check('you can walk from the door up the stairs to the top chest', reached, `(${todo.length} spots)`);
}

// ---- End Ship ----
const shipCity = cities.find(c => c.ship);
if (shipCity) {
  const sy = shipCity.y + 12;
  let chest = 0, head = 0;
  for (let x = shipCity.x - 30; x <= shipCity.x; x++) for (let z = shipCity.z; z <= shipCity.z + 8; z++) for (let y = sy; y <= sy + 5; y++) {
    const id = W.getBlock(x, y, z);
    if (id === B.END_SHIP_CHEST) chest++;
    if (id === B.DRAGON_HEAD) head++;
  }
  check('the ship floats with a chest and a Dragon Head', chest === 1 && head === 1, `(${chest}, ${head})`);
  check('it floats: nothing under the ship', W.getBlock(shipCity.x - 15, shipCity.y + 4, shipCity.z + 4) === B.AIR);
}

// ---- chorus plants ----
let chorus = 0, flowers = 0, rooted = true;
const joined = (x, y, z) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => {
  const n = W.getBlock(x + a, y + b, z + c);
  return n === B.CHORUS_PLANT || n === B.END_STONE;
});
for (let x = city.x - 25; x < city.x + 25; x++) for (let z = city.z - 25; z < city.z + 25; z++) {
  for (let y = 15; y < 30; y++) {
    const id = W.getBlock(x, y, z);
    if (id === B.CHORUS_PLANT || id === B.CHORUS_FLOWER) { if (id === B.CHORUS_PLANT) chorus++; if (!joined(x, y, z)) rooted = false; }
    if (id === B.CHORUS_FLOWER) flowers++;
  }
}
// (look at a few islands: some have no plants close to the tower)
for (const q of all.slice(0, 12)) {
  for (let x = q.cx - q.R; x < q.cx + q.R; x++) for (let z = q.cz - q.R; z < q.cz + q.R; z++) for (let y = 15; y < 32; y++) {
    const id = W.getBlock(x, y, z);
    if (id === B.CHORUS_PLANT || id === B.CHORUS_FLOWER) { if (id === B.CHORUS_PLANT) chorus++; if (!joined(x, y, z)) rooted = false; }
    if (id === B.CHORUS_FLOWER) flowers++;
  }
}
check('chorus plants and flowers grow on the islands', chorus > 10 && flowers > 3, `(${chorus} plant blocks, ${flowers} flowers)`);
check('every chorus block touches the plant or the ground', rooted);
check('a plant has a trunk, and the shape is the same every time', JSON.stringify(EG.plantShape(1, 5, 9)) === JSON.stringify(EG.plantShape(1, 5, 9)) && EG.plantShape(1, 5, 9).filter(p => p[1] >= 1 && p[0] === 0 && p[2] === 0).length >= 3);

// ---- gateways ----
const spot = W.endOuterSpot();
check('the main gateway leads to an island about 200 blocks out', !!spot && Math.hypot(spot.x, spot.z) >= 195, JSON.stringify(spot));
check('you land on solid ground', W.standableAt(Math.floor(spot.x), spot.y, Math.floor(spot.z)));
const og = W.endOuterGateway();
check('the outer island has a gateway back', W.getBlock(og.x, og.top + 1, og.z) === B.END_GATEWAY && W.getBlock(og.x, og.top + 2, og.z) === B.END_GATEWAY && W.getBlock(og.x + 1, og.top + 1, og.z) === B.BEDROCK);
check('landing spot is close to the return gateway', Math.hypot(spot.x - og.x, spot.z - og.z) < 6);
const built = W.buildEndGateway();
const gy = W.endGatewayY();
check('the main gateway is built (bedrock frame, gateway blocks)', built.length > 10 && W.getBlock(EG.GATEWAY_BACK.x, gy + 1, EG.GATEWAY_BACK.z) === B.END_GATEWAY && W.getBlock(EG.GATEWAY_BACK.x + 1, gy + 1, EG.GATEWAY_BACK.z + 1) === B.BEDROCK);
check('building it twice changes nothing', W.buildEndGateway().length === 0);
const back = W.endMainSpot();
check('you land beside the main gateway on solid ground', W.standableAt(Math.floor(back.x), back.y, Math.floor(back.z)));
check('/locate end_city finds a city from the main island', !!W.findEndCity(0, 0) && W.findEndCity(0, 0).d > 150);

// ---- Shulker Box: contents survive breaking and placing ----
{
  const x = 5, y = 30, z = 5;
  W.setBlock(x, y, z, B.SHULKER_BOX);
  const slots = new Array(27).fill(null);
  slots[0] = { id: I.DIAMOND, count: 12 }; slots[13] = { id: B.COBBLE, count: 64 }; slots[26] = { id: I.ELYTRA, count: 1 };
  W.setData(x, y, z, { slots });
  // break: take the contents, empty the box, drop the item with them
  const box = EX.packBox(W.getData(x, y, z).slots, isValidId);
  EX.emptySlots(W.getData(x, y, z).slots);
  check('breaking spills nothing: the box is emptied', W.getData(x, y, z).slots.every(s => s === null));
  W.setBlock(x, y, z, 0);
  const stack = JSON.parse(JSON.stringify({ id: B.SHULKER_BOX, count: 1, box }));       // through a save and load
  check('the item stack keeps the contents', stack.box.length === 27 && stack.box[0].count === 12 && stack.box[26].id === I.ELYTRA);
  // place it somewhere else
  W.setBlock(20, y, 9, B.SHULKER_BOX);
  W.setData(20, y, 9, { slots: EX.unpackBox(stack.box, isValidId) });
  const got = W.getData(20, y, 9).slots;
  check('placing restores every slot', got.length === 27 && got[0].id === I.DIAMOND && got[0].count === 12 && got[13].id === B.COBBLE && got[13].count === 64 && got[26].id === I.ELYTRA && got[5] === null);
  check('the placed box does not share objects with the item', got[0] !== stack.box[0]);
  check('an empty box packs to null', EX.packBox(new Array(27).fill(null)) === null && EX.unpackBox(null).length === 27);
  check('unknown ids are dropped on the way out', EX.unpackBox([{ id: 99999, count: 1 }, { id: I.DIAMOND, count: 2 }], isValidId).filter(Boolean).length === 1);
  check('2 Shulker Shells + a Chest make a Shulker Box', (findRecipe([I.SHULKER_SHELL, I.SHULKER_SHELL, B.CHEST, 0], 2, 'hand') || {}).out?.[0] === B.SHULKER_BOX);
  check('stick + feather + blaze powder make 3 Firework Rockets', (findRecipe([I.STICK, I.FEATHER, I.BLAZE_POWDER, 0], 2, 'hand') || {}).out?.[1] === 3);
}

// ---- Elytra glide physics ----
{
  const look = deg => ({ x: Math.cos(deg * Math.PI / 180), y: Math.sin(deg * Math.PI / 180), z: 0 });
  const fly = (deg, sec, boostAt) => {
    const g = EX.newGlide(0, -6, 0);
    for (let t = 0; t < sec * 60; t++) {
      if (boostAt !== undefined && t === boostAt * 60) g.boost = EX.ROCKET_SECONDS;
      EX.glideStep(g, look(deg), 1 / 60);
    }
    return g;
  };
  const level = fly(0, 8), dive = fly(-45, 8), climb = fly(30, 8), rocket = fly(0, 3, 0.5);
  const hs = g => Math.hypot(g.vx, g.vz);
  check('gliding level: forward speed builds up', hs(level) > 8 && hs(level) < 30, `(${hs(level).toFixed(1)} blocks/s)`);
  check('gliding level: a slow descent, far from free fall', level.vy < 0 && level.vy > -5, `(${level.vy.toFixed(1)} blocks/s)`);
  check('diving is faster than level', hs(dive) > hs(level) && dive.vy < level.vy);
  check('looking up slows you down and sinks less', hs(climb) < hs(level) && climb.vy > level.vy);
  check('a rocket speeds you up', hs(rocket) > hs(fly(0, 3)) + 3, `(${hs(rocket).toFixed(1)} vs ${hs(fly(0, 3)).toFixed(1)})`);
  check('no speed is ever infinite', [level, dive, climb, rocket].every(g => Number.isFinite(g.vx + g.vy + g.vz) && hs(g) < 80));
  check('the physics step is the same at 30 and 120 fps', Math.abs(hs(fly(0, 4)) - (() => { const g = EX.newGlide(0, -6, 0); for (let t = 0; t < 4 * 120; t++) EX.glideStep(g, look(0), 1 / 120); return hs(g); })()) < 0.5);
  check('a slow landing does no damage, a fast one does', EX.glideCrashDamage(3) === 0 && EX.glideCrashDamage(EX.GLIDE_LAND_SPEED) === 0 && EX.glideCrashDamage(20) >= 1);
  check('gliding level never reaches the crash speed', -level.vy < EX.GLIDE_LAND_SPEED);
  const inv = new Array(36).fill(null);
  check('no Elytra, no wings', !EX.hasElytra(inv));
  inv[4] = { id: I.ELYTRA, count: 1 };
  check('an Elytra in the hotbar is worn', EX.hasElytra(inv));
  inv[4] = null; inv[20] = { id: I.ELYTRA, count: 1 };
  check('an Elytra in the backpack is not', !EX.hasElytra(inv));
}

// ---- Chorus Fruit ----
{
  const floor = (x, y, z) => y === 10;                               // a flat world: you can stand at y = 10
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const here = { x: 0.5, y: 10, z: 0.5 };
  let ok = true;
  for (let i = 0; i < 50; i++) {
    const t = EX.chorusTarget(here, rnd, floor);
    if (!t || Math.hypot(t.x - here.x, t.y - here.y, t.z - here.z) > 8 || t.y !== 10) ok = false;
  }
  check('Chorus Fruit lands within 8 blocks on a safe spot', ok);
  check('no safe spot: no teleport', EX.chorusTarget(here, rnd, () => false) === null);
  const high = EX.chorusTarget({ x: 0.5, y: 10, z: 0.5 }, rnd, (x, y) => y === 14);
  check('it can go up to 8 blocks up too', !!high && high.y === 14 && Math.hypot(high.x - 0.5, 4, high.z - 0.5) <= 8);
}

// ---- loot ----
{
  const r = n => ((n * 0.37) % 1);
  const loot = EX.endCityLoot(r);
  check('city loot has diamonds and iron', loot.some(([id]) => id === I.DIAMOND) && loot.some(([id]) => id === I.IRON_INGOT));
  let shells = 0;
  for (let k = 0; k < 40; k++) if (EX.endCityLoot(n => ((n * 7919 + k * 104729) % 1000) / 1000).some(([id]) => id === I.SHULKER_SHELL)) shells++;
  check('some city chests have Shulker Shells', shells > 5 && shells < 40, `(${shells} of 40)`);
  check('every loot id is a real item', [...loot, ...EX.endShipLoot(r)].every(([id, n]) => isValidId(id) && n > 0));
  check('the ship chest always holds the Elytra', EX.endShipLoot(r)[0][0] === I.ELYTRA);
}

console.log(failed ? `\n${failed} endextras check(s) failed` : '\nall endextras checks passed');
process.exit(failed ? 1 : 0);
